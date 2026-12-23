import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = "C:/Artisians and handicraft";

function createTestEnvironment() {
  const lsMap = new Map();
  const ssMap = new Map();
  const localStorage = {
    getItem: (k) => (lsMap.has(k) ? lsMap.get(k) : null),
    setItem: (k, v) => lsMap.set(k, String(v)),
    removeItem: (k) => lsMap.delete(k),
  };
  const sessionStorage = {
    getItem: (k) => (ssMap.has(k) ? ssMap.get(k) : null),
    setItem: (k, v) => ssMap.set(k, String(v)),
    removeItem: (k) => ssMap.delete(k),
  };

  const sandbox = {
    window: {
      location: { href: "https://amansheikk.github.io/Tapy-Store/checkout.html", origin: "https://amansheikk.github.io" },
      TAPY_BACKEND_CONFIG: { supabaseUrl: "", supabaseAnonKey: "", storeWhatsAppNumber: "918073287188" },
      crypto: globalThis.crypto,
    },
    localStorage,
    sessionStorage,
    crypto: globalThis.crypto,
    TextEncoder: globalThis.TextEncoder,
    TextDecoder: globalThis.TextDecoder,
    Intl,
    URL,
    Date,
    setInterval: () => 0,
    clearInterval: () => {},
  };
  sandbox.window.window = sandbox.window;
  sandbox.window.localStorage = localStorage;
  sandbox.window.sessionStorage = sessionStorage;

  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "assets/js/data.js"), "utf8"), sandbox);
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "assets/js/config.js"), "utf8"), sandbox);
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "assets/js/marketplace-core.js"), "utf8"), sandbox);
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "assets/js/supabase-service.js"), "utf8"), sandbox);

  return {
    TapyData: sandbox.window.TapyData,
    core: sandbox.window.TapyCore,
    svc: sandbox.window.TapyService,
    sandbox,
  };
}

test("TEST 1 & 2 — Buyer signup/order, idempotency, WhatsApp Buyer->Store & Admin->Buyer links, and Admin payment verification", async () => {
  const { svc, core } = createTestEnvironment();

  // Bootstrap Admin
  await svc.bootstrapLocalAdmin({ fullName: "Store Admin", email: "admin@tapy.test", password: "StrongAdminPassword!23" });
  await svc.signOut();

  // Register & login Buyer
  const buyerReg = await svc.signUpBuyer({
    fullName: "राहुल शर्मा & Co.",
    email: "rahul@tapy.test",
    phone: "9845012345",
    password: "BuyerPassword123",
  });
  assert.equal(buyerReg.user.roles.includes("buyer"), true);
  assert.equal(buyerReg.user.roles.includes("admin"), false);

  // Place multi-variant order (Kurta M + Kurta XL + Dinner Plate)
  const customer = {
    fullName: "राहुल शर्मा & Co.",
    phone: "9845012345",
    whatsappPhone: "9845099999",
    email: "rahul@tapy.test",
    houseFlat: "#24/B",
    building: "Shanti's Residency",
    street: "5th Main Road & Cross",
    area: "Indiranagar",
    landmark: "Near Metro",
    city: "ಬೆಂಗಳೂರು (Bengaluru)",
    district: "Bengaluru Urban",
    state: "Karnataka",
    pincode: "560038",
    country: "India",
    notes: "Deliver after 5 PM\nRing bell twice.",
  };

  const items = [
    { rawProductId: "prod-33", variantId: "v-33-2", quantity: 2 }, // ₹2,490 * 2 = ₹4,980 (art-9)
    { rawProductId: "prod-33", variantId: "v-33-4", quantity: 1 }, // ₹2,490 * 1 = ₹2,490 (art-9)
    { rawProductId: "prod-28", variantId: "v-28-1", quantity: 1 }, // ₹2,650 * 1 = ₹2,650 (art-10)
  ];

  const idem = "idem_test_order_001";
  const created1 = await svc.createOrderAtomic({ idempotencyKey: idem, customer, items });
  assert.equal(created1.idempotentReplay, false);
  assert.equal(created1.order.order_status, "PENDING_APPROVAL");
  assert.equal(created1.order.payment_status, "AWAITING_PAYMENT");
  assert.equal(created1.order.subtotal_paise, 498000 + 249000 + 265000);
  assert.equal(created1.order.delivery_charges_paise, 20000); // 2 distinct sellers
  assert.equal(created1.order.grand_total_paise, 1032000);

  // Double-click / retry with same idempotency key reuses exact same order
  const created2 = await svc.createOrderAtomic({ idempotencyKey: idem, customer, items });
  assert.equal(created2.idempotentReplay, true);
  assert.equal(created2.order.id, created1.order.id);
  assert.equal(created2.order.order_number, created1.order.order_number);

  // Verify Buyer -> Store WhatsApp URL & decoded draft
  const waBuyer = core.buildBuyerWhatsAppURL(created1.order, "918073287188");
  assert.ok(waBuyer.url.startsWith("https://wa.me/918073287188?text="));
  const decodedBuyer = decodeURIComponent(waBuyer.url.split("?text=")[1]);
  assert.equal(decodedBuyer, waBuyer.draft);
  assert.ok(decodedBuyer.includes(created1.order.order_number));
  assert.ok(decodedBuyer.includes("राहुल शर्मा & Co."));
  assert.ok(decodedBuyer.includes("ಬೆಂಗಳೂರು (Bengaluru)"));
  assert.ok(decodedBuyer.includes("WhatsApp: 9845099999"));
  assert.ok(decodedBuyer.includes("2 × ₹2,490 = ₹4,980"));
  assert.ok(decodedBuyer.includes("1 × ₹2,490 = ₹2,490")); // Separate variant line
  assert.ok(decodedBuyer.includes("*Total payable: ₹10,320*"));

  // Order remains PENDING_APPROVAL even after simulating returning/reloading
  const myOrdersBefore = await svc.getMyOrders();
  assert.equal(myOrdersBefore.length, 1);
  assert.equal(myOrdersBefore[0].order_status, "PENDING_APPROVAL");

  // Admin login, inspect, generate Admin -> Buyer WhatsApp link, and Verify Payment & Approve
  await svc.signOut();
  await svc.signIn({ email: "admin@tapy.test", password: "StrongAdminPassword!23", expectedRole: "admin" });
  const adminData = await svc.getAdminDashboardData();
  const pendingOrd = adminData.orders.find((o) => o.id === created1.order.id);
  assert.ok(pendingOrd);

  const waAdmin = core.buildAdminToCustomerWhatsAppURL(pendingOrd);
  assert.equal(waAdmin.valid, true);
  assert.ok(waAdmin.url.startsWith("https://wa.me/919845099999?text="));
  const decodedAdmin = decodeURIComponent(waAdmin.url.split("?text=")[1]);
  assert.ok(decodedAdmin.includes(pendingOrd.order_number));
  assert.ok(decodedAdmin.includes("₹10,320"));

  await svc.adminVerifyPaymentAndApproveOrder({
    orderId: pendingOrd.id,
    paymentMethod: "UPI",
    transactionReference: "UTR99887766",
    receivedAmountPaise: pendingOrd.grand_total_paise,
    verifiedCheckbox: true,
  });

  // Buyer sees CONFIRMED & PAID
  await svc.signOut();
  await svc.signIn({ email: "rahul@tapy.test", password: "BuyerPassword123", expectedRole: "buyer" });
  const myOrdersAfter = await svc.getMyOrders();
  assert.equal(myOrdersAfter[0].order_status, "CONFIRMED");
  assert.equal(myOrdersAfter[0].payment_status, "PAID");
});

test("TEST 3 — Seller onboarding, approval, product upload, inventory & 0%/5% commission earnings", async () => {
  const { svc, TapyData, core } = createTestEnvironment();
  await svc.bootstrapLocalAdmin({ fullName: "Admin", email: "admin@tapy.test", password: "StrongAdminPassword!23" });
  await svc.signOut();

  // Register seller applicant
  await svc.signUpBuyer({ fullName: "Meenakshi Devi", email: "seller1@tapy.test", phone: "9900112233", password: "SellerPassword123" });
  const app = await svc.submitSellerApplication({
    fullName: "Meenakshi Devi",
    email: "seller1@tapy.test",
    phone: "9900112233",
    city: "Jaipur",
    state: "Rajasthan",
    storeName: "Jaipur Block Studio",
    storeDescription: "Authentic hand-block printed cotton apparel.",
    craftType: "Apparel & Handloom",
    categories: ["Apparel & Handloom"],
    workshopLocation: "Bagru Cluster",
    yearsExperience: 12,
    termsAccepted: true,
  });
  assert.equal(app.status, "PENDING_VERIFICATION");

  // Pending seller cannot upload products
  await assert.rejects(
    () => svc.saveSellerProduct({ name: "Unapproved Kurta", priceRupees: 2000, stock: 5 }),
    /Only approved sellers/
  );

  // Admin approves seller
  await svc.signOut();
  await svc.signIn({ email: "admin@tapy.test", password: "StrongAdminPassword!23", expectedRole: "admin" });
  await svc.adminReviewSellerApplication(app.id, "APPROVED");

  // Seller logs in, uploads product (stock 20, price ₹2,000)
  await svc.signOut();
  await svc.signIn({ email: "seller1@tapy.test", password: "SellerPassword123", expectedRole: "seller" });
  const uploaded = await svc.saveSellerProduct({
    name: "Indigo Cotton Kurta",
    craft: "Apparel & Handloom",
    craft_slug: "handloom-textiles",
    description: "Handcrafted indigo cotton kurta.",
    priceRupees: 2000,
    stock: 20,
    variants: [{ label: "XL", size: "XL", colour: "Indigo", pricePaise: 200000, stock: 20 }],
    publication_status: "PENDING_REVIEW",
  }, ["assets/images/craft/indigo-kurta.jpg"]);
  assert.equal(uploaded.publication_status, "PENDING_REVIEW");

  // Admin approves product
  await svc.signOut();
  await svc.signIn({ email: "admin@tapy.test", password: "StrongAdminPassword!23", expectedRole: "admin" });
  await svc.adminReviewProduct(uploaded.id, "PUBLISHED");
  assert.ok(TapyData.PRODUCTS.some((p) => p.id === uploaded.id));

  // Buyer orders 3 units
  await svc.signOut();
  await svc.signUpBuyer({ fullName: "Buyer One", email: "b1@tapy.test", phone: "9811122233", password: "BuyerPassword123" });
  const prodObj = TapyData.PRODUCTS.find((p) => p.id === uploaded.id);
  const ord = await svc.createOrderAtomic({
    idempotencyKey: "idem_seller_earn_1",
    customer: { fullName: "Buyer One", phone: "9811122233", street: "10 MG Road", city: "Bengaluru", state: "Karnataka", pincode: "560001" },
    items: [{ rawProductId: prodObj.id, variantId: prodObj.variants[0].id, quantity: 3 }],
  });

  // Admin approves -> default 0% commission => ₹6,000 net earnings
  await svc.signOut();
  await svc.signIn({ email: "admin@tapy.test", password: "StrongAdminPassword!23", expectedRole: "admin" });
  await svc.adminVerifyPaymentAndApproveOrder({
    orderId: ord.order.id,
    paymentMethod: "UPI",
    transactionReference: "UTR112233",
    receivedAmountPaise: ord.order.grand_total_paise,
    verifiedCheckbox: true,
  });

  await svc.signOut();
  await svc.signIn({ email: "seller1@tapy.test", password: "SellerPassword123", expectedRole: "seller" });
  const sDash = await svc.getSellerDashboardData();
  assert.equal(sDash.inventory[0].original_stock, 20);
  assert.equal(sDash.inventory[0].sold_stock, 3);
  assert.equal(sDash.inventory[0].reserved_stock, 0);
  assert.equal(sDash.inventory[0].available_stock, 17);
  assert.equal(sDash.earnings[0].gross_sales_paise, 600000);
  assert.equal(sDash.earnings[0].commission_paise, 0);
  assert.equal(sDash.earnings[0].net_earnings_paise, 600000);

  // Verify 5% commission math helper matches ₹300 fee / ₹5,700 net
  const comm5 = core.computeCommission(600000, 500);
  assert.equal(comm5.commissionPaise, 30000);
  assert.equal(comm5.netEarningsPaise, 570000);
});

test("TEST 4 — Rejected order releases reserved inventory and creates zero seller earnings", async () => {
  const { svc } = createTestEnvironment();
  await svc.bootstrapLocalAdmin({ fullName: "Admin", email: "admin@tapy.test", password: "StrongAdminPassword!23" });
  await svc.signOut();

  await svc.signUpBuyer({ fullName: "Buyer Two", email: "b2@tapy.test", phone: "9822233344", password: "BuyerPassword123" });
  const dbBefore = svc._loadLocalDb();
  const stockBefore = dbBefore.inventory.find((i) => i.variant_id === "v-25-1").available_stock;

  const ord = await svc.createOrderAtomic({
    idempotencyKey: "idem_reject_1",
    customer: { fullName: "Buyer Two", phone: "9822233344", street: "12 Park St", city: "Kolkata", state: "West Bengal", pincode: "700016" },
    items: [{ rawProductId: "prod-25", variantId: "v-25-1", quantity: 2 }],
  });

  const dbReserved = svc._loadLocalDb();
  assert.equal(dbReserved.inventory.find((i) => i.variant_id === "v-25-1").available_stock, stockBefore - 2);
  assert.equal(dbReserved.inventory.find((i) => i.variant_id === "v-25-1").reserved_stock, 2);

  await svc.signOut();
  await svc.signIn({ email: "admin@tapy.test", password: "StrongAdminPassword!23", expectedRole: "admin" });
  await svc.adminRejectOrCancelOrder(ord.order.id, "REJECTED", "Payment not received within 24 hours.");

  const dbAfter = svc._loadLocalDb();
  assert.equal(dbAfter.inventory.find((i) => i.variant_id === "v-25-1").available_stock, stockBefore);
  assert.equal(dbAfter.inventory.find((i) => i.variant_id === "v-25-1").reserved_stock, 0);
  assert.equal(dbAfter.seller_earnings.length, 0);
});

test("TEST 5 — Multi-seller order splits independently and only marks DELIVERED when all shipments deliver", async () => {
  const { svc } = createTestEnvironment();
  await svc.bootstrapLocalAdmin({ fullName: "Admin", email: "admin@tapy.test", password: "StrongAdminPassword!23" });
  await svc.signOut();

  // Approve two sellers
  await svc.signUpBuyer({ fullName: "Seller A", email: "sa@tapy.test", phone: "9111111111", password: "SellerPassword123" });
  const appA = await svc.submitSellerApplication({ fullName: "Seller A", email: "sa@tapy.test", phone: "9111111111", city: "Jaipur", state: "RJ", storeName: "Studio A", storeDescription: "Craft Studio A", craftType: "Apparel & Handloom", workshopLocation: "Jaipur", termsAccepted: true });
  await svc.signOut();
  await svc.signUpBuyer({ fullName: "Seller B", email: "sb@tapy.test", phone: "9222222222", password: "SellerPassword123" });
  const appB = await svc.submitSellerApplication({ fullName: "Seller B", email: "sb@tapy.test", phone: "9222222222", city: "Mysuru", state: "KA", storeName: "Studio B", storeDescription: "Craft Studio B", craftType: "Woodcraft & Inlay", workshopLocation: "Mysuru", termsAccepted: true });
  await svc.signOut();

  await svc.signIn({ email: "admin@tapy.test", password: "StrongAdminPassword!23", expectedRole: "admin" });
  await svc.adminReviewSellerApplication(appA.id, "APPROVED");
  await svc.adminReviewSellerApplication(appB.id, "APPROVED");
  await svc.signOut();

  await svc.signIn({ email: "sa@tapy.test", password: "SellerPassword123", expectedRole: "seller" });
  const prodA = await svc.saveSellerProduct({ name: "Kurta A", craft: "Apparel & Handloom", craft_slug: "handloom-textiles", description: "Kurta A", priceRupees: 2000, stock: 10, variants: [{ label: "M", size: "M", pricePaise: 200000, stock: 10 }], publication_status: "PENDING_REVIEW" }, []);
  await svc.signOut();

  await svc.signIn({ email: "sb@tapy.test", password: "SellerPassword123", expectedRole: "seller" });
  const prodB = await svc.saveSellerProduct({ name: "Tray B", craft: "Woodcraft & Inlay", craft_slug: "woodcraft-inlay", description: "Tray B", priceRupees: 800, stock: 10, variants: [{ label: "Std", pricePaise: 80000, stock: 10 }], publication_status: "PENDING_REVIEW" }, []);
  await svc.signOut();

  await svc.signIn({ email: "admin@tapy.test", password: "StrongAdminPassword!23", expectedRole: "admin" });
  await svc.adminReviewProduct(prodA.id, "PUBLISHED");
  await svc.adminReviewProduct(prodB.id, "PUBLISHED");
  await svc.signOut();

  await svc.signUpBuyer({ fullName: "Multi Buyer", email: "mb@tapy.test", phone: "9333333333", password: "BuyerPassword123" });
  const dbP = svc._loadLocalDb();
  const varA = dbP.product_variants.find((v) => v.product_id === prodA.id).id;
  const varB = dbP.product_variants.find((v) => v.product_id === prodB.id).id;

  const ord = await svc.createOrderAtomic({
    idempotencyKey: "idem_multi_1",
    customer: { fullName: "Multi Buyer", phone: "9333333333", street: "1st Main", city: "Bengaluru", state: "KA", pincode: "560001" },
    items: [
      { rawProductId: prodA.id, variantId: varA, quantity: 1 },
      { rawProductId: prodB.id, variantId: varB, quantity: 1 },
    ],
  });

  await svc.signOut();
  await svc.signIn({ email: "admin@tapy.test", password: "StrongAdminPassword!23", expectedRole: "admin" });
  await svc.adminVerifyPaymentAndApproveOrder({
    orderId: ord.order.id,
    paymentMethod: "BANK_TRANSFER",
    transactionReference: "NEFT001",
    receivedAmountPaise: ord.order.grand_total_paise,
    verifiedCheckbox: true,
  });

  // Seller A sees ONLY their ₹2,000 item and updates to DELIVERED
  await svc.signOut();
  await svc.signIn({ email: "sa@tapy.test", password: "SellerPassword123", expectedRole: "seller" });
  const dashA = await svc.getSellerDashboardData();
  assert.equal(dashA.sellerOrders.length, 1);
  assert.equal(dashA.sellerOrders[0].subtotal_paise, 200000);
  await svc.updateSellerFulfilment(dashA.sellerOrders[0].id, "DELIVERED");

  // Parent order is NOT DELIVERED yet because Seller B hasn't delivered!
  const midParent = svc._loadLocalDb().orders.find((o) => o.id === ord.order.id);
  assert.notEqual(midParent.order_status, "DELIVERED");

  // Seller B sees ONLY their ₹800 item and marks DELIVERED -> now parent is DELIVERED
  await svc.signOut();
  await svc.signIn({ email: "sb@tapy.test", password: "SellerPassword123", expectedRole: "seller" });
  const dashB = await svc.getSellerDashboardData();
  assert.equal(dashB.sellerOrders.length, 1);
  assert.equal(dashB.sellerOrders[0].subtotal_paise, 80000);
  await svc.updateSellerFulfilment(dashB.sellerOrders[0].id, "DELIVERED");

  const finalParent = svc._loadLocalDb().orders.find((o) => o.id === ord.order.id);
  assert.equal(finalParent.order_status, "DELIVERED");
});

test("TEST 6 — RBAC Security, Duplicate Payment Block, Oversell Rejection & Long-Cart Fallback", async () => {
  const { svc, core, TapyData } = createTestEnvironment();
  await svc.bootstrapLocalAdmin({ fullName: "Admin", email: "admin@tapy.test", password: "StrongAdminPassword!23" });
  await svc.signOut();

  // Buyer 1 places order
  await svc.signUpBuyer({ fullName: "Buyer One", email: "b1@tapy.test", phone: "9811111111", password: "BuyerPassword123" });
  const ord = await svc.createOrderAtomic({
    idempotencyKey: "idem_sec_1",
    customer: { fullName: "Buyer One", phone: "9811111111", street: "22 Cross", city: "Pune", state: "MH", pincode: "411001" },
    items: [{ rawProductId: "prod-25", variantId: "v-25-1", quantity: 1 }],
  });

  // Buyer cannot approve own order
  await assert.rejects(
    () => svc.adminVerifyPaymentAndApproveOrder({ orderId: ord.order.id, paymentMethod: "UPI", receivedAmountPaise: ord.order.grand_total_paise, verifiedCheckbox: true }),
    /Unauthorized/
  );

  // Overselling stock is rejected
  await assert.rejects(
    () => svc.createOrderAtomic({
      idempotencyKey: "idem_oversell",
      customer: { fullName: "Buyer One", phone: "9811111111", street: "22 Cross", city: "Pune", state: "MH", pincode: "411001" },
      items: [{ rawProductId: "prod-25", variantId: "v-25-1", quantity: 50 }],
    }),
    /Insufficient stock/
  );

  // Buyer 2 cannot view Buyer 1's order
  await svc.signOut();
  await svc.signUpBuyer({ fullName: "Buyer Two", email: "b2@tapy.test", phone: "9822222222", password: "BuyerPassword123" });
  await assert.rejects(() => svc.getOrderById(ord.order.id), /Unauthorized/);

  // Admin cannot approve the same order twice
  await svc.signOut();
  await svc.signIn({ email: "admin@tapy.test", password: "StrongAdminPassword!23", expectedRole: "admin" });
  await svc.adminVerifyPaymentAndApproveOrder({ orderId: ord.order.id, paymentMethod: "CASH", receivedAmountPaise: ord.order.grand_total_paise, verifiedCheckbox: true });
  await assert.rejects(
    () => svc.adminVerifyPaymentAndApproveOrder({ orderId: ord.order.id, paymentMethod: "CASH", receivedAmountPaise: ord.order.grand_total_paise, verifiedCheckbox: true }),
    /already been processed/
  );

  // Long cart fallback test (45 items exceeds 7000 encoded URL length) preserves Order ID and fullDraft
  const longItems = [...TapyData.PRODUCTS, ...TapyData.PRODUCTS.slice(0, 9)].map((p, idx) => ({
    product_id: p.id,
    sku: p.id.toUpperCase() + "-" + idx,
    product_name: p.name + " Special Handcrafted Edition",
    seller_name: p.artisanName,
    variant_label: p.variants[0].label,
    quantity: 1,
    unit_price_paise: p.pricePaise,
    subtotal_paise: p.pricePaise,
  }));
  const longWa = core.buildBuyerWhatsAppURL({
    order_number: "TAPY-2026-009999",
    created_at: "2026-12-24T11:05:00.000Z",
    customer_name: "Long Cart Buyer",
    customer_phone: "9845012345",
    shipping_address_json: { street: "100 Feet Road", city: "Bengaluru", state: "Karnataka", pincode: "560038", country: "India" },
    items: longItems,
    subtotal_paise: 5000000,
    discount_paise: 0,
    delivery_charges_paise: 50000,
    tax_paise: 0,
    grand_total_paise: 5050000,
  });
  assert.equal(longWa.isLongCart, true);
  assert.ok(longWa.url.length <= 7000);
  assert.ok(longWa.fullDraft.includes("45."));
  assert.ok(longWa.draft.includes("TAPY-2026-009999"));

  // Frontend static security scan: no hardcoded admin passwords or service_role keys
  for (const file of ["auth.html", "seller-login.html", "admin-login.html", "admin.html", "artisan.html", "account.html", "checkout.html", "assets/js/config.js", "assets/js/supabase-service.js"]) {
    const content = fs.readFileSync(path.join(ROOT, file), "utf8");
    assert.ok(!content.includes("TapyAdmin@2026"), `${file} must not contain hardcoded demo admin password`);
    assert.ok(!/SUPABASE_SERVICE_ROLE_KEY\s*[:=]/.test(content), `${file} must not contain service_role secret`);
  }
});

test("TEST 7 — Responsive HTML/CSS, Accessibility & Marketplace Integrity Checks", () => {
  const styles = fs.readFileSync(path.join(ROOT, "assets/css/styles.css"), "utf8");
  const collection = fs.readFileSync(path.join(ROOT, "assets/css/collection.css"), "utf8");
  assert.ok(styles.includes("overflow-x: clip"), "Global horizontal overflow protection present");
  assert.ok(styles.includes(".kk-table-wrap"), "Responsive table wrapper present");
  assert.ok(collection.includes(".kk-btn-whatsapp"), "WhatsApp button styles present");
  assert.ok(collection.includes(".kk-status-pill"), "Accessible status pill badges present");

  const requiredPages = [
    "auth.html",
    "seller-login.html",
    "admin-login.html",
    "sell-register.html",
    "account.html",
    "checkout.html",
    "artisan.html",
    "admin.html",
    "shop.html",
    "product.html",
  ];
  for (const page of requiredPages) {
    const html = fs.readFileSync(path.join(ROOT, page), "utf8");
    assert.ok(html.includes('name="viewport"'), `${page} must include responsive viewport meta`);
    assert.ok(!html.includes("graph.facebook.com"), `${page} must not use WhatsApp Cloud API`);
  }

  // Ensure admin-login.html is NOT linked from public footer/nav in app.js
  const appJs = fs.readFileSync(path.join(ROOT, "assets/js/app.js"), "utf8");
  assert.ok(!appJs.includes("admin-login.html"), "Admin login must not be exposed in public navigation");
  assert.ok(!appJs.includes("admin.html"), "Admin dashboard must not be exposed in public navigation");
});

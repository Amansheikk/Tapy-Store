(function (root) {
  "use strict";

  const STORE_WHATSAPP_NUMBER = "918073287188";
  const STORE_WHATSAPP_DISPLAY = "+91 8073287188";
  const ACTIVE_ORDER_REF_KEY = "tapy_active_wa_order_ref_v1";
  const MAX_SAFE_URL_LENGTH = 7000;

  function cleanStr(val) {
    if (val === undefined || val === null) return "";
    const s = String(val).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
    if (!s || s === "undefined" || s === "null" || s === "NaN" || s === "[object Object]") {
      return "";
    }
    return s;
  }

  function cleanMultiline(val) {
    if (val === undefined || val === null) return "";
    const s = String(val)
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
      .replace(/\r\n/g, "\n")
      .trim();
    if (!s || s === "undefined" || s === "null" || s === "NaN" || s === "[object Object]") {
      return "";
    }
    return s;
  }

  function formatINRFromPaise(paise) {
    const safePaise = Math.round(Number(paise) || 0);
    const rupees = safePaise / 100;
    const hasFraction = safePaise % 100 !== 0;
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: hasFraction ? 2 : 0,
      maximumFractionDigits: hasFraction ? 2 : 0,
    }).format(rupees);
  }

  function formatISTDateAndTime(isoDate) {
    const parsed = isoDate ? new Date(isoDate) : new Date();
    const safeDate = Number.isNaN(parsed.getTime()) ? new Date() : parsed;

    const date = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(safeDate);

    const rawTime = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(safeDate);

    return {
      date,
      time: rawTime.toUpperCase() + " IST",
    };
  }

  function normalizeIndianMobile(raw) {
    const digits = cleanStr(raw).replace(/\D/g, "");
    if (digits.length === 10) return digits;
    if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
    if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
    return "";
  }

  function extractVariantAttributes(product, variantLabel, itemOverrides) {
    const label = cleanStr(variantLabel);
    const name = cleanStr(product && product.name);
    const collection = cleanStr(product && product.collection);
    const craftSlug = cleanStr(product && product.craftSlug);

    let size = cleanStr(itemOverrides && itemOverrides.size);
    let colour = cleanStr(itemOverrides && itemOverrides.colour);
    let variant = cleanStr(itemOverrides && itemOverrides.variant);

    if (!size && label) {
      const shortSize = label.match(/^(XXS|XS|S|M|L|XL|XXL|Small|Medium|Large)\b(.*)$/i);
      if (shortSize && (collection === "menswear" || craftSlug === "handloom-textiles")) {
        size = shortSize[2] ? `${shortSize[1]} ${shortSize[2].replace(/^[\s·-]+/, "").trim()}` : shortSize[1];
        if (shortSize[2] && shortSize[2].includes("(")) {
          size = label;
        }
      }
    }

    if (!colour) {
      const colourMatch = label.match(/\b(Indigo(?:\s+Blue)?|Teal|Rust(?:\s*&\s*Cream)?|Sage(?:\s+Green)?|Ivory(?:\s*&\s*\w+)?|Forest(?:\s*&\s*\w+)?|Antique\s+Gold(?:\s*&\s*Pearl)?|Midnight\s+Indigo(?:\s*&\s*Ivory)?|Terracotta(?:\s*&\s*\w+)?|Natural\s+Terracotta|Warm\s+Brass|Antiqued\s+Patina|Oxidised\s+Sterling\s+Silver)\b/i);
      if (colourMatch) {
        colour = colourMatch[0].trim();
      } else if (name) {
        const nameColour = name.match(/\b(Indigo|Teal|Rust|Sage|Antique-Gold|Golden)\b/i);
        if (nameColour && (collection === "menswear" || craftSlug === "handloom-textiles" || craftSlug === "jewellery")) {
          const c = nameColour[1].replace(/-/g, " ");
          colour = /^indigo$/i.test(c) ? "Indigo Blue" : /^golden$/i.test(c) ? "Antique Gold" : c;
        }
      }
    }

    if (!variant && label) {
      const isPureSize = size && (label === size || /^(XXS|XS|S|M|L|XL|XXL)\s*·/i.test(label) || /^(Small|Medium|Large)\s*\(/i.test(label));
      const isPureColour = colour && label.toLowerCase() === colour.toLowerCase();
      if (!isPureSize && !isPureColour) {
        variant = label;
      }
    }

    const materials = Array.isArray(product && product.materials)
      ? product.materials.map(cleanStr).filter(Boolean).join(", ")
      : cleanStr(itemOverrides && itemOverrides.material);

    return { size, colour, variant, material: materials };
  }

  function getCheckoutCustomerDetails(source) {
    const src = source || {};
    const readVal = (key, id) => {
      if (src[key] !== undefined) return src[key];
      if (typeof document !== "undefined" && id) {
        const el = document.getElementById(id);
        return el ? el.value : "";
      }
      return "";
    };

    const rawPhone = cleanStr(readVal("phone", "co-phone"));
    const rawWa = cleanStr(readVal("whatsappPhone", "co-whatsapp"));

    return {
      fullName: cleanStr(readVal("fullName", "co-name")),
      phone: normalizeIndianMobile(rawPhone),
      rawPhone,
      whatsappPhone: rawWa ? normalizeIndianMobile(rawWa) : "",
      rawWhatsappPhone: rawWa,
      email: cleanStr(readVal("email", "co-email")),
      houseFlat: cleanStr(readVal("houseFlat", "co-house")),
      building: cleanStr(readVal("building", "co-building")),
      street: cleanStr(readVal("street", "co-line1")),
      area: cleanStr(readVal("area", "co-area")),
      landmark: cleanStr(readVal("landmark", "co-landmark")),
      city: cleanStr(readVal("city", "co-city")),
      district: cleanStr(readVal("district", "co-district")),
      state: cleanStr(readVal("state", "co-state")),
      pincode: cleanStr(readVal("pincode", "co-pin")),
      country: cleanStr(readVal("country", "co-country")) || "India",
      notes: cleanMultiline(readVal("notes", "co-notes")),
    };
  }

  function validateCheckoutDetails(customer, orderProducts) {
    const errors = [];

    if (!customer.fullName || customer.fullName.length < 2) {
      errors.push({ fieldId: "co-name", message: "Please enter the recipient's full name." });
    }
    if (!customer.phone || !/^\d{10}$/.test(customer.phone)) {
      errors.push({ fieldId: "co-phone", message: "Please enter a valid 10-digit Indian mobile number." });
    }
    if (customer.rawWhatsappPhone && (!customer.whatsappPhone || !/^\d{10}$/.test(customer.whatsappPhone))) {
      errors.push({ fieldId: "co-whatsapp", message: "WhatsApp number must be a valid 10-digit number (or leave blank if same as mobile)." });
    }
    if (customer.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customer.email)) {
      errors.push({ fieldId: "co-email", message: "Please enter a valid email address or leave it blank." });
    }
    if (!customer.street || customer.street.length < 3) {
      errors.push({ fieldId: "co-line1", message: "Please enter your street / delivery address." });
    }
    if (!customer.city || customer.city.length < 2) {
      errors.push({ fieldId: "co-city", message: "Please enter your city." });
    }
    if (!customer.state || customer.state.length < 2) {
      errors.push({ fieldId: "co-state", message: "Please enter your state." });
    }
    if (!/^\d{6}$/.test(customer.pincode)) {
      errors.push({ fieldId: "co-pin", message: "Please enter a valid 6-digit Indian pincode." });
    }

    if (!Array.isArray(orderProducts) || orderProducts.length === 0) {
      errors.push({ fieldId: "co-err", message: "Your shopping bag is empty. Add at least one product before ordering." });
    } else {
      for (const item of orderProducts) {
        if (!Number.isInteger(item.quantity) || item.quantity < 1) {
          errors.push({ fieldId: "co-err", message: `Invalid quantity for ${item.name || "selected product"}.` });
          break;
        }
        if (typeof item.maxStock === "number" && item.maxStock >= 0 && item.quantity > item.maxStock) {
          errors.push({
            fieldId: "co-err",
            message: `Only ${item.maxStock} unit(s) available in studio for ${item.name}${item.variantLabel ? " (" + item.variantLabel + ")" : ""}.`,
          });
          break;
        }
        if (!(item.unitPricePaise > 0)) {
          errors.push({ fieldId: "co-err", message: `Invalid price for ${item.name || "selected product"}.` });
          break;
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  function resolveProductUrl(slug, baseHref) {
    const cleanSlug = cleanStr(slug);
    if (!cleanSlug) return "";
    const rel = "product.html?slug=" + encodeURIComponent(cleanSlug);
    try {
      const base = baseHref || (typeof window !== "undefined" && window.location ? window.location.href : "https://amansheikk.github.io/Tapy-Store/");
      return new URL(rel, base).href;
    } catch {
      return rel;
    }
  }

  function getOrderProducts(cartItems, productsCatalog, baseHref) {
    const list = Array.isArray(cartItems) ? cartItems : [];
    const catalog = Array.isArray(productsCatalog)
      ? productsCatalog
      : (root.TapyData && Array.isArray(root.TapyData.PRODUCTS) ? root.TapyData.PRODUCTS : []);
    const byId = new Map(catalog.map((p) => [p.id, p]));

    return list.map((cartItem) => {
      const product = byId.get(cartItem.productId) || null;
      const variant = product && Array.isArray(product.variants)
        ? product.variants.find((v) => v.id === cartItem.variantId) || product.variants[0]
        : null;

      const unitPricePaise = Number(variant ? variant.pricePaise : cartItem.pricePaise) || 0;
      const quantity = Math.max(0, Math.floor(Number(cartItem.quantity) || 0));
      const variantLabel = cleanStr((variant && variant.label) || cartItem.variantLabel);
      const attrs = extractVariantAttributes(product, variantLabel, cartItem);

      return {
        productId: cleanStr(cartItem.productId || (product && product.id)).toUpperCase(),
        rawProductId: cleanStr(cartItem.productId || (product && product.id)),
        variantId: cleanStr(cartItem.variantId || (variant && variant.id)),
        variantLabel,
        slug: cleanStr(cartItem.slug || (product && product.slug)),
        name: cleanStr(cartItem.name || (product && product.name)),
        category: cleanStr((product && product.craft) || cartItem.category),
        size: attrs.size,
        colour: attrs.colour,
        variant: attrs.variant,
        material: attrs.material,
        quantity,
        unitPricePaise,
        subtotalPaise: unitPricePaise * quantity,
        artisanId: cleanStr(cartItem.artisanId || (product && product.artisanId)),
        sellerName: cleanStr(cartItem.artisanName || (product && product.artisanName)),
        artisanTown: cleanStr(cartItem.artisanTown || (product && product.artisanTown)),
        maxStock: typeof (variant && variant.stock) === "number" ? variant.stock : cartItem.maxStock,
        productUrl: resolveProductUrl(cartItem.slug || (product && product.slug), baseHref),
      };
    });
  }

  function calculateOrderSummary(orderProducts, discountPaiseInput) {
    const items = Array.isArray(orderProducts) ? orderProducts : [];
    const distinctArtisans = new Set();
    let totalQuantity = 0;
    let subtotalPaise = 0;

    for (const it of items) {
      totalQuantity += Number(it.quantity) || 0;
      subtotalPaise += Number(it.subtotalPaise) || 0;
      if (it.artisanId || it.sellerName) {
        distinctArtisans.add(it.artisanId || it.sellerName);
      }
    }

    const deliveryChargesPaise = items.length > 0 ? Math.max(1, distinctArtisans.size) * 10000 : 0;
    const rawDiscount = Math.max(0, Math.round(Number(discountPaiseInput) || 0));
    const discountPaise = Math.min(rawDiscount, subtotalPaise);
    const taxesPaise = 0;
    const grandTotalPaise = Math.max(0, subtotalPaise + deliveryChargesPaise - discountPaise + taxesPaise);

    return {
      totalProducts: items.length,
      totalQuantity,
      studioCount: Math.max(items.length > 0 ? 1 : 0, distinctArtisans.size),
      subtotalPaise,
      deliveryChargesPaise,
      discountPaise,
      taxesPaise,
      grandTotalPaise,
    };
  }

  function generateOrderReference(existingOrders, storageObj) {
    const storage = storageObj || (typeof sessionStorage !== "undefined" ? sessionStorage : null);
    try {
      if (storage) {
        const existingRef = cleanStr(storage.getItem(ACTIVE_ORDER_REF_KEY));
        if (existingRef && /^TAPY-\d{4}-\d+$/.test(existingRef)) {
          return existingRef;
        }
      }
    } catch {
      // ignore sessionStorage errors
    }

    const year = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
    }).format(new Date());

    const orders = Array.isArray(existingOrders) ? existingOrders : [];
    const nextSeq = String(1000 + orders.length + 1).padStart(5, "0");
    const ref = `TAPY-${year}-${nextSeq}`;

    try {
      if (storage) storage.setItem(ACTIVE_ORDER_REF_KEY, ref);
    } catch {
      // ignore sessionStorage errors
    }
    return ref;
  }

  function clearActiveOrderReference(storageObj) {
    const storage = storageObj || (typeof sessionStorage !== "undefined" ? sessionStorage : null);
    try {
      if (storage) storage.removeItem(ACTIVE_ORDER_REF_KEY);
    } catch {
      // ignore
    }
  }

  function buildProductBlock(item, index, compact) {
    const num = String(index + 1).padStart(2, "0");
    if (compact) {
      const attrs = [item.size, item.colour, item.variant].filter(Boolean).join(" · ");
      const parts = [
        `*${num}. ${item.name}*`,
        attrs ? `Options: ${attrs}` : "",
        `Qty: ${item.quantity} × ${formatINRFromPaise(item.unitPricePaise)} = ${formatINRFromPaise(item.subtotalPaise)}`,
        item.sellerName ? `Seller: ${item.sellerName}` : "",
      ].filter(Boolean);
      return parts.join("\n");
    }

    const lines = [`*${num}. ${item.name}*`, ""];
    if (item.productId) lines.push(`Product ID: ${item.productId}`);
    if (item.category) lines.push(`Category: ${item.category}`);
    if (item.size) lines.push(`Size: ${item.size}`);
    if (item.colour) lines.push(`Colour: ${item.colour}`);
    if (item.variant) lines.push(`Variant: ${item.variant}`);
    if (item.material) lines.push(`Material: ${item.material}`);
    lines.push(`Quantity: ${item.quantity}`);
    lines.push(`Unit Price: ${formatINRFromPaise(item.unitPricePaise)}`);
    lines.push(`Subtotal: ${formatINRFromPaise(item.subtotalPaise)}`);
    if (item.sellerName) lines.push(`Seller: ${item.sellerName}`);
    if (item.productUrl) {
      lines.push("", "🔗 Product Link:", item.productUrl);
    }
    return lines.join("\n");
  }

  function buildWhatsAppOrderMessage(order, options) {
    const compact = Boolean(options && options.compact);
    const { date, time } = formatISTDateAndTime(order.createdAt);
    const c = order.customer || {};
    const items = Array.isArray(order.items) ? order.items : [];
    const summary = order.summary || calculateOrderSummary(items);
    const sep = "━━━━━━━━━━━━━━━━━━━━";

    const out = [
      "🛍️ *TAPY STORE*",
      "*NEW ORDER REQUEST*",
      "",
      "Hello! I would like to place an order through Tapy Store.",
      "",
      sep,
      "",
      "📋 *ORDER INFORMATION*",
      "",
      `Order ID: ${cleanStr(order.orderNumber)}`,
      `Date: ${date}`,
      `Time: ${time}`,
      "",
      "Order Status: Pending Approval",
      "Payment Status: Awaiting Payment",
      "",
      sep,
      "",
      "👤 *CUSTOMER DETAILS*",
      "",
      `Name: ${cleanStr(c.fullName)}`,
      `Mobile: ${cleanStr(c.phone)}`,
    ];

    if (cleanStr(c.whatsappPhone) && cleanStr(c.whatsappPhone) !== cleanStr(c.phone)) {
      out.push(`WhatsApp: ${cleanStr(c.whatsappPhone)}`);
    }
    if (cleanStr(c.email)) {
      out.push(`Email: ${cleanStr(c.email)}`);
    }

    out.push("", sep, "", "📍 *DELIVERY ADDRESS*", "");
    if (cleanStr(c.houseFlat)) out.push(`House / Flat No: ${cleanStr(c.houseFlat)}`);
    if (cleanStr(c.building)) out.push(`Building: ${cleanStr(c.building)}`);
    if (cleanStr(c.street)) out.push(`Street: ${cleanStr(c.street)}`);
    if (cleanStr(c.area)) out.push(`Area: ${cleanStr(c.area)}`);
    if (cleanStr(c.landmark)) out.push(`Landmark: ${cleanStr(c.landmark)}`);
    if (cleanStr(c.city)) out.push(`City: ${cleanStr(c.city)}`);
    if (cleanStr(c.district)) out.push(`District: ${cleanStr(c.district)}`);
    if (cleanStr(c.state)) out.push(`State: ${cleanStr(c.state)}`);
    if (cleanStr(c.pincode)) out.push(`Pincode: ${cleanStr(c.pincode)}`);
    out.push(`Country: ${cleanStr(c.country) || "India"}`);

    out.push("", sep, "", "🛒 *ORDERED PRODUCTS*", "");
    out.push(items.map((it, idx) => buildProductBlock(it, idx, compact)).join(`\n\n${compact ? "" : sep + "\n\n"}`).replace(/\n{3,}/g, "\n\n"));

    out.push(
      "",
      sep,
      "",
      "💰 *BILL SUMMARY*",
      "",
      `Total Products: ${summary.totalProducts}`,
      `Total Quantity: ${summary.totalQuantity}`,
      "",
      `Subtotal: ${formatINRFromPaise(summary.subtotalPaise)}`,
      `Delivery Charges: ${formatINRFromPaise(summary.deliveryChargesPaise)}`,
      `Discount: ${formatINRFromPaise(summary.discountPaise)}`,
      `Taxes: ${formatINRFromPaise(summary.taxesPaise)}`,
      "",
      `*GRAND TOTAL: ${formatINRFromPaise(summary.grandTotalPaise)}*`,
      "",
      sep,
      "",
      "💳 *PAYMENT DETAILS*",
      "",
      "Payment Method: To be discussed on WhatsApp",
      "Payment Status: Pending",
      `Amount Payable: ${formatINRFromPaise(summary.grandTotalPaise)}`
    );

    if (cleanMultiline(c.notes)) {
      out.push("", sep, "", "📝 *ADDITIONAL INSTRUCTIONS*", "", cleanMultiline(c.notes));
    }

    out.push(
      "",
      sep,
      "",
      "I have reviewed the above order details.",
      "Please confirm product availability, payment details and estimated delivery time.",
      "",
      "Thank you!",
      "Sent through Tapy Store."
    );

    return out.join("\n");
  }

  function generateWhatsAppOrderURL(order) {
    const fullMessage = buildWhatsAppOrderMessage(order, { compact: false });
    const fullUrl = `https://wa.me/${STORE_WHATSAPP_NUMBER}?text=${encodeURIComponent(fullMessage)}`;

    if (fullUrl.length <= MAX_SAFE_URL_LENGTH) {
      return {
        url: fullUrl,
        message: fullMessage,
        fullMessage,
        isCompact: false,
      };
    }

    const compactMessage = buildWhatsAppOrderMessage(order, { compact: true });
    const compactUrl = `https://wa.me/${STORE_WHATSAPP_NUMBER}?text=${encodeURIComponent(compactMessage)}`;
    return {
      url: compactUrl,
      message: compactMessage,
      fullMessage,
      isCompact: true,
    };
  }

  function openWhatsAppOrder(whatsappURL) {
    if (typeof window === "undefined") {
      return { opened: false, url: whatsappURL };
    }
    try {
      const popup = window.open(whatsappURL, "_blank", "noopener,noreferrer");
      if (popup) {
        return { opened: true, url: whatsappURL };
      }
      return { opened: false, url: whatsappURL };
    } catch {
      return { opened: false, url: whatsappURL };
    }
  }

  const api = {
    STORE_WHATSAPP_NUMBER,
    STORE_WHATSAPP_DISPLAY,
    formatINRFromPaise,
    formatISTDateAndTime,
    extractVariantAttributes,
    getCheckoutCustomerDetails,
    validateCheckoutDetails,
    getOrderProducts,
    calculateOrderSummary,
    generateOrderReference,
    clearActiveOrderReference,
    buildWhatsAppOrderMessage,
    generateWhatsAppOrderURL,
    openWhatsAppOrder,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.TapyWhatsAppOrder = api;
})(typeof window !== "undefined" ? window : globalThis);

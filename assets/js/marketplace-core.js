(function (root) {
  "use strict";

  const STORE_WHATSAPP_NUMBER = "918073287188";
  const STORE_WHATSAPP_DISPLAY = "+91 8073287188";
  const MAX_SAFE_WA_URL_LEN = 7000;

  const ORDER_STATUSES = [
    "PENDING_APPROVAL",
    "CONFIRMED",
    "PROCESSING",
    "PACKED",
    "SHIPPED",
    "OUT_FOR_DELIVERY",
    "DELIVERED",
    "REJECTED",
    "CANCELLED",
    "EXPIRED",
    "RETURN_REQUESTED",
    "RETURNED",
  ];

  const PAYMENT_STATUSES = [
    "AWAITING_PAYMENT",
    "PAID",
    "FAILED",
    "PARTIALLY_REFUNDED",
    "REFUNDED",
  ];

  const STATUS_META = {
    PENDING_APPROVAL: { label: "Pending Approval", tone: "amber" },
    AWAITING_PAYMENT: { label: "Awaiting Payment", tone: "amber" },
    CONFIRMED: { label: "Confirmed", tone: "blue" },
    PROCESSING: { label: "Processing", tone: "purple" },
    PACKED: { label: "Packed", tone: "purple" },
    SHIPPED: { label: "Shipped", tone: "indigo" },
    OUT_FOR_DELIVERY: { label: "Out for Delivery", tone: "indigo" },
    DELIVERED: { label: "Delivered", tone: "green" },
    PAID: { label: "Paid", tone: "green" },
    REJECTED: { label: "Rejected", tone: "red" },
    FAILED: { label: "Failed", tone: "red" },
    CANCELLED: { label: "Cancelled", tone: "grey" },
    EXPIRED: { label: "Expired", tone: "grey" },
    RETURN_REQUESTED: { label: "Return Requested", tone: "amber" },
    RETURNED: { label: "Returned", tone: "teal" },
    REFUNDED: { label: "Refunded", tone: "teal" },
    PARTIALLY_REFUNDED: { label: "Partially Refunded", tone: "teal" },
  };

  function cleanStr(val) {
    if (val === undefined || val === null) return "";
    const s = String(val)
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
      .trim();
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

  function escHtml(str) {
    return String(str === undefined || str === null ? "" : str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c];
    });
  }

  function formatINR(paise) {
    const safePaise = Math.round(Number(paise) || 0);
    const rupees = safePaise / 100;
    const hasFrac = safePaise % 100 !== 0;
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: hasFrac ? 2 : 0,
      maximumFractionDigits: hasFrac ? 2 : 0,
    }).format(rupees);
  }

  function formatISTDateTime(isoDate) {
    const dt = isoDate ? new Date(isoDate) : new Date();
    const safe = Number.isNaN(dt.getTime()) ? new Date() : dt;
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
      .format(safe)
      .replace(/\bam\b/i, "AM")
      .replace(/\bpm\b/i, "PM") + " IST";
  }

  function normalizeIndianMobile(raw) {
    const digits = cleanStr(raw).replace(/\D/g, "");
    if (digits.length === 10) return digits;
    if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
    if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
    return "";
  }

  function toInternationalWhatsApp(raw) {
    const digits = cleanStr(raw).replace(/\D/g, "");
    if (digits.length === 10) return "91" + digits;
    if (digits.length === 12 && digits.startsWith("91")) return digits;
    if (digits.length === 11 && digits.startsWith("0")) return "91" + digits.slice(1);
    if (digits.length >= 11 && digits.length <= 15) return digits;
    return "";
  }

  function computeCommission(subtotalPaise, commissionBps) {
    const sub = Math.max(0, Math.round(Number(subtotalPaise) || 0));
    const bps = Math.max(0, Math.min(10000, Math.round(Number(commissionBps) || 0)));
    const commissionPaise = Math.floor((sub * bps) / 10000);
    return {
      commissionBps: bps,
      commissionPaise,
      netEarningsPaise: Math.max(0, sub - commissionPaise),
    };
  }

  function classifyInventoryRecord(inv, product, lowStockThreshold) {
    const orig = Number(inv.original_stock || 0);
    const avail = Number(inv.available_stock || 0);
    const reserved = Number(inv.reserved_stock || 0);
    const sold = Number(inv.sold_stock || 0);
    const threshold = Number(inv.low_stock_threshold ?? lowStockThreshold ?? 5);
    const pubStatus = product ? product.publication_status : "PUBLISHED";

    const tags = ["ALL"];
    if (pubStatus === "PENDING_REVIEW") tags.push("PENDING_APPROVAL");
    if (sold === 0) tags.push("NEVER_SOLD");
    if (sold > 0 && avail > 0) tags.push("PARTIALLY_SOLD");
    if (avail === 0 && sold > 0) tags.push("SOLD_OUT");
    if (avail > 0 && avail <= threshold) tags.push("LOW_STOCK");
    if (reserved > 0) tags.push("RESERVED_STOCK");
    return { orig, avail, reserved, sold, threshold, tags };
  }

  function validateCheckoutForm(customer, items) {
    const errors = [];
    if (!cleanStr(customer.fullName) || cleanStr(customer.fullName).length < 2) {
      errors.push({ fieldId: "co-name", message: "Full name is required." });
    }
    const phone = normalizeIndianMobile(customer.phone);
    if (!phone) {
      errors.push({ fieldId: "co-phone", message: "Enter a valid 10-digit mobile number." });
    }
    if (cleanStr(customer.rawWhatsappPhone) && !normalizeIndianMobile(customer.rawWhatsappPhone)) {
      errors.push({ fieldId: "co-whatsapp", message: "WhatsApp number must be 10 digits or left blank." });
    }
    if (cleanStr(customer.email) && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanStr(customer.email))) {
      errors.push({ fieldId: "co-email", message: "Enter a valid email address or leave blank." });
    }
    if (!cleanStr(customer.street) || cleanStr(customer.street).length < 3) {
      errors.push({ fieldId: "co-line1", message: "Street address is required." });
    }
    if (!cleanStr(customer.city) || cleanStr(customer.city).length < 2) {
      errors.push({ fieldId: "co-city", message: "City is required." });
    }
    if (!cleanStr(customer.state) || cleanStr(customer.state).length < 2) {
      errors.push({ fieldId: "co-state", message: "State is required." });
    }
    if (!/^\d{6}$/.test(cleanStr(customer.pincode))) {
      errors.push({ fieldId: "co-pin", message: "Enter a valid 6-digit Indian pincode." });
    }
    if (!Array.isArray(items) || items.length === 0) {
      errors.push({ fieldId: "co-err", message: "Your shopping bag is empty." });
    }
    return { valid: errors.length === 0, errors };
  }

  /**
   * Section 19 exact Buyer -> Store prefilled WhatsApp draft format.
   * Omits missing optional fields and never inserts credentials or undefined values.
   */
  function buildBuyerWhatsAppDraft(order, options) {
    const shortMode = Boolean(options && options.short);
    const addr = order.shipping_address_json || order.address || {};
    const items = Array.isArray(order.items) ? order.items : [];
    const dtStr = formatISTDateTime(order.created_at || order.createdAt);
    const name = cleanStr(order.customer_name || addr.fullName);
    const phone = cleanStr(order.customer_phone || addr.phone);
    const waPhone = cleanStr(order.customer_whatsapp || addr.whatsappPhone);

    const custLineParts = [name, phone].filter(Boolean);
    let custLine = custLineParts.join(" — ");
    if (waPhone && waPhone !== phone) {
      custLine += ` (WhatsApp: ${waPhone})`;
    }

    const addressParts = [
      cleanStr(addr.house_flat || addr.houseFlat) ? `Flat/House ${cleanStr(addr.house_flat || addr.houseFlat)}` : "",
      cleanStr(addr.building),
      cleanStr(addr.street || addr.line1),
      cleanStr(addr.area),
      cleanStr(addr.landmark) ? `Near ${cleanStr(addr.landmark)}` : "",
      cleanStr(addr.city),
      cleanStr(addr.district),
      cleanStr(addr.state),
      cleanStr(addr.pincode),
      cleanStr(addr.country) || "India",
    ].filter(Boolean);

    const lines = [
      "*TAPY STORE — NEW ORDER REQUEST*",
      `Order ID: ${cleanStr(order.order_number || order.orderNumber)}`,
      `Date: ${dtStr}`,
      "Status: Pending approval · Awaiting payment",
      "",
      "*Customer*",
      custLine,
      addressParts.join(", "),
      "",
      "*Items*",
    ];

    if (shortMode) {
      lines.push(`${items.length} item selection(s) saved under Order ID ${cleanStr(order.order_number || order.orderNumber)}.`);
      lines.push("(Full itemized list is too long for a single URL; please paste the copied full order details or view in Admin → Order Requests.)");
    } else {
      items.forEach(function (it, idx) {
        const skuPart = cleanStr(it.sku || it.product_id || it.productId) ? ` (${cleanStr(it.sku || it.product_id || it.productId)})` : "";
        const sellerPart = cleanStr(it.seller_name || it.sellerName || it.artisanName);
        lines.push(`${idx + 1}. ${cleanStr(it.product_name || it.name)}${skuPart}${sellerPart ? " — " + sellerPart : ""}`);

        const attrs = [
          cleanStr(it.size) ? `Size: ${cleanStr(it.size)}` : "",
          cleanStr(it.colour) ? `Colour: ${cleanStr(it.colour)}` : "",
          cleanStr(it.variant_label || it.variant || it.variantLabel) ? `Variant: ${cleanStr(it.variant_label || it.variant || it.variantLabel)}` : "",
          cleanStr(it.material) ? `Material: ${cleanStr(it.material)}` : "",
        ].filter(Boolean);
        if (attrs.length) lines.push(attrs.join(" | "));

        const qty = Number(it.quantity) || 0;
        const unit = Number(it.unit_price_paise ?? it.pricePaise) || 0;
        const sub = Number(it.subtotal_paise ?? unit * qty) || 0;
        lines.push(`${qty} × ${formatINR(unit)} = ${formatINR(sub)}`);
        if (idx < items.length - 1) lines.push("");
      });
    }

    lines.push(
      "",
      "*Summary*",
      `Subtotal: ${formatINR(order.subtotal_paise ?? 0)}`,
      `Discount: ${formatINR(order.discount_paise ?? 0)}`,
      `Delivery: ${formatINR(order.delivery_charges_paise ?? order.shippingPaise ?? 0)}`,
      `Tax: ${formatINR(order.tax_paise ?? 0)}`,
      `*Total payable: ${formatINR(order.grand_total_paise ?? order.totalPaise ?? 0)}*`
    );

    const notes = cleanMultiline(order.customer_notes || order.customerNotes);
    if (notes) {
      lines.push(`Notes: ${notes}`);
    }

    lines.push("", "Please confirm availability and payment details.");
    return lines.join("\n");
  }

  function buildBuyerWhatsAppURL(order, customStoreNumber) {
    const storeNum = toInternationalWhatsApp(customStoreNumber || STORE_WHATSAPP_NUMBER) || STORE_WHATSAPP_NUMBER;
    const fullDraft = buildBuyerWhatsAppDraft(order, { short: false });
    const fullUrl = `https://wa.me/${storeNum}?text=${encodeURIComponent(fullDraft)}`;
    if (fullUrl.length <= MAX_SAFE_WA_URL_LEN) {
      return { url: fullUrl, draft: fullDraft, fullDraft, isLongCart: false };
    }
    const shortDraft = buildBuyerWhatsAppDraft(order, { short: true });
    const shortUrl = `https://wa.me/${storeNum}?text=${encodeURIComponent(shortDraft)}`;
    return { url: shortUrl, draft: shortDraft, fullDraft, isLongCart: true };
  }

  /**
   * Section 15 exact Admin -> Customer follow-up WhatsApp URL.
   */
  function buildAdminToCustomerWhatsAppURL(order) {
    const rawNum = cleanStr(order.customer_whatsapp || order.customer_phone || (order.address && (order.address.whatsappPhone || order.address.phone)));
    const intlNum = toInternationalWhatsApp(rawNum);
    if (!intlNum) {
      return { valid: false, url: "", draft: "" };
    }
    const custName = cleanStr(order.customer_name || (order.address && order.address.fullName)) || "Customer";
    const orderId = cleanStr(order.order_number || order.orderNumber);
    const amount = formatINR(order.grand_total_paise ?? order.totalPaise ?? 0);

    const draft = [
      `Hello ${custName},`,
      "",
      "Thank you for placing your order with Tapy Store.",
      "",
      `Order ID: ${orderId}`,
      `Order Amount: ${amount}`,
      "",
      "Your order is awaiting payment confirmation.",
      "",
      "Please confirm your delivery details so we can proceed with your order.",
      "",
      "Thank you,",
      "Tapy Store",
    ].join("\n");

    return {
      valid: true,
      phone: intlNum,
      draft,
      url: `https://wa.me/${intlNum}?text=${encodeURIComponent(draft)}`,
    };
  }

  const api = {
    STORE_WHATSAPP_NUMBER,
    STORE_WHATSAPP_DISPLAY,
    ORDER_STATUSES,
    PAYMENT_STATUSES,
    STATUS_META,
    cleanStr,
    cleanMultiline,
    escHtml,
    formatINR,
    formatISTDateTime,
    normalizeIndianMobile,
    toInternationalWhatsApp,
    computeCommission,
    classifyInventoryRecord,
    validateCheckoutForm,
    buildBuyerWhatsAppDraft,
    buildBuyerWhatsAppURL,
    buildAdminToCustomerWhatsAppURL,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.TapyCore = api;
})(typeof window !== "undefined" ? window : globalThis);

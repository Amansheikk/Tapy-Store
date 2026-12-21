(function () {
  "use strict";

  const STORAGE_KEY = "tapy_store_static_v1";
  const RECENT_KEY = "tapy_recently_viewed_v1";
  const COMPARE_KEY = "tapy_compare_v1";

  const inrFormatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  });

  function formatPaise(paise) {
    return inrFormatter.format(Math.round((Number(paise) || 0) / 100));
  }

  function loadState() {
    const defaultState = {
      cart: [],
      wishlist: [],
      user: null,
      orders: [
        {
          id: "ord-demo-1001",
          orderNumber: "TAPY-2026-1001",
          userEmail: "customer@tapystore.demo",
          totalPaise: 155000,
          shippingPaise: 10000,
          paymentMethod: "razorpay_test",
          paymentStatus: "VERIFIED",
          address: {
            fullName: "Ananya Rao",
            phone: "9845012345",
            line1: "42, 3rd Cross, Malleshwaram",
            city: "Bengaluru",
            state: "Karnataka",
            pincode: "560003"
          },
          groups: [
            {
              artisanId: "art-1",
              artisanName: "Mohan Kumhar (Demo)",
              artisanTown: "Bhujodi, Gujarat",
              subtotalPaise: 145000,
              status: "PACKED",
              items: [
                {
                  productId: "prod-01",
                  variantLabel: "1.5 Litre · Natural Terracotta",
                  name: "Bhujodi Slip-Painted Water Jug",
                  pricePaise: 145000,
                  quantity: 1,
                  image: "assets/images/craft/pottery-vessel.jpg"
                }
              ]
            }
          ],
          createdAt: "2026-12-01T11:20:00Z"
        }
      ],
      applications: [
        {
          id: "app-1",
          name: "Kaveri Devi (Demo Applicant)",
          studioName: "Mithila Earth Ink Studio",
          craft: "Folk Painting",
          town: "Madhubani",
          state: "Bihar",
          story: "Third-generation bamboo-nib painter creating natural lampblack and turmeric wall scrolls.",
          status: "PENDING"
        },
        {
          id: "app-2",
          name: "Shankarappa V. (Demo Applicant)",
          studioName: "Khanapur Clay Wheel",
          craft: "Pottery & Terracotta",
          town: "Khanapur",
          state: "Karnataka",
          story: "Local potter producing unglazed water pots and festival oil lamps.",
          status: "PENDING"
        }
      ],
      auditLogs: [
        { actor: "admin@tapystore.demo", action: "SEED_INITIALIZED", target: "Demo Marketplace Catalogue", time: "2026-12-01" }
      ],
      siteContent: {
        announcement: "Every piece here is made by a named artisan.",
        footerLine: "Tapy store is a student project.",
        promotionsEnabled: false,
        codEnabled: true
      }
    };

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState;
      return { ...defaultState, ...JSON.parse(raw) };
    } catch {
      return defaultState;
    }
  }

  let state = loadState();
  // Saved lines may still reference the previous catalogue photographs.
  const currentPhotos = new Map(window.TapyData.PRODUCTS.map(p => [p.id,p.images[0]]));
  for (const item of [...state.cart, ...state.wishlist]) {
    if (currentPhotos.has(item.productId)) item.image = currentPhotos.get(item.productId);
  }
  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
    updateHeaderBadges();
  }

  const ICONS = {
    search: '<svg width="20" height="20" viewBox="0 0 256 256" fill="none" stroke="currentColor" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="112" cy="112" r="80"/><path d="M168.57 168.57L224 224"/></svg>',
    user: '<svg width="20" height="20" viewBox="0 0 256 256" fill="none" stroke="currentColor" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="128" cy="96" r="64"/><path d="M32 216c19.37-33.47 54.55-56 96-56s76.63 22.53 96 56"/></svg>',
    heart: '<svg width="20" height="20" viewBox="0 0 256 256" fill="none" stroke="currentColor" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M128 216S28 160 28 92a52 52 0 0 1 100-20 52 52 0 0 1 100 20c0 68-100 124-100 124Z"/></svg>',
    heartFill: '<svg width="20" height="20" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M178 32c-20.65 0-38.73 8.88-50 23.89C116.73 40.88 98.65 32 78 32a62.07 62.07 0 0 0-62 62c0 70 103.79 126.66 108.21 129a8 8 0 0 0 7.58 0C136.21 220.66 240 164 240 94a62.07 62.07 0 0 0-62-62Z"/></svg>',
    bag: '<svg width="20" height="20" viewBox="0 0 256 256" fill="none" stroke="currentColor" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="32" y="72" width="192" height="144" rx="8"/><path d="M88 72a40 40 0 0 1 80 0"/></svg>',
    eye: '<svg width="18" height="18" viewBox="0 0 256 256" fill="none" stroke="currentColor" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M128 56C48 56 16 128 16 128s32 72 112 72 112-72 112-72-32-72-112-72Z"/><circle cx="128" cy="128" r="36"/></svg>',
    compare: '<svg width="18" height="18" viewBox="0 0 256 256" fill="none" stroke="currentColor" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="32" y="48" width="80" height="160" rx="8"/><rect x="144" y="48" width="80" height="160" rx="8"/></svg>',
    menu: '<svg width="22" height="22" viewBox="0 0 256 256" fill="none" stroke="currentColor" stroke-width="14" stroke-linecap="round" aria-hidden="true"><line x1="40" y1="128" x2="216" y2="128"/><line x1="40" y1="64" x2="216" y2="64"/><line x1="40" y1="192" x2="216" y2="192"/></svg>',
    sparkle: '<svg width="18" height="18" viewBox="0 0 256 256" fill="none" stroke="currentColor" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M128 24l24 72 72 24-72 24-24 72-24-72-72-24 72-24 24-72z"/></svg>',
    home: '<svg width="20" height="20" viewBox="0 0 256 256" fill="none" stroke="currentColor" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M152 208V160a8 8 0 0 0-8-8h-32a8 8 0 0 0-8 8v48a8 8 0 0 1-8 8H48a8 8 0 0 1-8-8V115.54a8 8 0 0 1 2.62-5.92l80-75.54a8 8 0 0 1 10.77 0l80 75.54a8 8 0 0 1 2.61 5.92V208a8 8 0 0 1-8 8h-48a8 8 0 0 1-8-8Z"/></svg>',
    compass: '<svg width="20" height="20" viewBox="0 0 256 256" fill="none" stroke="currentColor" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="128" cy="128" r="96"/><polygon points="172 84 146 146 84 172 110 110 172 84"/></svg>',
    close: '<svg width="20" height="20" viewBox="0 0 256 256" fill="none" stroke="currentColor" stroke-width="14" stroke-linecap="round" aria-hidden="true"><line x1="200" y1="56" x2="56" y2="200"/><line x1="200" y1="200" x2="56" y2="56"/></svg>'
  };

  function getParam(name) {
    return new URLSearchParams(window.location.search).get(name) || "";
  }

  function showToast(title, actionLabel, onAction) {
    let stack = document.getElementById("kk-toast-stack");
    if (!stack) {
      stack = document.createElement("div");
      stack.id = "kk-toast-stack";
      stack.className = "kk-toast-stack";
      stack.setAttribute("aria-live", "polite");
      document.body.appendChild(stack);
    }
    const toast = document.createElement("div");
    toast.className = "kk-toast";
    toast.innerHTML = `
      <div>
        <strong>${title}</strong>
        ${actionLabel ? `<br><button type="button" class="kk-toast-act" style="background:none;border:0;padding:0;margin-top:4px;color:var(--kk-terracotta-deep);font-weight:600;text-decoration:underline;cursor:pointer">${actionLabel}</button>` : ""}
      </div>
      <button type="button" aria-label="Dismiss" style="background:none;border:0;cursor:pointer;padding:4px">${ICONS.close}</button>
    `;
    stack.appendChild(toast);
    if (actionLabel && onAction) {
      toast.querySelector(".kk-toast-act").addEventListener("click", () => {
        onAction();
        toast.remove();
      });
    }
    toast.querySelector("button[aria-label='Dismiss']").addEventListener("click", () => toast.remove());
    setTimeout(() => toast.remove(), 4200);
  }

  // Accessible Focus Trap Helper
  let lastFocusedBeforeModal = null;
  let activeTrapHandler = null;
  function engageTrap(container) {
    if (!container) return;
    lastFocusedBeforeModal = document.activeElement;
    if (activeTrapHandler) document.removeEventListener("keydown", activeTrapHandler);
    activeTrapHandler = (e) => {
      if (e.key !== "Tab") return;
      const focusables = Array.from(
        container.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
      ).filter((el) => el.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", activeTrapHandler);
    setTimeout(() => {
      const first = container.querySelector('input, button, a[href], select, textarea');
      if (first) first.focus();
    }, 30);
  }

  function releaseTrap() {
    if (activeTrapHandler) {
      document.removeEventListener("keydown", activeTrapHandler);
      activeTrapHandler = null;
    }
    if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === "function") {
      try { lastFocusedBeforeModal.focus(); } catch {}
      lastFocusedBeforeModal = null;
    }
  }

  // Recently Viewed & Compare Helpers
  function recordRecentlyViewed(productId) {
    if (!productId) return;
    try {
      const prev = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]").filter((id) => id !== productId);
      prev.unshift(productId);
      localStorage.setItem(RECENT_KEY, JSON.stringify(prev.slice(0, 8)));
    } catch {}
  }

  function getRecentlyViewed(excludeId) {
    try {
      const ids = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
      return ids
        .filter((id) => id !== excludeId)
        .map((id) => window.TapyData.PRODUCTS.find((p) => p.id === id))
        .filter(Boolean);
    } catch {
      return [];
    }
  }

  function getCompareIds() {
    try {
      return JSON.parse(localStorage.getItem(COMPARE_KEY) || "[]");
    } catch {
      return [];
    }
  }

  function toggleCompare(productId) {
    let ids = getCompareIds();
    if (ids.includes(productId)) {
      ids = ids.filter((id) => id !== productId);
      showToast("Removed from comparison");
    } else {
      if (ids.length >= 3) {
        ids.shift();
      }
      ids.push(productId);
      showToast("Added to comparison (" + ids.length + "/3)");
    }
    try { localStorage.setItem(COMPARE_KEY, JSON.stringify(ids)); } catch {}
    renderCompareBar();
    document.querySelectorAll("[data-compare]").forEach((btn) => {
      const active = ids.includes(btn.getAttribute("data-compare"));
      btn.setAttribute("aria-pressed", String(active));
      btn.style.background = active ? "var(--kk-forest)" : "";
      btn.style.color = active ? "var(--kk-ivory)" : "";
    });
    return ids;
  }

  function addToCart(productId, variantId, qty) {
    const product = window.TapyData.PRODUCTS.find((p) => p.id === productId);
    if (!product) return;
    const variant = product.variants.find((v) => v.id === variantId) || product.variants[0];
    const existing = state.cart.find((c) => c.productId === product.id && c.variantId === variant.id);
    if (existing) {
      existing.quantity = Math.min(variant.stock, existing.quantity + (qty || 1));
    } else {
      state.cart.push({
        productId: product.id,
        variantId: variant.id,
        variantLabel: variant.label,
        name: product.name,
        slug: product.slug,
        pricePaise: variant.pricePaise,
        quantity: qty || 1,
        image: product.images[0],
        artisanId: product.artisanId,
        artisanName: product.artisanName,
        artisanTown: product.artisanTown,
        storeSlug: product.storeSlug,
        maxStock: variant.stock
      });
    }
    saveState();
    renderCartDrawerBody();
    showToast(`Added ${product.name}`, "View bag", () => { window.location.href = "bag.html"; });
  }

  function removeFromCart(productId, variantId) {
    const idx = state.cart.findIndex((c) => c.productId === productId && c.variantId === variantId);
    if (idx === -1) return;
    const [removed] = state.cart.splice(idx, 1);
    saveState();
    renderCartDrawerBody();
    showToast(`Removed ${removed.name}`, "Undo", () => {
      state.cart.push(removed);
      saveState();
      renderCartDrawerBody();
    });
  }

  function toggleWishlist(productId) {
    const product = window.TapyData.PRODUCTS.find((p) => p.id === productId);
    if (!product) return false;
    const idx = state.wishlist.findIndex((w) => w.productId === product.id);
    if (idx > -1) {
      state.wishlist.splice(idx, 1);
      saveState();
      showToast(`Removed ${product.name} from saved`);
      return false;
    }
    state.wishlist.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      pricePaise: product.pricePaise,
      image: product.images[0],
      artisanName: product.artisanName,
      artisanTown: product.artisanTown,
      craft: product.craft
    });
    saveState();
    showToast(`Saved ${product.name}`);
    return true;
  }

  function isWishlisted(productId) {
    return state.wishlist.some((w) => w.productId === productId);
  }

  function pic(src, opts) {
    if (window.TapyPicture) return window.TapyPicture(src, opts);
    const o = opts || {};
    const alt = String(o.alt || "").replace(/"/g, "&quot;");
    const cls = o.className ? ` class="${o.className}"` : "";
    const style = o.style ? ` style="${o.style}"` : "";
    const aria = o.ariaHidden ? ' aria-hidden="true"' : "";
    return `<img src="${src}" alt="${alt}"${cls}${style}${aria} loading="${o.eager ? "eager" : "lazy"}">`;
  }

  function renderProductCardHTML(product, opts) {
    const o = opts || {};
    const saved = isWishlisted(product.id);
    const compared = getCompareIds().includes(product.id);
    const sized = product.collection === "menswear";
    const action = sized ? "data-qv" : "data-add";
    const label = sized ? "Choose size" : "Add to bag";
    return `
      <article class="kk-product-card" data-product-id="${product.id}">
        <div class="kk-product-media">
          <a href="product.html?slug=${encodeURIComponent(product.slug)}">
            ${pic(product.images[0], { alt: "Illustrative " + product.name, sizes: "(min-width:1024px) 30vw, 62vw" })}
          </a>
          <span class="kk-tag" style="position:absolute;top:10px;left:10px;pointer-events:none">Illustrative</span>
          <div class="kk-card-actions-top">
            <button type="button" class="kk-wishlist-btn" data-wish="${product.id}" aria-label="${saved ? "Remove from saved" : "Save"} ${product.name}" aria-pressed="${saved}" style="color:${saved ? "var(--kk-terracotta-deep)" : "var(--kk-charcoal)"}">
              ${saved ? ICONS.heartFill : ICONS.heart}
            </button>
            <button type="button" class="kk-qv-trigger" data-qv="${product.id}" aria-label="Quick view ${product.name}" title="Quick view">
              ${ICONS.eye}
            </button>
            ${o.showCompare ? `<button type="button" class="kk-qv-trigger" data-compare="${product.id}" aria-label="Compare ${product.name}" aria-pressed="${compared}" title="Compare" style="${compared ? "background:var(--kk-forest);color:var(--kk-ivory)" : ""}">${ICONS.compare}</button>` : ""}
          </div>
          <div class="kk-quickadd-desktop">
            <button type="button" class="kk-btn kk-btn-forest kk-btn-full kk-magnetic" ${action}="${product.id}">
              ${ICONS.bag} <span>${label}</span>
            </button>
          </div>
        </div>
        <div style="margin-top:14px">
          <p style="margin:0;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.08em;color:var(--kk-mist)">
            ${product.artisanName} · ${product.artisanTown} · ${product.craft}
          </p>
          <a href="product.html?slug=${encodeURIComponent(product.slug)}" class="font-display" style="display:block;margin-top:4px;font-size:24px;font-weight:500;line-height:1.2;color:var(--kk-forest)">
            ${product.name}
          </a>
          <p class="text-price" style="margin:6px 0 0;font-size:18px;color:var(--kk-charcoal)">${formatPaise(product.pricePaise)}</p>
          <button type="button" class="kk-btn kk-btn-secondary kk-btn-full kk-quickadd-mobile" style="margin-top:10px" ${action}="${product.id}">
            ${label}
          </button>
        </div>
      </article>
    `;
  }

  function wireProductCardEvents(container) {
    (container || document).querySelectorAll("[data-add]").forEach((btn) => {
      if (btn.dataset.wired) return;
      btn.dataset.wired = "1";
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        const pid = btn.getAttribute("data-add");
        addToCart(pid, null, 1);
        const span = btn.querySelector("span");
        if (span) {
          span.textContent = "Added";
          setTimeout(() => { span.textContent = "Add to bag"; }, 1400);
        }
      });
    });

    (container || document).querySelectorAll("[data-wish]").forEach((btn) => {
      if (btn.dataset.wired) return;
      btn.dataset.wired = "1";
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        const pid = btn.getAttribute("data-wish");
        const nowSaved = toggleWishlist(pid);
        btn.innerHTML = nowSaved ? ICONS.heartFill : ICONS.heart;
        btn.setAttribute("aria-pressed", String(nowSaved));
        btn.style.color = nowSaved ? "var(--kk-terracotta-deep)" : "var(--kk-charcoal)";
        if (window.gsap && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          window.gsap.fromTo(btn, { scale: 0.85 }, { scale: 1, duration: 0.35, ease: "back.out(2.2)" });
        }
      });
    });

    (container || document).querySelectorAll("[data-qv]").forEach((btn) => {
      if (btn.dataset.wired) return;
      btn.dataset.wired = "1";
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        openQuickView(btn.getAttribute("data-qv"));
      });
    });

    (container || document).querySelectorAll("[data-compare]").forEach((btn) => {
      if (btn.dataset.wired) return;
      btn.dataset.wired = "1";
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        toggleCompare(btn.getAttribute("data-compare"));
      });
    });
  }

  function updateHeaderBadges() {
    const bagQty = state.cart.reduce((s, i) => s + i.quantity, 0);
    document.querySelectorAll("[data-bag-count]").forEach((el) => { el.textContent = String(bagQty); });
    document.querySelectorAll("[data-wish-count]").forEach((el) => {
      el.textContent = String(state.wishlist.length);
      el.style.display = state.wishlist.length > 0 ? "inline-flex" : "none";
    });
  }

  function renderCartDrawerBody() {
    const body = document.getElementById("kk-cart-drawer-body");
    if (!body) return;
    if (state.cart.length === 0) {
      body.innerHTML = `
        <div class="kk-card" style="text-align:center;padding:40px 20px">
          <h3 class="font-display" style="font-size:26px;color:var(--kk-forest)">Your bag is empty</h3>
          <p style="color:var(--kk-mist);font-size:14px">Explore handmade pieces crafted by named Indian artisans.</p>
          <a href="shop.html" class="kk-btn kk-btn-secondary" style="margin-top:12px">Explore crafts</a>
        </div>
      `;
      return;
    }
    const subtotal = state.cart.reduce((s, i) => s + i.pricePaise * i.quantity, 0);
    body.innerHTML = `
      <div style="display:flex;flex-direction:column;height:100%;justify-content:space-between;gap:20px">
        <ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:14px">
          ${state.cart.map((item) => `
            <li style="display:flex;gap:12px;border-bottom:1px solid var(--kk-linen);padding-bottom:14px">
              <img src="${item.image}" alt="${item.name}" style="width:72px;height:88px;object-fit:cover;background:var(--kk-cream);flex-shrink:0">
              <div style="flex:1;min-width:0">
                <p style="margin:0;font-size:11px;font-weight:600;text-transform:uppercase;color:var(--kk-mist)">${item.artisanName}</p>
                <a href="product.html?slug=${encodeURIComponent(item.slug)}" class="font-display" style="font-size:20px;color:var(--kk-forest)">${item.name}</a>
                <p style="margin:2px 0 8px;font-size:12px;color:var(--kk-mist)">${item.variantLabel} · Qty ${item.quantity}</p>
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <span class="text-price">${formatPaise(item.pricePaise * item.quantity)}</span>
                  <button type="button" data-drawer-rm="${item.productId}|${item.variantId}" style="background:none;border:0;color:var(--kk-brick-text);font-size:12px;cursor:pointer;text-decoration:underline">Remove</button>
                </div>
              </div>
            </li>
          `).join("")}
        </ul>
        <div style="border-top:1px solid var(--kk-linen);padding-top:16px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
            <span style="color:var(--kk-mist)">Subtotal</span>
            <span class="text-price" style="font-size:18px;color:var(--kk-forest)">${formatPaise(subtotal)}</span>
          </div>
          <p style="margin:0 0 14px;font-size:12px;color:var(--kk-mist)">Shipping calculated per artisan studio at checkout.</p>
          <div style="display:flex;flex-direction:column;gap:8px">
            <a href="checkout.html" class="kk-btn kk-btn-primary kk-btn-full">Proceed to checkout</a>
            <a href="bag.html" class="kk-btn kk-btn-secondary kk-btn-full">View full bag</a>
          </div>
        </div>
      </div>
    `;
    body.querySelectorAll("[data-drawer-rm]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [pid, vid] = btn.getAttribute("data-drawer-rm").split("|");
        removeFromCart(pid, vid);
      });
    });
  }

  // Quick View & Compare Modals
  function ensureGlobalModals() {
    if (document.getElementById("kk-qv-modal")) return;
    const holder = document.createElement("div");
    holder.innerHTML = `
      <div class="kk-modal" id="kk-qv-modal" role="dialog" aria-modal="true" aria-label="Quick view product">
        <div class="kk-modal-dialog" id="kk-qv-dialog" data-lenis-prevent></div>
      </div>
      <div class="kk-modal" id="kk-compare-modal" role="dialog" aria-modal="true" aria-label="Compare handmade pieces">
        <div class="kk-modal-dialog" id="kk-compare-dialog" data-lenis-prevent style="max-width:960px"></div>
      </div>
      <div class="kk-modal" id="kk-confirm-modal" role="dialog" aria-modal="true" aria-label="Confirm action">
        <div class="kk-modal-dialog" id="kk-confirm-dialog" data-lenis-prevent style="max-width:440px"></div>
      </div>
      <div class="kk-compare-bar" id="kk-compare-bar" aria-live="polite"></div>
    `;
    document.body.appendChild(holder);
  }

  function closeGlobalModals() {
    ["kk-qv-modal", "kk-compare-modal", "kk-confirm-modal"].forEach((id) => {
      const m = document.getElementById(id);
      if (m) m.classList.remove("open");
    });
    const backdrop = document.getElementById("kk-backdrop");
    if (backdrop) backdrop.classList.remove("open");
    if (window.TapyMotion && window.TapyMotion.startLenis) window.TapyMotion.startLenis();
    releaseTrap();
  }

  function openQuickView(productId) {
    ensureGlobalModals();
    const product = window.TapyData.PRODUCTS.find((p) => p.id === productId);
    if (!product) return;
    const modal = document.getElementById("kk-qv-modal");
    const dlg = document.getElementById("kk-qv-dialog");
    let selVar = product.variants[0];

    dlg.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
        <span class="text-eyebrow">Quick Inspection · ${product.craft}</span>
        <button type="button" class="kk-icon-btn" id="kk-qv-close" aria-label="Close quick view">${ICONS.close}</button>
      </div>
      <div class="kk-qv-grid">
        <div style="position:relative;aspect-ratio:4/5;background:var(--kk-cream);overflow:hidden;border:1px solid var(--kk-linen)">
          ${pic(product.images[0], { alt: product.name, sizes: "(min-width:768px) 360px, 90vw", style: "width:100%;height:100%;object-fit:cover" })}
          <span class="kk-tag" style="position:absolute;top:12px;left:12px">Illustrative</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:14px">
          <p style="margin:0;font-size:12px;font-weight:600;text-transform:uppercase;color:var(--kk-mist)">${product.artisanName} · ${product.artisanTown}</p>
          <h2 class="font-display" style="margin:0;font-size:32px;line-height:1.1;color:var(--kk-forest)">${product.name}</h2>
          <p id="qv-price" class="text-price" style="margin:0;font-size:22px;color:var(--kk-forest)">${formatPaise(selVar.pricePaise)}</p>
          <p style="margin:0;font-size:15px">${product.description}</p>
          <div>
            <p style="margin:0 0 6px;font-size:12px;font-weight:600;text-transform:uppercase;color:var(--kk-mist)">${product.collection === "menswear" ? "Size · Chest" : "Edition"}</p>
            <div style="display:flex;flex-wrap:wrap;gap:8px" id="qv-vars">
              ${product.variants.map((v, i) => `<button type="button" class="kk-chip ${i === 0 ? "active" : ""}" data-qvv="${v.id}">${v.label}</button>`).join("")}
            </div>
          </div>
          <p style="margin:0;font-size:13px;color:var(--kk-mist)"><strong>Materials:</strong> ${product.materials.join(" · ")}<br><strong>Size:</strong> ${product.dimensions}</p>
          <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:auto;padding-top:12px">
            <button type="button" id="qv-add" class="kk-btn kk-btn-primary" style="flex:1">Add to bag</button>
            <a href="product.html?slug=${encodeURIComponent(product.slug)}" class="kk-btn kk-btn-secondary">Full details →</a>
          </div>
        </div>
      </div>
    `;
    dlg.querySelector("#kk-qv-close").addEventListener("click", closeGlobalModals);
    dlg.querySelectorAll("[data-qvv]").forEach((b) => {
      b.addEventListener("click", () => {
        selVar = product.variants.find((v) => v.id === b.getAttribute("data-qvv")) || product.variants[0];
        dlg.querySelectorAll("[data-qvv]").forEach((x) => x.classList.toggle("active", x === b));
        dlg.querySelector("#qv-price").textContent = formatPaise(selVar.pricePaise);
      });
    });
    dlg.querySelector("#qv-add").addEventListener("click", () => {
      addToCart(product.id, selVar.id, 1);
      closeGlobalModals();
    });
    const backdrop = document.getElementById("kk-backdrop");
    if (backdrop) backdrop.classList.add("open");
    if (window.TapyMotion && window.TapyMotion.stopLenis) window.TapyMotion.stopLenis();
    modal.classList.add("open");
    engageTrap(dlg);
  }

  function renderCompareBar() {
    const bar = document.getElementById("kk-compare-bar");
    if (!bar) return;
    const ids = getCompareIds();
    if (ids.length === 0) {
      bar.classList.remove("open");
      bar.innerHTML = "";
      return;
    }
    const items = ids.map((id) => window.TapyData.PRODUCTS.find((p) => p.id === id)).filter(Boolean);
    bar.classList.add("open");
    bar.innerHTML = `
      <span style="font-size:13px;font-weight:600">${items.length} selected to compare</span>
      <button type="button" id="kk-open-compare" class="kk-btn kk-btn-sm" style="background:var(--kk-terracotta-deep);color:#fff" ${items.length < 2 ? "disabled" : ""}>Compare (${items.length}/3)</button>
      <button type="button" id="kk-clear-compare" style="background:none;border:0;color:var(--kk-gold-light);font-size:12px;text-decoration:underline;cursor:pointer">Clear</button>
    `;
    bar.querySelector("#kk-clear-compare").addEventListener("click", () => {
      try { localStorage.removeItem(COMPARE_KEY); } catch {}
      renderCompareBar();
      document.querySelectorAll("[data-compare]").forEach((b) => {
        b.setAttribute("aria-pressed", "false");
        b.style.background = "";
        b.style.color = "";
      });
    });
    const openBtn = bar.querySelector("#kk-open-compare");
    if (openBtn && items.length >= 2) {
      openBtn.addEventListener("click", () => openCompareModal(items));
    }
  }

  function openCompareModal(items) {
    ensureGlobalModals();
    const modal = document.getElementById("kk-compare-modal");
    const dlg = document.getElementById("kk-compare-dialog");
    dlg.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
        <div>
          <span class="text-eyebrow">Side-by-Side Specification</span>
          <h2 class="font-display" style="margin:4px 0 0;font-size:30px;color:var(--kk-forest)">Compare Craft Pieces</h2>
        </div>
        <button type="button" class="kk-icon-btn" id="kk-cmp-close" aria-label="Close comparison">${ICONS.close}</button>
      </div>
      <div class="kk-table-wrap">
        <table class="kk-table">
          <thead>
            <tr>
              <th>Attribute</th>
              ${items.map((p) => `<th><a href="product.html?slug=${encodeURIComponent(p.slug)}" style="color:var(--kk-forest);text-decoration:underline">${p.name}</a></th>`).join("")}
            </tr>
          </thead>
          <tbody>
            <tr><td><strong>Preview</strong></td>${items.map((p) => `<td><img src="${p.images[0]}" alt="${p.name}" style="width:88px;height:110px;object-fit:cover"></td>`).join("")}</tr>
            <tr><td><strong>Price</strong></td>${items.map((p) => `<td class="text-price">${formatPaise(p.pricePaise)}</td>`).join("")}</tr>
            <tr><td><strong>Artisan &amp; Town</strong></td>${items.map((p) => `<td>${p.artisanName}<br><span style="color:var(--kk-mist);font-size:12px">${p.artisanTown}</span></td>`).join("")}</tr>
            <tr><td><strong>Craft &amp; Region</strong></td>${items.map((p) => `<td>${p.craft} · ${p.region}</td>`).join("")}</tr>
            <tr><td><strong>Materials</strong></td>${items.map((p) => `<td>${p.materials.join(", ")}</td>`).join("")}</tr>
            <tr><td><strong>Dimensions &amp; Weight</strong></td>${items.map((p) => `<td>${p.dimensions} · ${p.weightGrams} g</td>`).join("")}</tr>
            <tr><td><strong>Care</strong></td>${items.map((p) => `<td style="font-size:13px">${p.careNote}</td>`).join("")}</tr>
          </tbody>
        </table>
      </div>
    `;
    dlg.querySelector("#kk-cmp-close").addEventListener("click", closeGlobalModals);
    const backdrop = document.getElementById("kk-backdrop");
    if (backdrop) backdrop.classList.add("open");
    if (window.TapyMotion && window.TapyMotion.stopLenis) window.TapyMotion.stopLenis();
    modal.classList.add("open");
    engageTrap(dlg);
  }

  function confirmDialog(title, message, confirmLabel, onConfirm) {
    ensureGlobalModals();
    const modal = document.getElementById("kk-confirm-modal");
    const dlg = document.getElementById("kk-confirm-dialog");
    dlg.innerHTML = `
      <h2 class="font-display" style="margin:0 0 8px;font-size:28px;color:var(--kk-forest)">${title}</h2>
      <p style="margin:0 0 20px;font-size:15px;color:var(--kk-charcoal)">${message}</p>
      <div style="display:flex;justify-content:flex-end;gap:10px">
        <button type="button" id="kk-conf-cancel" class="kk-btn kk-btn-ghost kk-btn-sm">Cancel</button>
        <button type="button" id="kk-conf-ok" class="kk-btn kk-btn-primary kk-btn-sm">${confirmLabel || "Confirm"}</button>
      </div>
    `;
    dlg.querySelector("#kk-conf-cancel").addEventListener("click", closeGlobalModals);
    dlg.querySelector("#kk-conf-ok").addEventListener("click", () => {
      closeGlobalModals();
      if (typeof onConfirm === "function") onConfirm();
    });
    const backdrop = document.getElementById("kk-backdrop");
    if (backdrop) backdrop.classList.add("open");
    if (window.TapyMotion && window.TapyMotion.stopLenis) window.TapyMotion.stopLenis();
    modal.classList.add("open");
    engageTrap(dlg);
  }

  function injectPublicShell() {
    ensureGlobalModals();
    const body = document.body;
    if (body.dataset.shell !== "public") return;

    const page = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
    const isHome = page === "" || page === "index.html";
    const hideTabBar = page === "checkout.html";

    const announcement = document.createElement("div");
    announcement.className = "kk-announcement";
    announcement.id = "kk-announcement";
    announcement.textContent = state.siteContent.announcement || window.TapyData.DEFAULT_ANNOUNCEMENTS[0];

    const header = document.createElement("header");
    header.className = "kk-header" + (isHome ? " transparent-top" : "");
    header.id = "kk-site-header";
    header.innerHTML = `
      <div class="kk-container kk-header-desktop">
        <a href="index.html" class="kk-wordmark" aria-label="Tapy store home">
          <span class="kk-wordmark-main">Tapy</span>
          <span class="kk-wordmark-sub">store</span>
        </a>
        <nav class="kk-nav-links" aria-label="Main navigation">
          <button type="button" id="kk-mega-toggle" class="kk-nav-link" aria-expanded="false" aria-controls="kk-megamenu" style="background:none;border:0;cursor:pointer">Shop</button>
          <a href="shop.html?q=menswear" class="kk-nav-link">Menswear</a>
          <a href="craft.html?slug=handloom-textiles" class="kk-nav-link ${page === "craft.html" ? "active" : ""}">Crafts</a>
          <a href="region.html?slug=south-india" class="kk-nav-link ${page === "region.html" ? "active" : ""}">Regions</a>
          <a href="stories.html" class="kk-nav-link ${page === "stories.html" ? "active" : ""}">Stories</a>
        </nav>
        <div class="kk-nav-actions">
          <button type="button" class="kk-icon-btn" id="kk-open-search-d" aria-label="Open AI craft search">${ICONS.search}</button>
          <a href="account.html" class="kk-icon-btn" aria-label="Customer account">${ICONS.user}</a>
          <a href="wishlist.html" class="kk-icon-btn" style="position:relative" aria-label="Saved pieces">
            ${ICONS.heart}
            <span data-wish-count class="kk-count-pill" style="position:absolute;top:2px;right:2px;min-width:16px;height:16px;font-size:10px;background:var(--kk-forest)">0</span>
          </a>
          <button type="button" class="kk-icon-btn" id="kk-open-bag-d" style="width:auto;padding:0 10px;gap:6px" aria-label="Open shopping bag">
            ${ICONS.bag}
            <span data-bag-count class="kk-count-pill">0</span>
          </button>
        </div>
      </div>

      <div class="kk-container kk-header-mobile">
        <button type="button" class="kk-icon-btn" id="kk-open-mobmenu" aria-label="Open menu">${ICONS.menu}</button>
        <a href="index.html" class="kk-wordmark" aria-label="Tapy store home">
          <span class="kk-wordmark-main">Tapy</span>
          <span class="kk-wordmark-sub">store</span>
        </a>
        <button type="button" class="kk-icon-btn" id="kk-open-search-m" aria-label="Open search">${ICONS.search}</button>
      </div>

      <div class="kk-megamenu" id="kk-megamenu" aria-label="Shop by craft">
        <div class="kk-container">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px">
            <div>
              <p class="text-eyebrow">Indian Craft Traditions</p>
              <h2 class="font-display" style="margin:4px 0 0;font-size:26px;color:var(--kk-forest)">Explore handmade collections</h2>
            </div>
            <a href="shop.html" style="font-size:14px;font-weight:600;color:var(--kk-terracotta-deep);text-decoration:underline">View all ${window.TapyData.PRODUCTS.length} pieces →</a>
          </div>
          <div class="kk-megamenu-grid">
            ${window.TapyData.CRAFTS.slice(0, 8).map((c) => `
              <a href="craft.html?slug=${c.slug}" class="kk-megamenu-item">
                ${pic(c.image, { alt: c.imageAlt, sizes: "64px" })}
                <div>
                  <div class="font-display" style="font-size:20px;color:var(--kk-forest)">${c.name}</div>
                  <div style="font-size:12px;color:var(--kk-mist)">${c.subCrafts[0]}</div>
                </div>
              </a>
            `).join("")}
          </div>
        </div>
      </div>
    `;

    const skip = document.createElement("a");
    skip.href = "#main-content";
    skip.className = "sr-only skip-link";
    skip.textContent = "Skip to main content";

    body.prepend(header);
    body.prepend(announcement);
    body.prepend(skip);
    body.classList.add("kk-shell-ready");

    const extra = document.createElement("div");
    extra.innerHTML = `
      <div class="kk-thread-progress-desktop" aria-hidden="true">
        <svg viewBox="0 0 14 100" preserveAspectRatio="none">
          <line x1="7" y1="0" x2="7" y2="100" stroke="#DDD0BA" stroke-width="1.5"/>
          <line class="kk-thread-line-fill" x1="7" y1="0" x2="7" y2="100" stroke="#C7A267" stroke-width="2.2" stroke-linecap="round" pathLength="100"/>
        </svg>
      </div>
      <div class="kk-thread-progress-mobile" aria-hidden="true">
        <svg viewBox="0 0 100 4" preserveAspectRatio="none">
          <line x1="0" y1="2" x2="100" y2="2" stroke="#DDD0BA" stroke-width="1.5"/>
          <line class="kk-thread-line-fill" x1="0" y1="2" x2="100" y2="2" stroke="#C7A267" stroke-width="2.5" stroke-linecap="round" pathLength="100"/>
        </svg>
      </div>
      <div class="kk-backdrop" id="kk-backdrop"></div>

      <div class="kk-search-overlay" id="kk-search-overlay" role="dialog" aria-modal="true" aria-label="Smart search">
        <div class="kk-container">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
            <span style="display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.12em;color:var(--kk-loom)">${ICONS.sparkle} Smart Craft Search</span>
            <button type="button" class="kk-icon-btn" id="kk-close-search" aria-label="Close search">${ICONS.close}</button>
          </div>
          <form id="kk-overlay-search-form" style="display:flex;flex-wrap:wrap;gap:10px">
            <input type="search" id="kk-overlay-search-input" class="kk-input" style="flex:1;min-width:220px" placeholder="Search kurtas, hand-painted plates, jhumkas, brass lamps...">
            <button type="submit" class="kk-btn kk-btn-primary kk-btn-lg">Search crafts</button>
          </form>
          <div style="margin-top:16px;display:flex;flex-wrap:wrap;gap:8px">
            ${[
              "men’s kurtas",
              "indigo block-printed kurta",
              "hand-painted dinner plates",
              "handmade jewellery under ₹2,000",
              "products from Karnataka"
            ].map((s) => `<a href="shop.html?q=${encodeURIComponent(s)}" class="kk-chip kk-chip-ai">${s}</a>`).join("")}
          </div>
        </div>
      </div>

      <aside class="kk-drawer" id="kk-cart-drawer" role="dialog" aria-modal="true" aria-label="Shopping bag">
        <div style="display:flex;align-items:center;justify-content:space-between;padding:18px 24px;border-bottom:1px solid var(--kk-linen)">
          <h2 class="font-display" style="margin:0;font-size:28px;color:var(--kk-forest)">Your Bag</h2>
          <button type="button" class="kk-icon-btn" id="kk-close-bag" aria-label="Close bag">${ICONS.close}</button>
        </div>
        <div id="kk-cart-drawer-body" data-lenis-prevent style="flex:1;overflow-y:auto;padding:24px"></div>
      </aside>

      <aside class="kk-drawer left" id="kk-mobmenu-drawer" data-lenis-prevent role="dialog" aria-modal="true" aria-label="Mobile menu">
        <div style="display:flex;align-items:center;justify-content:space-between;padding:18px 24px;border-bottom:1px solid var(--kk-linen)">
          <h2 class="font-display" style="margin:0;font-size:26px;color:var(--kk-forest)">Explore Tapy store</h2>
          <button type="button" class="kk-icon-btn" id="kk-close-mobmenu" aria-label="Close menu">${ICONS.close}</button>
        </div>
        <nav style="padding:20px 24px;display:flex;flex-direction:column;gap:4px">
          <a href="shop.html" class="font-display" style="font-size:24px;padding:10px 0;border-bottom:1px solid var(--kk-linen);color:var(--kk-forest)">Shop All Crafts</a>
          <a href="shop.html?q=menswear" class="font-display" style="font-size:24px;padding:10px 0;border-bottom:1px solid var(--kk-linen);color:var(--kk-forest)">Menswear</a>
          <a href="craft.html?slug=handloom-textiles" class="font-display" style="font-size:24px;padding:10px 0;border-bottom:1px solid var(--kk-linen);color:var(--kk-forest)">Crafts</a>
          <a href="region.html?slug=south-india" class="font-display" style="font-size:24px;padding:10px 0;border-bottom:1px solid var(--kk-linen);color:var(--kk-forest)">Regions</a>
          <a href="stories.html" class="font-display" style="font-size:24px;padding:10px 0;border-bottom:1px solid var(--kk-linen);color:var(--kk-forest)">Stories</a>
          <a href="kala.html" style="padding:14px 0 6px;font-weight:600;color:var(--kk-loom)">Ask Kala Assistant</a>
          <a href="account.html" style="padding:8px 0;font-weight:500">Customer Account</a>
          <a href="sell.html" style="padding:8px 0;font-weight:500;color:var(--kk-terracotta-deep)">Sell as an Artisan</a>
        </nav>
      </aside>

      <button type="button" class="kk-kala-fab kk-magnetic" id="kk-kala-fab" aria-label="Ask Kala shopping assistant">
        <span style="color:#9AD0C8">${ICONS.sparkle}</span>
        <span>Kala</span>
      </button>

      <section class="kk-kala-panel" id="kk-kala-panel" role="dialog" aria-modal="true" aria-label="Kala shopping assistant">
        <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 18px;background:var(--kk-forest);color:var(--kk-ivory)">
          <div style="display:flex;align-items:center;gap:8px">
            <span style="color:#9AD0C8">${ICONS.sparkle}</span>
            <div>
              <strong class="font-display" style="font-size:22px;display:block;line-height:1">Ask Kala</strong>
              <span style="font-size:11px;color:#9AD0C8">Catalogue-grounded guide</span>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px">
            <button type="button" id="kk-kala-reset" style="background:none;border:1px solid rgba(216,199,162,0.35);color:var(--kk-gold-light);border-radius:999px;padding:3px 10px;font-size:11px;cursor:pointer">Reset</button>
            <a href="kala.html" style="font-size:12px;color:var(--kk-gold-light);text-decoration:underline">Full view</a>
            <button type="button" class="kk-icon-btn" id="kk-close-kala" style="color:var(--kk-ivory)" aria-label="Close Kala">${ICONS.close}</button>
          </div>
        </div>
        <div id="kk-kala-messages" data-lenis-prevent aria-live="polite" style="flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:12px"></div>
        <form id="kk-kala-form" style="display:flex;gap:8px;padding:12px;border-top:1px solid var(--kk-linen);background:var(--kk-surface)">
          <input type="text" id="kk-kala-input" class="kk-input" placeholder="Ask about crafts or budgets..." style="min-height:42px">
          <button type="submit" class="kk-btn kk-btn-primary" style="padding:0 18px">Ask</button>
        </form>
      </section>

      ${hideTabBar ? "" : `
        <nav class="kk-mobile-tabbar" aria-label="Mobile quick navigation">
          <a href="index.html" class="kk-tab-item ${isHome ? "active" : ""}">${ICONS.home}<span>Home</span></a>
          <a href="shop.html" class="kk-tab-item ${page === "shop.html" ? "active" : ""}">${ICONS.compass}<span>Explore</span></a>
          <button type="button" class="kk-tab-kala" id="kk-open-kala-m" aria-label="Ask Kala">${ICONS.sparkle}<span>Kala</span></button>
          <a href="wishlist.html" class="kk-tab-item ${page === "wishlist.html" ? "active" : ""}">${ICONS.heart}<span>Saved</span></a>
          <a href="bag.html" class="kk-tab-item ${page === "bag.html" ? "active" : ""}">${ICONS.bag}<span>Bag</span></a>
        </nav>
      `}

      <footer class="kk-footer kk-bg-forest kk-jali-forest">
        <div class="kk-container">
          <div class="kk-footer-grid">
            <div>
              <div class="kk-wordmark kk-wordmark-dark">
                <span class="kk-wordmark-main">Tapy</span>
                <span class="kk-wordmark-sub">store</span>
              </div>
              <p style="margin:14px 0 0;max-width:340px;font-size:15px;color:rgba(216,199,162,0.92)">
                Crafted by Hands. Connected by Stories. Connecting Indian artisans and handicraft makers with appreciative homes.
              </p>
              <p style="margin:14px 0 0;font-size:13px;color:rgba(216,199,162,0.8)">
                ${state.siteContent.footerLine || "Tapy store is a student project."}
              </p>
              <div style="margin-top:16px">
                <a href="index.html?replay=1" style="font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.12em;color:var(--kk-gold-light);text-decoration:underline">↻ Replay Intro Experience</a>
              </div>
            </div>
            <div>
              <h3 style="margin:0 0 14px;font-size:12px;text-transform:uppercase;letter-spacing:0.14em;color:var(--kk-gold-light)">Marketplace</h3>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:14px">
                <a href="shop.html">Explore All Crafts</a>
                <a href="shop.html?q=menswear">Menswear</a>
                <a href="kala.html">Ask Kala Assistant</a>
                <a href="stories.html">Craft Stories</a>
              </div>
            </div>
            <div>
              <h3 style="margin:0 0 14px;font-size:12px;text-transform:uppercase;letter-spacing:0.14em;color:var(--kk-gold-light)">For Makers</h3>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:14px">
                <a href="sell.html">Sell on Tapy store</a>
                <a href="sell-register.html">Artisan Registration</a>
                <a href="artisan.html">Artisan Studio Portal</a>
                <a href="about.html">Community Mission</a>
              </div>
            </div>
            <div>
              <h3 style="margin:0 0 14px;font-size:12px;text-transform:uppercase;letter-spacing:0.14em;color:var(--kk-gold-light)">Customer Care</h3>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:14px">
                <a href="bag.html">Your Bag</a>
                <a href="wishlist.html">Saved Pieces</a>
                <a href="account.html">Order Tracking</a>
                <a href="about.html#contact">Contact Us</a>
              </div>
            </div>
            <div>
              <h3 style="margin:0 0 14px;font-size:12px;text-transform:uppercase;letter-spacing:0.14em;color:var(--kk-gold-light)">Policies</h3>
              <div style="display:flex;flex-direction:column;gap:8px;font-size:14px">
                <a href="about.html#privacy">Privacy Policy</a>
                <a href="about.html#terms">Terms of Use</a>
                <a href="about.html#shipping">Shipping Guide</a>
                <a href="about.html#returns">Returns &amp; Care</a>
                <a href="credits.html">Image Credits</a>
              </div>
            </div>
          </div>
          <div class="kk-footer-watermark" aria-hidden="true">TAPY STORE</div>
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;border-top:1px solid rgba(216,199,162,0.18);padding-top:20px;font-size:13px;color:rgba(216,199,162,0.82)">
            <span>VTU Community Project · Local Artisan and Handicraft Marketplace</span>
            <span>Demo listings &amp; illustrative craft assets clearly labelled throughout.</span>
          </div>
        </div>
      </footer>
    `;
    body.appendChild(extra);

    // Smart Sticky Header scroll behavior
    let lastScrollY = window.scrollY;
    const onScrollHeader = () => {
      const y = window.scrollY;
      if (isHome) {
        header.classList.toggle("transparent-top", y <= 24);
      }
      header.classList.toggle("is-scrolled", y > 24);
      if (y > 220 && y > lastScrollY + 12) {
        header.classList.add("is-hidden");
      } else if (y < lastScrollY - 8 || y <= 140) {
        header.classList.remove("is-hidden");
      }
      lastScrollY = y;
    };
    window.addEventListener("scroll", onScrollHeader, { passive: true });

    // Announcement rotation
    let annIdx = 0;
    const msgs = [state.siteContent.announcement, ...window.TapyData.DEFAULT_ANNOUNCEMENTS.slice(1)];
    setInterval(() => {
      annIdx = (annIdx + 1) % msgs.length;
      announcement.textContent = msgs[annIdx];
    }, 6000);

    // Mega menu
    const megaToggle = document.getElementById("kk-mega-toggle");
    const megaMenu = document.getElementById("kk-megamenu");
    megaToggle.addEventListener("click", () => {
      const open = megaMenu.classList.toggle("open");
      megaToggle.setAttribute("aria-expanded", String(open));
    });
    header.addEventListener("mouseleave", () => {
      megaMenu.classList.remove("open");
      megaToggle.setAttribute("aria-expanded", "false");
    });

    const backdrop = document.getElementById("kk-backdrop");
    const searchOverlay = document.getElementById("kk-search-overlay");
    const cartDrawer = document.getElementById("kk-cart-drawer");
    const mobDrawer = document.getElementById("kk-mobmenu-drawer");
    const kalaPanel = document.getElementById("kk-kala-panel");

    function closeAll() {
      backdrop.classList.remove("open");
      searchOverlay.classList.remove("open");
      cartDrawer.classList.remove("open");
      mobDrawer.classList.remove("open");
      megaMenu.classList.remove("open");
      megaToggle.setAttribute("aria-expanded", "false");
      closeGlobalModals();
    }

    backdrop.addEventListener("click", closeAll);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeAll();
        if (kalaPanel.classList.contains("open")) {
          kalaPanel.classList.remove("open");
          releaseTrap();
        }
      }
    });

    const openSearch = () => {
      closeAll();
      backdrop.classList.add("open");
      searchOverlay.classList.add("open");
      if (window.TapyMotion && window.TapyMotion.stopLenis) window.TapyMotion.stopLenis();
      engageTrap(searchOverlay);
    };
    document.getElementById("kk-open-search-d").addEventListener("click", openSearch);
    document.getElementById("kk-open-search-m").addEventListener("click", openSearch);
    document.getElementById("kk-close-search").addEventListener("click", closeAll);

    document.getElementById("kk-overlay-search-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const q = document.getElementById("kk-overlay-search-input").value.trim();
      if (q) window.location.href = "shop.html?q=" + encodeURIComponent(q);
    });

    document.getElementById("kk-open-bag-d").addEventListener("click", () => {
      closeAll();
      renderCartDrawerBody();
      backdrop.classList.add("open");
      cartDrawer.classList.add("open");
      if (window.TapyMotion && window.TapyMotion.stopLenis) window.TapyMotion.stopLenis();
      engageTrap(cartDrawer);
    });
    document.getElementById("kk-close-bag").addEventListener("click", closeAll);

    document.getElementById("kk-open-mobmenu").addEventListener("click", () => {
      closeAll();
      backdrop.classList.add("open");
      mobDrawer.classList.add("open");
      if (window.TapyMotion && window.TapyMotion.stopLenis) window.TapyMotion.stopLenis();
      engageTrap(mobDrawer);
    });
    document.getElementById("kk-close-mobmenu").addEventListener("click", closeAll);

    // Kala Panel
    const msgsEl = document.getElementById("kk-kala-messages");
    function renderKalaWelcome() {
      msgsEl.innerHTML = `
        <div style="padding:8px 12px;border-radius:10px;border:1px solid rgba(47,124,116,0.3);background:var(--kk-loom-tint);font-size:12px;color:var(--kk-forest)">
          Deterministic catalogue guide (no external LLM). Prices &amp; stock match our demo catalogue. <span class="kk-tag kk-tag-ai">Sample</span>
        </div>
        <div class="kk-card" style="padding:12px 14px;font-size:14px">
          Namaste. Ask me to find a craft piece, compare two items, or plan a gift within your budget.
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px">
          ${["Show me traditional clothing", "Find handmade jewellery under ₹2,000", "Show me hand-painted dinner plates", "Suggest gifts for my mother"].map((c) => `
            <button type="button" class="kk-chip kk-chip-ai" data-kala-prompt="${c}" style="font-size:12px">${c}</button>
          `).join("")}
        </div>
      `;
      msgsEl.querySelectorAll("[data-kala-prompt]").forEach((btn) => {
        btn.addEventListener("click", () => sendKala(btn.getAttribute("data-kala-prompt")));
      });
    }
    renderKalaWelcome();
    document.getElementById("kk-kala-reset").addEventListener("click", renderKalaWelcome);

    const openKala = (prefill) => {
      kalaPanel.classList.add("open");
      engageTrap(kalaPanel);
      if (prefill) sendKala(prefill);
    };
    window.TapyOpenKala = openKala;
    document.getElementById("kk-kala-fab").addEventListener("click", () => openKala());
    const mobKalaBtn = document.getElementById("kk-open-kala-m");
    if (mobKalaBtn) mobKalaBtn.addEventListener("click", () => openKala());
    document.getElementById("kk-close-kala").addEventListener("click", () => {
      kalaPanel.classList.remove("open");
      releaseTrap();
    });

    function sendKala(text) {
      const userBubble = document.createElement("div");
      userBubble.style.cssText = "align-self:flex-end;max-width:85%;padding:10px 14px;border-radius:12px;background:var(--kk-forest);color:var(--kk-ivory);font-size:14px";
      userBubble.textContent = text;
      msgsEl.appendChild(userBubble);

      const typing = document.createElement("div");
      typing.style.cssText = "font-size:12px;color:var(--kk-loom);padding:4px 8px";
      typing.textContent = "Kala is checking the catalogue…";
      msgsEl.appendChild(typing);
      msgsEl.scrollTop = msgsEl.scrollHeight;

      setTimeout(() => {
        typing.remove();
        const reply = window.TapyAI.answerShopper(text);
        const botBubble = document.createElement("div");
        botBubble.className = "kk-card";
        botBubble.style.cssText = "padding:12px 14px;font-size:14px";
        const cardsHtml = (reply.productIds || [])
          .map((id) => window.TapyData.PRODUCTS.find((p) => p.id === id))
          .filter(Boolean)
          .map((p) => `
            <a href="product.html?slug=${encodeURIComponent(p.slug)}" style="display:flex;gap:10px;align-items:center;padding:8px;border:1px solid var(--kk-linen);border-radius:10px;background:var(--kk-ivory);margin-top:8px">
              <img src="${p.images[0]}" alt="${p.name}" style="width:48px;height:56px;object-fit:cover">
              <div style="min-width:0;flex:1">
                <div style="font-size:11px;text-transform:uppercase;color:var(--kk-mist)">${p.artisanName}</div>
                <div class="font-display" style="font-size:17px;color:var(--kk-forest)">${p.name}</div>
                <div class="text-price" style="font-size:13px">${formatPaise(p.pricePaise)}</div>
              </div>
            </a>
          `)
          .join("");
        botBubble.innerHTML = `<p style="margin:0 0 6px">${reply.text}</p><p style="margin:0;font-size:11px;color:var(--kk-loom)">Basis: ${reply.basis}</p>${cardsHtml}`;
        msgsEl.appendChild(botBubble);
        msgsEl.scrollTop = msgsEl.scrollHeight;
      }, 180);
    }

    document.getElementById("kk-kala-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = document.getElementById("kk-kala-input");
      const val = inp.value.trim();
      if (!val) return;
      inp.value = "";
      sendKala(val);
    });

    updateHeaderBadges();
    renderCompareBar();
    requestAnimationFrame(() => {
      if (window.TapyMotion && typeof window.TapyMotion.init === "function") {
        window.TapyMotion.init();
      }
    });
  }

  window.TapyApp = {
    getState: () => state,
    saveState,
    formatPaise,
    getParam,
    showToast,
    addToCart,
    removeFromCart,
    toggleWishlist,
    isWishlisted,
    renderProductCardHTML,
    wireProductCardEvents,
    openQuickView,
    recordRecentlyViewed,
    getRecentlyViewed,
    toggleCompare,
    getCompareIds,
    confirmDialog,
    pic,
    ICONS
  };

  document.addEventListener("DOMContentLoaded", injectPublicShell);
})();

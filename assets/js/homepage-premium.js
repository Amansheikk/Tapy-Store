document.addEventListener("DOMContentLoaded", function () {
  if (window.__tapyHomeBooted) return;
  window.__tapyHomeBooted = true;

  const { PRODUCTS, ARTISANS, REGIONS } = window.TapyData;
  const { formatPaise, addToCart, toggleWishlist, isWishlisted, renderProductCardHTML, wireProductCardEvents, pic } = window.TapyApp;
  const { parseSearchIntent, matchProductsWithIntent } = window.TapyAI;

  const HERO_HOTSPOTS = [
    { x: 61, y: 36, label: "Apparel", slug: "bagru-indigo-block-printed-kurta" },
    { x: 84, y: 29, label: "Tableware", slug: "jaipur-blue-floral-dinner-plates" },
    { x: 91, y: 48, label: "Woodcraft", slug: "mysuru-rosewood-inlay-serving-tray" },
    { x: 74, y: 63, label: "Brassware", slug: "dhokra-tea-light-diya-pair" },
    { x: 62, y: 81, label: "Jewellery", slug: "royal-antique-gold-pearl-jhumkas" },
    { x: 88, y: 78, label: "Cane & Basket", slug: "cane-woven-bread-storage-basket" }
  ];

  const $ = (selector) => document.querySelector(selector);
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = matchMedia("(max-width:800px)");
  const fine = matchMedia("(hover:hover) and (pointer:fine)");
  const cover = $(".cover");
  const pinsWrap = $("#pins");
  const piece = $("#piece");
  const scene = $(".scene-shop");
  const headerEl = () => document.getElementById("kk-site-header");

  function getHeaderHeight() {
    const h = headerEl();
    if (!h) return 75;
    const rect = h.getBoundingClientRect();
    return rect.height > 0 ? Math.round(rect.height) : 75;
  }

  function getChromeHeight() {
    const ann = document.getElementById("kk-announcement");
    const annH = ann ? Math.round(ann.getBoundingClientRect().height) : 0;
    return getHeaderHeight() + annH;
  }

  function syncHeaderCssVar() {
    const h = getHeaderHeight();
    const chrome = getChromeHeight();
    root.style.setProperty("--header-h", h + "px");
    root.style.setProperty("--chrome-h", chrome + "px");
    return h;
  }
  syncHeaderCssVar();

  // Intro film dismissal
  function finish() {
    root.classList.remove("opening");
  }
  const skipBtn = $("#skip-film");
  if (skipBtn) skipBtn.onclick = finish;
  const overture = $(".overture");
  if (overture) {
    overture.addEventListener("animationend", (e) => {
      if (e.animationName === "unveil") finish();
    });
  }
  window.addEventListener("pagehide", finish);
  window.addEventListener("scroll", () => { if (window.scrollY > 10) finish(); }, { passive: true, once: true });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" || e.key === "Tab") finish();
    if (e.key === "Escape") closePiece();
  });

  // Hero search placeholder rotation
  const search = $("#hero-search-input");
  const suggestions = [
    "Find an indigo kurta…",
    "Shop men’s shirts…",
    "Search for hand-painted plates…",
    "Find gifts under ₹2,000…",
    "Explore crafts from Karnataka…"
  ];
  let suggestion = 0;
  let timer = null;
  function rotate() {
    if (search && !search.value && document.activeElement !== search && !reduce.matches && !document.hidden) {
      search.placeholder = suggestions[++suggestion % suggestions.length];
    }
  }
  if (cover && "IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      clearInterval(timer);
      cover.classList.toggle("resting", !entry.isIntersecting);
      if (!entry.isIntersecting) closePiece();
      if (entry.isIntersecting) timer = setInterval(rotate, 5500);
    }).observe(cover);
  }

  // Hero interactive hotspots & viewport-clamped popup
  const pins = HERO_HOTSPOTS.map((hs, i) => {
    const product = PRODUCTS.find((p) => p.slug === hs.slug);
    const button = document.createElement("button");
    button.className = "pin";
    button.type = "button";
    button.style.cssText = `left:${hs.x}%;top:${hs.y}%;--i:${i}`;
    button.setAttribute("aria-controls", "piece");
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-label", product ? product.name : hs.label);
    button.onclick = (e) => {
      if (pinsWrap && pinsWrap.classList.contains("pins-disabled")) return;
      showPiece(i);
      if (e.detail === 0 && piece.querySelector(".detail a")) {
        piece.querySelector(".detail a").focus({ preventScroll: true });
      }
    };
    button.onpointerenter = (e) => {
      if (pinsWrap && pinsWrap.classList.contains("pins-disabled")) return;
      if (e.pointerType === "mouse" && fine.matches && !mobile.matches) showPiece(i);
    };
    if (pinsWrap) pinsWrap.append(button);
    return button;
  });

  let selected = -1;
  if (scene) {
    scene.hidden = false;
    scene.onclick = () => {
      if (pinsWrap && pinsWrap.classList.contains("pins-disabled")) return;
      showPiece(selected < 0 ? 0 : (selected + 1) % pins.length);
    };
  }

  function closePiece() {
    if (selected < 0) return;
    if (pins[selected]) pins[selected].setAttribute("aria-expanded", "false");
    if (piece && piece.contains(document.activeElement) && pins[selected]) {
      pins[selected].focus({ preventScroll: true });
    }
    selected = -1;
    if (piece) piece.hidden = true;
  }

  function positionPiece() {
    if (selected < 0 || mobile.matches || !cover || !piece || !pins[selected]) return;
    const point = pins[selected].getBoundingClientRect();
    const frame = cover.getBoundingClientRect();
    const headerH = getHeaderHeight();
    const y = point.top + point.height / 2 - frame.top;
    const minTop = Math.max(14, headerH - frame.top + 10);
    const visibleBottom = Math.min(frame.height, window.innerHeight - frame.top);
    const maxTop = Math.max(minTop, visibleBottom - piece.offsetHeight - 14);
    const top = Math.max(minTop, Math.min(y - piece.offsetHeight / 2, maxTop));

    const idealRightEdge = Math.min(point.left - frame.left - 26, frame.width * 0.58);
    const left = Math.max(14, Math.min(idealRightEdge - piece.offsetWidth, frame.width - piece.offsetWidth - 14));
    piece.style.left = left + "px";
    piece.style.setProperty("--reach", Math.max(14, point.left - frame.left - (left + piece.offsetWidth) + 6) + "px");
    piece.style.top = top + "px";
    piece.style.setProperty("--tip", Math.max(16, Math.min(y - top, piece.offsetHeight - 16)) + "px");
  }

  function showPiece(i) {
    if (selected === i) return;
    closePiece();
    const hs = HERO_HOTSPOTS[i];
    const prod = PRODUCTS.find((p) => p.slug === hs.slug);
    if (!prod || !piece) return;
    selected = i;
    pins[i].setAttribute("aria-expanded", "true");
    const link = "product.html?slug=" + encodeURIComponent(prod.slug);
    piece.innerHTML = `<button type="button" aria-label="Close product" class="dismiss">×</button>
      <div class="detail"><img src="${prod.images[0]}" alt="">
      <div><small>${hs.label}</small><a href="${link}">${prod.name}</a>
      <p>${prod.artisanName} · ${prod.artisanTown}</p><strong>${formatPaise(prod.pricePaise)}</strong></div></div>
      <div class="buy"><button type="button">Add to bag</button><a href="${link}">View product ↗</a></div>`;
    piece.querySelector(".dismiss").onclick = closePiece;
    piece.querySelector(".buy button").onclick = () => addToCart(prod.id, null, 1);
    piece.hidden = false;
    positionPiece();
    if (mobile.matches && piece.getBoundingClientRect().top < 78) {
      window.scrollBy({ top: piece.getBoundingClientRect().top - 85, behavior: reduce.matches ? "instant" : "smooth" });
    }
  }

  // Always dismiss popup when user scrolls away from hero (works in cinema AND fallback modes)
  window.addEventListener("scroll", () => {
    if (selected >= 0 && window.scrollY > 40) closePiece();
  }, { passive: true });

  if (cover && "ResizeObserver" in window) {
    new ResizeObserver(() => {
      if (selected >= 0) positionPiece();
    }).observe(cover);
  }
  document.addEventListener("pointerdown", (e) => {
    if (!e.target.closest("#piece,.pin,.scene-shop")) closePiece();
  });
  document.addEventListener("focusin", (e) => {
    if (!e.target.closest("#piece,.pin,.scene-shop")) closePiece();
  });

  // Button magnetic subtle micro-feedback
  for (const a of document.querySelectorAll(".actions a")) {
    a.onpointermove = (e) => {
      if (!fine.matches || reduce.matches) return;
      const r = a.getBoundingClientRect();
      a.firstChild.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.04}px ${(e.clientY - r.top - r.height / 2) * 0.1}px`;
    };
    a.onpointerleave = () => { if (a.firstChild) a.firstChild.style.translate = ""; };
  }

  // Five-category showcase setup
  const journey = $("#craft-journey");
  const carousel = $(".plates");
  const slides = carousel ? [...carousel.children] : [];
  const menu = $(".chapters");
  const tabs = menu ? [...menu.children] : [];
  const tones = slides.map((s) => s.style.getPropertyValue("--tone").trim() || "#1b3046");
  const REST_CENTERS = [0.28, 1.38, 2.38, 3.38, 4.55]; // Out of 5.0 master timeline units
  const TOTAL_TL = 5.0;

  if (menu) menu.hidden = false;
  let chapter = -1;
  let journeyTrigger = null;

  function setChapterUI(i) {
    if (chapter === i) return;
    chapter = i;
    slides.forEach((slide, j) => {
      slide.classList.toggle("current", i === j);
      slide.inert = !!journeyTrigger && i !== j;
      if (tabs[j]) tabs[j].setAttribute("aria-pressed", String(i === j));
    });
    if (!journeyTrigger && journey && tones[i]) {
      journey.style.backgroundColor = tones[i];
    }
  }

  let lenis = null;
  let lenisTickFn = null;

  function scrollToPosition(targetY) {
    const behavior = reduce.matches ? "instant" : "smooth";
    if (lenis && !reduce.matches) {
      lenis.scrollTo(targetY, { duration: 0.85, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    } else {
      window.scrollTo({ top: targetY, behavior });
    }
  }

  tabs.forEach((tab, i) => {
    tab.onclick = () => {
      if (journeyTrigger) {
        const progress = REST_CENTERS[i] / TOTAL_TL;
        const targetY = journeyTrigger.start + progress * (journeyTrigger.end - journeyTrigger.start);
        scrollToPosition(targetY);
      } else if (carousel) {
        carousel.scrollTo({ left: i * carousel.clientWidth, behavior: reduce.matches ? "instant" : "smooth" });
      }
    };
  });

  if (carousel) {
    carousel.addEventListener("scroll", () => {
      if (!journeyTrigger && carousel.clientWidth > 0) {
        const idx = Math.min(slides.length - 1, Math.max(0, Math.round(carousel.scrollLeft / carousel.clientWidth)));
        setChapterUI(idx);
      }
    }, { passive: true });
  }
  setChapterUI(0);

  // Footer watermark markup
  const mark = $(".kk-footer-watermark");
  if (mark) {
    mark.innerHTML = "<span>Tapy <i>Store</i></span>";
    mark.insertAdjacentHTML("beforebegin", '<a class="up" href="#top">Back to top ↑</a>');
  }

  // Smooth panel swap animation helper
  function triggerPanelSwap(el) {
    if (!el || reduce.matches) return;
    el.classList.remove("kk-panel-swap");
    void el.offsetWidth;
    el.classList.add("kk-panel-swap");
  }

  // 5. Shop the Look (7 Hotspots in Sunlit Interior Vignette)
  const LOOK_HOTSPOTS = [
    { x: 20, y: 74, category: "Handloom Stole", slug: "ilkal-kasuti-cotton-stole" },
    { x: 28, y: 55, category: "Embroidered Tote", slug: "lambani-embroidered-cane-tote" },
    { x: 39, y: 71, category: "Hand-Painted Plates", slug: "jaipur-blue-floral-dinner-plates" },
    { x: 44, y: 75, category: "Rosewood Tray", slug: "mysuru-rosewood-inlay-serving-tray" },
    { x: 73, y: 22, category: "Bamboo Pendant", slug: "assam-split-bamboo-pendant-lamp" },
    { x: 74, y: 54, category: "Dhokra Brass Lamp", slug: "bastar-dhokra-reading-lamp" },
    { x: 90, y: 75, category: "Terracotta Planter", slug: "fluted-terracotta-floor-planter" }
  ];
  const lookHotspotsMount = document.getElementById("look-hotspots-mount");
  const lookSpotlightCard = document.getElementById("look-spotlight-card");

  function selectLookHotspot(idx, animate) {
    const hs = LOOK_HOTSPOTS[idx] || LOOK_HOTSPOTS[0];
    const prod = PRODUCTS.find((p) => p.slug === hs.slug) || PRODUCTS[0];
    const saved = isWishlisted(prod.id);
    lookHotspotsMount.querySelectorAll(".kk-hotspot-pin").forEach((pin, i) => {
      pin.classList.toggle("active", i === idx);
      pin.setAttribute("aria-pressed", String(i === idx));
    });
    lookSpotlightCard.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <span class="text-eyebrow" style="color:var(--kk-loom)">Piece 0${idx + 1} / 0${LOOK_HOTSPOTS.length} · ${hs.category}</span>
        <span class="kk-tag">${prod.craft}</span>
      </div>
      <div style="position:relative;aspect-ratio:4/5;max-height:260px;width:100%;overflow:hidden;border-radius:12px;border:1px solid var(--kk-linen);background:var(--kk-cream);margin-bottom:14px">
        ${pic(prod.images[0], { alt: prod.name, sizes: "(min-width:1024px) 26vw, 90vw", style: "width:100%;height:100%;object-fit:cover" })}
      </div>
      <p style="margin:0;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.1em;color:var(--kk-mist)">${prod.artisanName} · ${prod.artisanTown}</p>
      <a href="product.html?slug=${encodeURIComponent(prod.slug)}" class="font-display" style="display:block;margin:4px 0 8px;font-size:28px;line-height:1.1;color:var(--kk-forest)">${prod.name}</a>
      <p style="margin:0 0 12px;font-size:14px;color:var(--kk-charcoal)">${prod.description}</p>
      <p class="text-price" style="margin:0 0 14px;font-size:22px;color:var(--kk-forest)">${formatPaise(prod.pricePaise)}</p>
      <div style="display:flex;flex-wrap:wrap;gap:8px">
        <button type="button" id="look-add-btn" class="kk-btn kk-btn-primary" style="flex:1">Add to bag</button>
        <button type="button" id="look-wish-btn" class="kk-btn kk-btn-secondary">${saved ? "Saved" : "Save"}</button>
        <a href="product.html?slug=${encodeURIComponent(prod.slug)}" class="kk-btn kk-btn-ghost">Details →</a>
      </div>
    `;
    if (animate) triggerPanelSwap(lookSpotlightCard);
    lookSpotlightCard.querySelector("#look-add-btn").addEventListener("click", () => addToCart(prod.id, null, 1));
    lookSpotlightCard.querySelector("#look-wish-btn").addEventListener("click", (e) => {
      const now = toggleWishlist(prod.id);
      e.currentTarget.textContent = now ? "Saved" : "Save";
    });
  }

  lookHotspotsMount.innerHTML = LOOK_HOTSPOTS.map((hs, i) => `
    <button type="button" class="kk-hotspot-pin ${i === 0 ? "active" : ""}" data-lhs="${i}" style="left:${hs.x}%;top:${hs.y}%" aria-label="View ${hs.category}" aria-pressed="${i === 0}">${i + 1}</button>
  `).join("");
  lookHotspotsMount.querySelectorAll("[data-lhs]").forEach((btn) => {
    btn.addEventListener("click", () => selectLookHotspot(Number(btn.getAttribute("data-lhs")), true));
  });
  selectLookHotspot(0, false);

  // 7. Featured Handcrafted Collections (Multi-Category Asymmetrical 1+4)
  const heroProd = PRODUCTS.find((p) => p.slug === "bagru-teal-mens-kurta") || PRODUCTS[24] || PRODUCTS[3];
  const sideSlugs = [
    "jaipur-blue-floral-dinner-plates",
    "royal-antique-gold-pearl-jhumkas",
    "lambani-embroidered-cane-tote",
    "bastar-dhokra-reading-lamp"
  ];
  const sideProds = sideSlugs.map((s) => PRODUCTS.find((p) => p.slug === s)).filter(Boolean);
  const showcaseMount = document.getElementById("asym-showcase-mount");
  showcaseMount.innerHTML = `
    <div class="kk-showcase-asym">
      <article class="kk-showcase-feature" style="align-self:stretch">
        <div style="position:relative;aspect-ratio:4/5;background:var(--kk-cream);overflow:hidden">
          <a href="product.html?slug=${encodeURIComponent(heroProd.slug)}">
            ${pic(heroProd.images[0], { alt: heroProd.name, sizes: "(min-width:1024px) 32vw, 90vw", style: "width:100%;height:100%;object-fit:cover" })}
          </a>
          <span class="kk-tag" style="position:absolute;top:14px;left:14px">Featured Edition · Illustrative</span>
        </div>
        <div style="padding:28px;display:flex;flex-direction:column;justify-content:space-between;gap:14px">
          <div>
            <a class="text-eyebrow" href="shop.html?q=menswear">Shop menswear ↗</a>
            <p class="text-eyebrow" style="color:var(--kk-loom)">${heroProd.artisanName} · ${heroProd.artisanTown}</p>
            <a href="product.html?slug=${encodeURIComponent(heroProd.slug)}" class="font-display" style="display:block;margin:8px 0 10px;font-size:34px;line-height:1.08;color:var(--kk-forest)">${heroProd.name}</a>
            <p style="margin:0;font-size:15px;color:var(--kk-charcoal)">${heroProd.description}</p>
            <div style="margin-top:14px;display:flex;flex-wrap:wrap;gap:6px">
              ${heroProd.materials.map((m) => `<span class="kk-chip">${m}</span>`).join("")}
            </div>
          </div>
          <div>
            <p class="text-price" style="margin:0 0 12px;font-size:24px;color:var(--kk-forest)">${formatPaise(heroProd.pricePaise)}</p>
            <div style="display:flex;flex-wrap:wrap;gap:10px">
              <button type="button" data-qv="${heroProd.id}" class="kk-btn kk-btn-primary kk-magnetic" style="flex:1">Choose size</button>
              <button type="button" data-wish="${heroProd.id}" class="kk-btn kk-btn-secondary" aria-label="Save ${heroProd.name}">Save</button>
            </div>
          </div>
        </div>
      </article>

      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px">
        ${sideProds.map((p) => renderProductCardHTML(p, { showCompare: true })).join("")}
      </div>
    </div>
  `;
  wireProductCardEvents(showcaseMount);

  // 8. Interactive Artisan Storytelling
  const spotlightEl = document.getElementById("creator-spotlight");
  const pillsEl = document.getElementById("creator-pills");
  const defaultArtisanIdx = Math.max(0, ARTISANS.findIndex((a) => a.id === "art-9"));

  function renderCreator(idx, animate) {
    const a = ARTISANS[idx] || ARTISANS[0];
    const studioImg = (PRODUCTS.find((p) => p.artisanId === a.id) || PRODUCTS[0]).images[0];
    spotlightEl.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:24px;align-items:center">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
          <div class="kk-arch kk-arch-3-4" style="position:relative;border:1px solid var(--kk-linen)">
            <img loading="lazy" src="${a.portrait}" alt="${a.portraitAlt}" style="width:100%;height:100%;object-fit:cover">
            <span class="kk-tag" style="position:absolute;bottom:10px;left:50%;transform:translateX(-50%);white-space:nowrap;font-size:9px">Demo profile</span>
          </div>
          <div class="kk-arch kk-arch-3-4" style="position:relative;border:1px solid var(--kk-linen);margin-top:20px">
            ${pic(studioImg, { alt: a.craft + " studio piece", sizes: "200px", style: "width:100%;height:100%;object-fit:cover" })}
            <span class="kk-tag" style="position:absolute;bottom:10px;left:50%;transform:translateX(-50%);white-space:nowrap;font-size:9px">Illustrative</span>
          </div>
        </div>
        <div>
          <span class="text-eyebrow">${a.craft} · ${a.town}, ${a.state}</span>
          <h3 class="font-display" style="margin:6px 0 10px;font-size:34px;line-height:1.08;color:var(--kk-forest)">${a.name}</h3>
          <p class="font-display" style="margin:0 0 14px;font-style:italic;font-size:21px;color:var(--kk-terracotta-deep)">“${a.quote}”</p>
          <p style="margin:0 0 18px;font-size:15px;color:var(--kk-charcoal)">${a.story[1] || a.story[0]}</p>
          <div style="display:flex;flex-wrap:wrap;gap:10px">
            <a href="artisan-profile.html?slug=${a.slug}" class="kk-btn kk-btn-primary kk-btn-sm">Read Studio Story</a>
            <a href="store.html?slug=${a.storeSlug}" class="kk-btn kk-btn-secondary kk-btn-sm">Visit Storefront</a>
          </div>
        </div>
      </div>
    `;
    if (animate) triggerPanelSwap(spotlightEl);
    pillsEl.innerHTML = ARTISANS.map((item, i) => `
      <button type="button" class="kk-creator-pill ${i === idx ? "active" : ""}" data-creator="${i}">
        <img loading="lazy" src="${item.portrait}" alt="" style="width:44px;height:54px;object-fit:cover;border-radius:8px;flex-shrink:0">
        <div style="min-width:0">
          <strong style="display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${item.name}</strong>
          <span class="kk-cp-meta" style="font-size:11px;color:var(--kk-mist)">${item.town} · ${item.craft}</span>
        </div>
      </button>
    `).join("");
    pillsEl.querySelectorAll("[data-creator]").forEach((b) => {
      b.addEventListener("click", () => renderCreator(Number(b.getAttribute("data-creator")), true));
    });
  }
  renderCreator(defaultArtisanIdx, false);

  // 9. Interactive SVG India Regional Map
  const mapMount = document.getElementById("india-map-mount");
  const pillsWrap = document.getElementById("map-region-pills");
  const regionCard = document.getElementById("map-region-card");
  const hoverLabel = document.getElementById("map-hover-state");
  let activeRegionSlug = "north-india";

  if (window.TapyIndiaMapSVG && mapMount) {
    mapMount.innerHTML = window.TapyIndiaMapSVG;
    const svgEl = mapMount.querySelector("svg");
    const markersGroup = svgEl.querySelector("#india-markers");

    REGIONS.forEach((r) => {
      const statePath = svgEl.querySelector(`.kk-map-state[data-state="${r.pinState}"]`);
      if (statePath && markersGroup) {
        try {
          const bb = statePath.getBBox();
          const cx = bb.x + bb.width * 0.5;
          const cy = bb.y + bb.height * 0.52;
          const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
          g.setAttribute("class", "kk-map-pin");
          g.setAttribute("data-pin-region", r.slug);
          g.setAttribute("tabindex", "0");
          g.setAttribute("role", "button");
          g.setAttribute("aria-label", "Select " + r.name + " region");
          g.innerHTML = `<circle class="kk-map-pin-ring" cx="${cx}" cy="${cy}" r="24"/><circle class="kk-map-pin-dot" cx="${cx}" cy="${cy}" r="12"/>`;
          g.addEventListener("click", () => selectRegion(r.slug, true));
          g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectRegion(r.slug, true); } });
          markersGroup.appendChild(g);
        } catch {}
      }
    });

    svgEl.querySelectorAll(".kk-map-state").forEach((stPath) => {
      stPath.addEventListener("mouseenter", () => {
        hoverLabel.textContent = stPath.getAttribute("data-name") + " · " + (REGIONS.find((x) => x.slug === stPath.getAttribute("data-region"))?.name || "");
        stPath.classList.add("is-state-hover");
      });
      stPath.addEventListener("mouseleave", () => stPath.classList.remove("is-state-hover"));
      stPath.addEventListener("click", () => {
        const rSlug = stPath.getAttribute("data-region");
        if (rSlug) selectRegion(rSlug, true);
      });
    });
  }

  function selectRegion(slug, animate) {
    activeRegionSlug = slug;
    const r = REGIONS.find((x) => x.slug === slug) || REGIONS[0];
    const regProducts = PRODUCTS.filter((p) => p.regionSlug === r.slug).slice(0, 2);

    pillsWrap.innerHTML = REGIONS.map((item) => `
      <button type="button" class="kk-chip ${item.slug === slug ? "active" : ""}" data-reg-pill="${item.slug}" role="tab" aria-selected="${item.slug === slug}">${item.shortLabel}</button>
    `).join("");
    pillsWrap.querySelectorAll("[data-reg-pill]").forEach((b) => {
      b.addEventListener("click", () => selectRegion(b.getAttribute("data-reg-pill"), true));
    });

    mapMount.querySelectorAll(".kk-map-state").forEach((el) => {
      el.classList.toggle("is-region-active", el.getAttribute("data-region") === slug);
    });
    mapMount.querySelectorAll(".kk-map-pin").forEach((el) => {
      el.classList.toggle("active", el.getAttribute("data-pin-region") === slug);
    });

    regionCard.innerHTML = `
      <div style="display:grid;grid-template-columns:minmax(0,1fr);gap:18px">
        <div style="display:flex;gap:16px;align-items:center">
          <div style="width:92px;aspect-ratio:4/5;flex-shrink:0;overflow:hidden;border:1px solid var(--kk-linen);background:var(--kk-cream)">
            ${pic(r.image, { alt: r.imageAlt, sizes: "120px", style: "width:100%;height:100%;object-fit:cover" })}
          </div>
          <div>
            <span class="kk-tag">${r.tagLabel || "Illustrative"}</span>
            <h3 class="font-display" style="margin:6px 0 4px;font-size:32px;color:var(--kk-forest)">${r.name}</h3>
            <p style="margin:0;font-size:12px;font-weight:600;color:var(--kk-terracotta-deep);text-transform:uppercase;letter-spacing:0.08em">${r.pinCity || ""}</p>
          </div>
        </div>
        <p style="margin:0;font-size:15px">${r.note}</p>
        <div style="display:flex;flex-wrap:wrap;gap:6px">
          ${r.featuredCrafts.map((fc) => `<span class="kk-chip">${fc}</span>`).join("")}
        </div>
        ${regProducts.length ? `
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:10px;border-top:1px solid var(--kk-linen);padding-top:14px">
            ${regProducts.map((p) => `
              <a href="product.html?slug=${encodeURIComponent(p.slug)}" style="display:flex;gap:10px;align-items:center;padding:8px;border:1px solid var(--kk-linen);border-radius:10px;background:var(--kk-ivory)">
                <img src="${p.images[0]}" alt="${p.name}" style="width:42px;height:52px;object-fit:cover;flex-shrink:0">
                <div style="min-width:0">
                  <div class="font-display" style="font-size:16px;color:var(--kk-forest);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${p.name}</div>
                  <div class="text-price" style="font-size:12px">${formatPaise(p.pricePaise)}</div>
                </div>
              </a>
            `).join("")}
          </div>
        ` : ""}
        <a href="region.html?slug=${r.slug}" class="kk-btn kk-btn-primary kk-magnetic">Explore ${r.name} Crafts →</a>
      </div>
    `;
    if (animate) triggerPanelSwap(regionCard);
  }
  selectRegion(activeRegionSlug, false);

  // 10. Ask Kala Interactive Intro Prompts
  function renderKalaSample(queryText) {
    const intent = parseSearchIntent(queryText);
    const { results } = matchProductsWithIntent(intent);
    const top = results.slice(0, 3);
    document.getElementById("kala-demo-query").textContent = "“" + queryText + "”";
    document.getElementById("kala-demo-chips").innerHTML =
      `<span style="font-size:12px;text-transform:uppercase;color:var(--kk-gold-light)">Interpreted as:</span>` +
      (intent.chips.length ? intent.chips : [{ label: "Catalogue Match" }]).map((c) => `<span class="kk-chip kk-chip-ai" style="min-height:30px;font-size:12px">${c.label}</span>`).join("");
    document.getElementById("kala-demo-results").innerHTML = top.map((p) => `
      <a href="product.html?slug=${encodeURIComponent(p.slug)}" style="display:block;border-radius:10px;border:1px solid rgba(250,246,237,0.16);background:#0D182B;padding:10px">
        <img src="${p.images[0]}" alt="${p.name}" style="width:100%;aspect-ratio:4/5;object-fit:cover;background:var(--kk-cream)">
        <div style="margin-top:8px;font-size:11px;text-transform:uppercase;color:var(--kk-gold-light)">${p.artisanName}</div>
        <div class="font-display" style="font-size:18px;color:var(--kk-ivory)">${p.name}</div>
        <div class="text-price" style="font-size:14px">${formatPaise(p.pricePaise)}</div>
      </a>
    `).join("");
  }
  renderKalaSample("Show me traditional clothing");
  document.querySelectorAll("[data-kala-sample]").forEach((btn) => {
    btn.addEventListener("click", () => renderKalaSample(btn.getAttribute("data-kala-sample")));
  });

  // Newsletter
  document.getElementById("newsletter-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("newsletter-email").value.trim();
    const consent = document.getElementById("newsletter-consent").checked;
    const msg = document.getElementById("newsletter-msg");
    if (!email.includes("@")) {
      msg.style.color = "#F5C2B8";
      msg.textContent = "Please enter a valid email address.";
      return;
    }
    if (!consent) {
      msg.style.color = "#F5C2B8";
      msg.textContent = "Please tick the consent checkbox before subscribing.";
      return;
    }
    msg.style.color = "#E7CD9D";
    msg.textContent = "✓ Thank you. Your workshop dispatch preference has been saved in this session.";
  });

  // =========================================================================
  // Single Lenis + GSAP ScrollTrigger Orchestrator
  // =========================================================================
  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);

    // 1. Single Lenis instance driven solely by GSAP ticker
    if (window.Lenis && !reduce.matches) {
      lenis = new window.Lenis({
        lerp: 0.11,
        smoothWheel: true,
        wheelMultiplier: 1,
        touchMultiplier: 1.2,
        autoRaf: false,
        anchors: { offset: -getHeaderHeight() },
        respectReducedMotion: true,
        prevent: (node) => Boolean(node && node.closest && node.closest("[data-lenis-prevent], .kk-modal.open, .kk-drawer.open, .kk-kala-panel.open"))
      });
      window.lenis = lenis;
      lenis.on("scroll", ScrollTrigger.update);
      lenisTickFn = (time) => { if (lenis) lenis.raf(time * 1000); };
      gsap.ticker.add(lenisTickFn);
      gsap.ticker.lagSmoothing(0);

      // Expose minimal shim so app.js overlays/modals/Kala pause & resume this single Lenis instance
      window.TapyMotion = {
        init: () => {},
        destroy: () => {},
        getLenis: () => lenis,
        stopLenis: () => { if (lenis) try { lenis.stop(); } catch {} },
        startLenis: () => {
          if (lenis) {
            try { lenis.start(); lenis.resize(); } catch {}
          }
          scheduleRefresh();
        }
      };
    }

    const media = gsap.matchMedia();

    // 2. Desktop & Landscape Tablet Cinema Mode (>= 900px, NO fragile aspect-ratio cap!)
    media.add("(min-width: 900px) and (prefers-reduced-motion: no-preference)", () => {
      root.classList.add("cinema");
      syncHeaderCssVar();
      if (carousel) carousel.scrollLeft = 0;

      // --- Hero Master Timeline (Stage 1 -> Stage 2 -> Stage 3 -> Stage 4) ---
      const heroTl = gsap.timeline({
        scrollTrigger: {
          trigger: "#hero",
          start: "top top",
          end: () => "+=" + Math.round(Math.max(540, window.innerHeight * 1.15)),
          pin: true,
          pinSpacing: true,
          scrub: 0.28,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const hideHotspots = self.progress > 0.04;
            if (hideHotspots) {
              closePiece();
              if (pinsWrap) {
                pinsWrap.classList.add("pins-disabled");
                pinsWrap.setAttribute("aria-hidden", "true");
              }
            } else {
              if (pinsWrap) {
                pinsWrap.classList.remove("pins-disabled");
                pinsWrap.removeAttribute("aria-hidden");
              }
              if (selected >= 0) positionPiece();
            }
          }
        }
      });

      heroTl
        .to(".cover-copy, .down, .scene-shop, #pins", { autoAlpha: 0, duration: 0.30, ease: "power1.inOut" }, 0)
        .to(".cover-copy", { y: -32, duration: 0.34, ease: "power1.inOut" }, 0)
        .fromTo(
          ".still",
          { scale: 1, transformOrigin: "72% 38%" },
          { scale: 1.32, transformOrigin: "72% 38%", duration: 0.90, ease: "power1.inOut" },
          0
        )
        .fromTo(
          ".intertitle",
          { autoAlpha: 0, yPercent: 10 },
          { autoAlpha: 1, yPercent: 0, duration: 0.36, ease: "power2.out" },
          0.26
        )
        // Hold crisp readability from 0.62 -> 0.94, subtle settle to 1.00
        .to({}, { duration: 0.38 }, 0.62);

      // --- Pinned 5-Category Master Timeline (Zero-Overlap Sequenced Transitions) ---
      if (journey && slides.length === 5) {
        // Set exact initial states cleanly via GSAP (never wall-clock CSS transitions!)
        gsap.set(journey, { backgroundColor: tones[0] });
        slides.forEach((slide, i) => {
          const img = slide.querySelector("img");
          const copy = slide.querySelector("div");
          const closedClip = i % 2 === 1 ? "inset(100% 0% 0% 0%)" : "inset(0% 100% 0% 0%)";
          if (i === 0) {
            gsap.set(slide, { autoAlpha: 1, pointerEvents: "auto" });
            if (copy) gsap.set(copy, { autoAlpha: 1, y: 0 });
            if (img) gsap.set(img, { autoAlpha: 1, scale: 1, clipPath: "inset(0% 0% 0% 0%)" });
          } else {
            gsap.set(slide, { autoAlpha: 0, pointerEvents: "none" });
            if (copy) gsap.set(copy, { autoAlpha: 0, y: 26 });
            if (img) gsap.set(img, { autoAlpha: 0, scale: 0.96, clipPath: closedClip });
          }
        });

        const catTl = gsap.timeline({
          onUpdate: function () {
            const p = this.progress();
            if (menu) menu.style.setProperty("--read", String(p));
            // Keep active tab synced tightly with the scrubbed visual playhead
            const t = p * TOTAL_TL;
            let activeIdx = 0;
            for (let k = 0; k < slides.length - 1; k++) {
              if (t >= k + 0.81) activeIdx = k + 1;
            }
            setChapterUI(activeIdx);
          },
          scrollTrigger: {
            trigger: journey,
            start: "top top",
            end: () => "+=" + Math.round(Math.max(540, window.innerHeight * 0.95) * slides.length),
            pin: true,
            pinSpacing: true,
            scrub: 0.28,
            anticipatePin: 1,
            invalidateOnRefresh: true
          }
        });
        journeyTrigger = catTl.scrollTrigger;

        // Guarantee total timeline span of exact 5.0 units with dead-zone isolation
        catTl.to({}, { duration: TOTAL_TL }, 0);

        for (let i = 0; i < slides.length - 1; i++) {
          const outSlide = slides[i];
          const outImg = outSlide.querySelector("img");
          const outCopy = outSlide.querySelector("div");
          const inSlide = slides[i + 1];
          const inImg = inSlide.querySelector("img");
          const inCopy = inSlide.querySelector("div");
          const tStart = i + 0.58; // Rest phase ends cleanly
          const closedInClip = (i + 1) % 2 === 1 ? "inset(100% 0% 0% 0%)" : "inset(0% 100% 0% 0%)";

          // 1. Outgoing text moves up & fades completely to 0 BEFORE incoming begins
          if (outCopy) {
            catTl.fromTo(outCopy, { y: 0, autoAlpha: 1 }, { y: -26, autoAlpha: 0, duration: 0.20, ease: "power2.in" }, tStart);
          }
          if (outImg) {
            catTl.fromTo(outImg, { scale: 1, autoAlpha: 1 }, { scale: 1.04, autoAlpha: 0, duration: 0.22, ease: "power2.in" }, tStart);
          }
          // 2. Smooth background colour interpolation across transition
          catTl.to(journey, { backgroundColor: tones[i + 1], duration: 0.36, ease: "power1.inOut" }, tStart + 0.08);

          // 3. Dead-zone hard handoff at tStart + 0.23 (zero overlap guaranteed!)
          catTl.set(outSlide, { autoAlpha: 0, pointerEvents: "none" }, tStart + 0.23);
          catTl.set(inSlide, { autoAlpha: 1, pointerEvents: "auto" }, tStart + 0.23);

          // 4. Incoming image unfolds & text glides up cleanly
          if (inImg) {
            catTl.fromTo(
              inImg,
              { autoAlpha: 0, scale: 0.96, clipPath: closedInClip },
              { autoAlpha: 1, scale: 1, clipPath: "inset(0% 0% 0% 0%)", duration: 0.30, ease: "power2.out" },
              tStart + 0.24
            );
          }
          if (inCopy) {
            catTl.fromTo(
              inCopy,
              { autoAlpha: 0, y: 26 },
              { autoAlpha: 1, y: 0, duration: 0.28, ease: "power2.out" },
              tStart + 0.26
            );
          }
        }

        chapter = -1;
        setChapterUI(0);
      }

      return () => {
        journeyTrigger = null;
        root.classList.remove("cinema");
        if (pinsWrap) {
          pinsWrap.classList.remove("pins-disabled");
          pinsWrap.removeAttribute("aria-hidden");
        }
        slides.forEach((s) => {
          s.inert = false;
          gsap.set(s, { clearProps: "opacity,visibility,pointerEvents" });
          const img = s.querySelector("img");
          const div = s.querySelector("div");
          if (img) gsap.set(img, { clearProps: "clipPath,transform,opacity,visibility" });
          if (div) gsap.set(div, { clearProps: "transform,opacity,visibility" });
        });
        if (carousel) carousel.scrollLeft = Math.max(0, chapter) * carousel.clientWidth;
      };
    });

    // 3. Subtle editorial reveals across remaining sections (all viewports, reduced-motion respected)
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.utils.toArray("[data-reveal]").forEach((el) => {
        gsap.fromTo(
          el,
          { y: 24, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.65, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 90%", once: true } }
        );
      });

      const editCards = gsap.utils.toArray("#asym-showcase-mount article");
      if (editCards.length) {
        gsap.fromTo(
          editCards,
          { y: 26, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.65,
            stagger: 0.08,
            ease: "power2.out",
            scrollTrigger: { trigger: "#asym-showcase-mount", start: "top 86%", once: true }
          }
        );
      }

      const lookStage = document.getElementById("look-stage");
      if (lookStage) {
        gsap.fromTo(
          lookStage,
          { y: 20, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.7, ease: "power2.out", scrollTrigger: { trigger: lookStage, start: "top 88%", once: true } }
        );
      }

      const mapBox = document.querySelector(".kk-india-map-box");
      if (mapBox) {
        gsap.fromTo(
          mapBox,
          { scale: 0.96, autoAlpha: 0 },
          { scale: 1, autoAlpha: 1, duration: 0.7, ease: "power2.out", scrollTrigger: { trigger: mapBox, start: "top 88%", once: true } }
        );
      }

      const finaleImg = document.querySelector("#homepage-finale img");
      if (finaleImg) {
        gsap.fromTo(
          finaleImg,
          { scale: 1.08, yPercent: -4 },
          {
            scale: 1,
            yPercent: 4,
            ease: "none",
            scrollTrigger: { trigger: "#homepage-finale", start: "top bottom", end: "bottom top", scrub: true }
          }
        );
      }

      if (mark && mark.firstChild) {
        gsap.fromTo(
          mark.firstChild,
          { yPercent: 60, autoAlpha: 0.3 },
          { yPercent: 0, autoAlpha: 1, ease: "none", scrollTrigger: { trigger: mark, start: "top bottom", end: "bottom bottom", scrub: true } }
        );
      }
    });

    // 4. Coalesced ScrollTrigger refresh on fonts, images, resize & fullscreen changes
    let refreshTimer = null;
    function scheduleRefresh() {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        syncHeaderCssVar();
        if (lenis) try { lenis.resize(); } catch {}
        try { ScrollTrigger.refresh(); } catch {}
      }, 120);
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(scheduleRefresh);
    }
    window.addEventListener("load", scheduleRefresh, { once: true });
    window.addEventListener("resize", scheduleRefresh, { passive: true });
    document.addEventListener("fullscreenchange", scheduleRefresh);
    window.addEventListener("pageshow", (e) => {
      if (e.persisted) scheduleRefresh();
    });

    const hdr = headerEl();
    if (hdr && "ResizeObserver" in window) {
      new ResizeObserver(scheduleRefresh).observe(hdr);
    }
    document.querySelectorAll("#hero img, #craft-journey img").forEach((img) => {
      if (!img.complete) img.addEventListener("load", scheduleRefresh, { once: true });
    });

    window.addEventListener("pagehide", (e) => {
      if (!e.persisted) {
        if (lenisTickFn) gsap.ticker.remove(lenisTickFn);
        if (lenis) { try { lenis.destroy(); } catch {} lenis = null; window.lenis = null; }
        media.revert();
      }
    });
  }
});

document.addEventListener("DOMContentLoaded", function () {
  const { CRAFTS, PRODUCTS, ARTISANS, REGIONS } = window.TapyData;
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
  const $ = selector => document.querySelector(selector);
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width:800px)');
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  const cover = $('.cover'), piece = $('#piece'), scene = $('.scene-shop');
  function finish() {
    root.classList.remove('opening');
  }
  $('#skip-film').onclick = finish;
  $('.overture').addEventListener('animationend', e => {
    if (e.animationName === 'unveil') finish();
  });
  window.addEventListener('pagehide', finish);
  window.addEventListener('scroll', () => { if (scrollY > 10) finish(); }, {passive:true,once:true});
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' || e.key === 'Tab') finish();
    if (e.key === 'Escape') closePiece();
  });
  const search = $('#hero-search-input');
  const suggestions = ['Find an indigo kurta…','Shop men’s shirts…','Search for hand-painted plates…','Find gifts under ₹2,000…','Explore crafts from Karnataka…'];
  let suggestion = 0, timer;
  function rotate() {
    if (!search.value && document.activeElement !== search && !reduce.matches && !document.hidden)
      search.placeholder = suggestions[++suggestion % suggestions.length];
  }
  new IntersectionObserver(([entry]) => {
    clearInterval(timer);
    cover.classList.toggle('resting', !entry.isIntersecting);
    if (entry.isIntersecting) timer = setInterval(rotate, 5500);
  }).observe(cover);

  // The image and its markers share one uncropped 16:9 coordinate space.
  const pins = HERO_HOTSPOTS.map((hs,i) => {
    const product = PRODUCTS.find(p => p.slug === hs.slug);
    const button = document.createElement('button');
    button.className = 'pin';
    button.style.cssText = `left:${hs.x}%;top:${hs.y}%;--i:${i}`;
    button.setAttribute('aria-controls','piece');
    button.setAttribute('aria-expanded','false');
    button.setAttribute('aria-label',product.name);
    button.onclick = e => {
      showPiece(i);
      if (e.detail === 0) piece.querySelector('.detail a').focus({preventScroll:true});
    };
    button.onpointerenter = e => {
      if (e.pointerType === 'mouse' && fine.matches && !mobile.matches) showPiece(i);
    };
    $('#pins').append(button);
    return button;
  });
  let selected = -1;
  scene.hidden = false;
  scene.onclick = () => showPiece(selected < 0 ? 0 : (selected + 1) % pins.length);
  function closePiece() {
    if (selected < 0) return;
    pins[selected].setAttribute('aria-expanded','false');
    if (piece.contains(document.activeElement)) pins[selected].focus({preventScroll:true});
    selected = -1;
    piece.hidden = true;
  }
  function positionPiece() {
    if (selected < 0 || mobile.matches) return;
    const point = pins[selected].getBoundingClientRect();
    const frame = cover.getBoundingClientRect();
    const y = point.top + point.height/2 - frame.top;
    const bottom = Math.min(frame.height, innerHeight-frame.top);
    const top = Math.max(14, Math.min(y-piece.offsetHeight/2, bottom-piece.offsetHeight-14));
    const edge = Math.min(point.left-frame.left-26, frame.width*.577);
    piece.style.left = (edge-piece.offsetWidth)+'px';
    piece.style.setProperty('--reach', (point.left-frame.left-edge+5)+'px');
    piece.style.top = top+'px';
    piece.style.setProperty('--tip', (y-top)+'px');
  }
  function showPiece(i) {
    if (selected === i) return;
    closePiece();
    selected = i;
    pins[i].setAttribute('aria-expanded','true');
    const hs = HERO_HOTSPOTS[i];
    const prod = PRODUCTS.find(p => p.slug === hs.slug);
    const link = 'product.html?slug='+prod.slug;
    piece.innerHTML = `<button aria-label="Close product" class="dismiss">×</button>
      <div class="detail"><img src="${prod.images[0]}" alt="">
      <div><small>${hs.label}</small><a href="${link}">${prod.name}</a>
      <p>${prod.artisanName} · ${prod.artisanTown}</p><strong>${formatPaise(prod.pricePaise)}</strong></div></div>
      <div class="buy"><button>Add to bag</button><a href="${link}">View product ↗</a></div>`;
    $('.dismiss').onclick = closePiece;
    $('.buy button').onclick = () => addToCart(prod.id, null, 1);
    piece.hidden = false;
    positionPiece();
    if (mobile.matches && piece.getBoundingClientRect().top < 78)
      window.scrollBy({top:piece.getBoundingClientRect().top-85,behavior:reduce.matches?'instant':'smooth'});
  }
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && mobile.matches && !piece.hidden && piece.getBoundingClientRect().bottom < 0) closePiece();
  }).observe(piece);
  new ResizeObserver(positionPiece).observe(cover);
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest('#piece,.pin,.scene-shop')) closePiece();
  });
  document.addEventListener('focusin', e => {
    if (!e.target.closest('#piece,.pin,.scene-shop')) closePiece();
  });
  for (const a of document.querySelectorAll('.actions a')) {
    a.onpointermove = e => {
      if (!fine.matches || reduce.matches) return;
      const r = a.getBoundingClientRect();
      a.firstChild.style.translate = `${(e.clientX-r.left-r.width/2)*.04}px ${(e.clientY-r.top-r.height/2)*.1}px`;
    };
    a.onpointerleave = () => a.firstChild.style.translate = '';
  }

  const journey = $('#craft-journey'), carousel = $('.plates');
  const slides = [...carousel.children], menu = $('.chapters'), tabs = [...menu.children];
  menu.hidden = false;
  let chapter = -1, trigger;
  function activate(i) {
    if (chapter === i) return;
    chapter = i;
    slides.forEach((slide,j) => {
      slide.classList.toggle('current',i===j);
      slide.inert = !!trigger && i!==j;
      tabs[j].setAttribute('aria-pressed',String(i===j));
    });
    journey.style.setProperty('--tone',slides[i].style.getPropertyValue('--tone'));
  }
  tabs.forEach((tab,i) => tab.onclick = () => {
    const behavior = reduce.matches ? 'instant' : 'smooth';
    if (trigger) {
      const progress = (i+.5)/slides.length;
      window.scrollTo({top:trigger.start+progress*(trigger.end-trigger.start),behavior});
    } else carousel.scrollTo({left:i*carousel.clientWidth,behavior});
  });
  carousel.addEventListener('scroll',() => {
    if (!trigger) activate(Math.round(carousel.scrollLeft/carousel.clientWidth));
  },{passive:true});
  activate(0);
  // A fully clipped lazy image may otherwise start loading during its wipe.
  const prepare = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    slides.forEach(slide => slide.querySelector('img').loading = 'eager');
    prepare.disconnect();
  }, {rootMargin:'520px'});
  prepare.observe(journey);
  const mark = $('.kk-footer-watermark');
  if (mark) {
    mark.innerHTML = '<span>Tapy <i>Store</i></span>';
    mark.insertAdjacentHTML('beforebegin','<a class="up" href="#top">Back to top ↑</a>');
  }
  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add('(min-width:1024px) and (min-aspect-ratio:3/2) and (max-aspect-ratio:2/1) and (min-height:570px) and (prefers-reduced-motion:no-preference)', () => {
      root.classList.add('cinema');
      carousel.scrollLeft = 0;
      const fade = gsap.timeline({scrollTrigger:{
        trigger:'#hero',start:'top 107px',end:'bottom bottom',scrub:true,
        onUpdate: self => {
          const inactive = self.progress > .33;
          if (inactive) closePiece();
          else if (selected >= 0) positionPiece();
          cover.inert = inactive;
        }
      }});
      fade.to('.cover-copy,.down,.scene-shop,#pins',{opacity:0,duration:.34,ease:'power1.inOut'},0)
        .to('.cover-copy',{y:-34,duration:.4},0)
        .to('.still',{scale:1.49,transformOrigin:'74% 28%',duration:1,ease:'power2.out'},0)
        .to('.intertitle',{opacity:1,duration:.57},.16)
        .fromTo('.intertitle',{yPercent:8},{yPercent:0,duration:.6},.19);
      function update(self) {
        const p = self.progress;
        menu.style.setProperty('--read',p);
        activate(Math.min(4, Math.floor(p*5)));
      }
      trigger = ScrollTrigger.create({trigger:journey,start:'top top',end:'bottom bottom',onUpdate:update});
      chapter = -1;
      update(trigger);
      return () => {
        trigger = null;
        root.classList.remove('cinema');
        cover.inert = false;
        slides.forEach(s => s.inert = false);
        carousel.scrollLeft = chapter*carousel.clientWidth;
      };
    });
    media.add('(prefers-reduced-motion:no-preference)', () => {
      if (mark) gsap.from(mark.firstChild,{yPercent:100,scrollTrigger:{trigger:mark,start:'top bottom',end:'bottom bottom',scrub:true}});
      gsap.utils.toArray('[data-reveal]').forEach(el => gsap.from(el,{y:28,duration:.75,scrollTrigger:{trigger:el,start:'top 96%',once:true}}));
    });
    window.addEventListener('pageshow',()=> ScrollTrigger.refresh());
    window.addEventListener('pagehide',e=>{if(!e.persisted) media.revert()});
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

  function selectLookHotspot(idx) {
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
    btn.addEventListener("click", () => selectLookHotspot(Number(btn.getAttribute("data-lhs"))));
  });
  selectLookHotspot(0);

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

  // 8. Interactive Artisan Storytelling (Start on Bagru Block-Print / Handloom instead of Pottery)
  const spotlightEl = document.getElementById("creator-spotlight");
  const pillsEl = document.getElementById("creator-pills");
  const defaultArtisanIdx = Math.max(0, ARTISANS.findIndex((a) => a.id === "art-9"));

  function renderCreator(idx) {
    const a = ARTISANS[idx] || ARTISANS[0];
    const studioImg = (PRODUCTS.find((p) => p.artisanId === a.id) || PRODUCTS[0]).images[0];
    spotlightEl.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:24px;align-items:center">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
          <div class="kk-arch kk-arch-3-4" style="position:relative;border:1px solid var(--kk-linen)">
            <img loading="lazy" src="${a.portrait}" alt="${a.portraitAlt}" style="width:100%;height:100%;object-fit:cover">
            <span class="kk-tag" style="position:absolute;top:10px;left:10px;font-size:9px">Demo profile</span>
          </div>
          <div class="kk-arch kk-arch-3-4" style="position:relative;border:1px solid var(--kk-linen);margin-top:20px">
            ${pic(studioImg, { alt: a.craft + " studio piece", sizes: "200px", style: "width:100%;height:100%;object-fit:cover" })}
            <span class="kk-tag" style="position:absolute;top:10px;left:10px;font-size:9px">Illustrative</span>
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
      b.addEventListener("click", () => renderCreator(Number(b.getAttribute("data-creator"))));
    });
  }
  renderCreator(defaultArtisanIdx);

  // 9. Interactive SVG India Regional Map
  const mapMount = document.getElementById("india-map-mount");
  const pillsWrap = document.getElementById("map-region-pills");
  const regionCard = document.getElementById("map-region-card");
  const hoverLabel = document.getElementById("map-hover-state");
  let activeRegionSlug = "north-india";

  if (window.TapyIndiaMapSVG) {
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
          g.addEventListener("click", () => selectRegion(r.slug));
          g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectRegion(r.slug); } });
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
        if (rSlug) selectRegion(rSlug);
      });
    });
  }

  function selectRegion(slug) {
    activeRegionSlug = slug;
    const r = REGIONS.find((x) => x.slug === slug) || REGIONS[0];
    const regProducts = PRODUCTS.filter((p) => p.regionSlug === r.slug).slice(0, 2);

    pillsWrap.innerHTML = REGIONS.map((item) => `
      <button type="button" class="kk-chip ${item.slug === slug ? "active" : ""}" data-reg-pill="${item.slug}" role="tab" aria-selected="${item.slug === slug}">${item.shortLabel}</button>
    `).join("");
    pillsWrap.querySelectorAll("[data-reg-pill]").forEach((b) => {
      b.addEventListener("click", () => selectRegion(b.getAttribute("data-reg-pill")));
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
  }
  selectRegion(activeRegionSlug);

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
});
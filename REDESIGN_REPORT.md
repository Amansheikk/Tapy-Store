# Tapy Store (KalaKart AI v3) — Premium Transformation Report

**Date:** 2026-12-20  
**Location:** `C:\Artisians and handicraft`  
**Baseline Git Checkpoint:** `0b84e46` (`chore: baseline Tapy Store before premium transformation`)  
**Architecture Preserved:** Zero-build static HTML5, CSS3, and modular Vanilla ES6+ JavaScript (`localStorage` persistence under `tapy_store_static_v1`).

---

## 1. Summary of Implemented Improvements

### Brand & Visual Assets
- **8 Museum-Lit Craft Still-Life Visuals:** Generated cohesive `3:4` editorial craft photography (`pottery-vessel`, `handloom-stole`, `dhokra-lamp`, `rosewood-tray`, `lacquer-nesting`, `pattachitra-scroll`, `filigree-jewellery`, `bamboo-lantern`) optimized into responsive `640w`/`1024w` WebP + JPG fallbacks with inline base64 blur placeholders, clearly labelled `Illustrative` in UI and logged in `credits.json`.
- **8 Faceless Geometric Artisan Studio Emblems:** Redesigned `portrait-1.svg`–`portrait-8.svg` and `artisan-1.svg`–`artisan-8.svg` into bespoke craft-crest medallions (potter's wheel, pit-loom warp, Channapatna lathe rings, dhokra spiral, pattachitra lotus, rosewood inlay, tarakasi filigree, split-bamboo twill) while keeping all artisan portraits strictly faceless per `docs/permissions-needed.md`.
- **From Earth to Art Story Visuals (`assets/images/story/`):** Added 3 studio craft visuals (`earth-raw-clay`, `craft-slip-details`, `finale-crafts`) exported into responsive WebP (`640w`, `1024w`, and `1600w` for the finale) + JPG fallbacks with inline blur placeholders, mapped in `assets/js/media.js` and documented in `credits.json`.
- **Interactive India SVG Map (`CC BY-SA 4.0`):** Adapted Wikimedia Commons `States and UTs of India (unlabelled).svg` into `assets/images/brand/india-map.svg` and `assets/js/india-map.js` with 36 state/UT boundaries mapped to all 6 regional craft belts.

### Cinematic Intro & From Earth to Art Homepage (`index.html`)
- **Session-Gated Craft Introduction (`#tapy-intro`):** Brief SVG loom-thread & potter's wheel intro revealing *"Crafted by Hands. Carried by Stories."* with `Skip Intro`, `Escape` key support, `?replay=1` replay control, `sessionStorage` once-per-session gating, and instant bypass under `prefers-reduced-motion`.
- **Full-Viewport Cinematic Hero (`#hero`):** Centered architectural composition (`MADE BY HAND. MEANT TO LAST.`) with floating dust particle canvas (`TapyHeroParticles`), layered parallax craft composition, pointer-responsive movement, magnetic CTAs (`Explore the Collection`, `Meet the Makers`), craft provenance pills (`Illustrative · Bhujodi`), and natural-language smart search.
- **Signature 4-Stage Pinned Story (`#birth-of-craft` — *The Birth of a Craft*):** Viewport-fitted (`100vh`/`100dvh`, verified clean inside `1366×768` with `allFitInViewport: true` and `padding-right: 68px` beside the Kala launcher) ScrollTrigger-pinned transformation from **01 Earth** -> **02 The Human Touch** -> **03 The Details** -> **04 The Masterpiece**, blending high-res craft macro photography, the procedural potter's wheel overlay (`TapyCraftEngine`), clickable stage cards (`[data-bcard]`), and a manual metamorphosis scrubber (`#birth-scrubber`).
- **Seamless Craft Category Discovery (`#eight-traditions`):** Viewport-fitted pinned horizontal scroll gallery featuring all 8 craft traditions (`Pottery & Terracotta` through `Home Decor`) with dynamic `--tradition-bg` section background shifts and category links.
- **The Living Thread (`#living-thread` & SVG dividers):** Scroll-drawn terracotta/gold SVG threads connecting sections into the finale and `TAPY STORE` footer wordmark reveal.
- **Editorial Creators, Asymmetrical Showcase, India Map, Ask Kala & Finale:** Stacked creator stories (`#creators-section`), asymmetric `1+4` featured product showcase (`#asym-showcase-mount`) with Quick-View/Wishlist/Add-to-Bag, interactive 6-region India SVG map (`#india-map-section`), Ask Kala Craft Guide (`#ask-kala-intro`) with animated mandala and 4 interactive starter prompts, and full-width *Not Mass Produced. Made With Meaning.* finale (`#homepage-finale`).

### Product, Shop, Ask Kala & Portal Upgrades
- **Product Detail (`product.html`):** Sticky 2.5D pointer-tilted gallery, 3 interactive craft hotspots (`CRAFT_HOTSPOTS`), 2× cursor-panning zoom, material close-up cards, animated variant selector, comparison toggle, pincode estimator, pinned 4-step *The Making* timeline, and Recently Viewed trail.
- **Shop & Collections (`shop.html`, `craft.html`, `region.html`, `artisans.html`):** GSAP `Flip` grid transitions on filter/sort changes, Quick-View modal (`kk-qv-modal`), Side-by-Side Comparison bar & table modal (`kk-compare-modal`, up to 3 items), active filter pills, empty-state resets, and craft/region quick-switcher tabs.
- **Global Shell & Accessibility (`app.js`, `styles.css`):** Zero-CLS pre-paint header reservation (`cls: 0.0019`), focus trapping & focus restoration on all dialogs/drawers, smart sticky header scroll behavior, SVG favicon across all 22 HTML pages, and `overflow-x: clip` layout safety.
- **Ask Kala (`kala.html` & Drawer):** Expanded deterministic intent parser (room queries, budget ranges, material synonyms), typing feedback, conversation reset, and drag-and-drop 5 MB simulated Visual Craft Search with explicit honest-intelligence labels.
- **Artisan & Admin Dashboards (`artisan.html`, `admin.html`):** Mobile topbars and tab navigation (`<1024px`), executive KPI stat cards, SVG inquiry bar chart, live product card preview in the listing wizard, searchable inventory & audit tables, order status updater, confirmation dialog for rejections, and CSV export.

---

## 2. Modified and Newly Created Files

### Created Files
- `assets/js/craft-engine.js` — Procedural Canvas2D Potter's Wheel & Pit-Loom Weave scroll sequence renderer
- `assets/js/india-map.js` — Zero-CORS inline SVG map bundle for `file://` and HTTP compatibility
- `assets/images/brand/india-map.svg` — Clean 36-state/UT SVG vector map adapted under `CC BY-SA 4.0`
- `assets/js/vendor/lenis.min.js`, `assets/js/vendor/lenis.css` — Lenis `1.3.32` (MIT)
- `assets/js/vendor/Flip.min.js` — GSAP Flip `3.15.1` (GSAP Standard No-Charge License)
- `assets/images/craft/{pottery-vessel,handloom-stole,dhokra-lamp,rosewood-tray,lacquer-nesting,pattachitra-scroll,filigree-jewellery,bamboo-lantern}{.jpg,-640.webp,-1024.webp}` — 24 responsive craft still-life image files
- `assets/images/story/{earth-raw-clay,craft-slip-details}{.jpg,-640.webp,-1024.webp}` and `assets/images/story/finale-crafts{.jpg,-640.webp,-1024.webp,-1600.webp}` — 10 responsive From Earth to Art storytelling & finale image files
- `REDESIGN_REPORT.md` — This report

### Modified Files
- Core scripts & styles: `assets/css/styles.css`, `assets/js/motion.js`, `assets/js/app.js`, `assets/js/data.js`, `assets/js/ai.js`, `assets/js/media.js`
- Media & provenance: `credits.json`, `assets/images/placeholders/portrait-1.svg`–`8.svg`, `assets/images/artisans/artisan-1.svg`–`8.svg`
- HTML pages (all 22): `index.html`, `shop.html`, `product.html`, `craft.html`, `region.html`, `artisans.html`, `artisan-profile.html`, `store.html`, `kala.html`, `stories.html`, `about.html`, `wishlist.html`, `bag.html`, `checkout.html`, `checkout-result.html`, `auth.html`, `account.html`, `sell.html`, `sell-register.html`, `artisan.html`, `admin.html`, `credits.html`

---

## 3. Animation & Smooth-Scroll System

- **Lenis + GSAP ScrollTrigger Synchronization (`assets/js/motion.js`):** Lenis (`autoRaf: false`, `lerp: 0.085`, `respectReducedMotion: true`) is driven exclusively from `gsap.ticker.add((time) => lenis.raf(time * 1000))` with `lenis.on("scroll", ScrollTrigger.update)` and `gsap.ticker.lagSmoothing(0)`, preventing duplicate RAF loops or scroll-pin drift.
- **Effects Architecture:** Intro curtain stroke timeline, Hero universe switcher + `SX7` depth layers + `2.5D` pointer tilt, `SX1` scroll-progress thread, `SX2` expanding workshop arch, `SX3` stacking craft cards, `SX4` word-fill manifesto, `SX5` scroll-velocity marquee, `SX6` background tone shifts, `SX8` pinned 4-step making timeline, `SX9` sticky chapter pills, `SX10` staggered footer wordmark, pinned Craftsmanship Canvas sequence, pinned Horizontal Collection, GSAP `Flip` grid transitions, and fine-pointer magnetic buttons.
- **Performance & Motion Safety:** Canvas rendering caps DPR at `<= 2` and auto-pauses via `IntersectionObserver` and `visibilitychange`. Under `prefers-reduced-motion: reduce`, Lenis, intro curtain, and scroll pinning are disabled cleanly.

---

## 4. Reference Websites Studied

- **BLOOM (`https://amansheikk.github.io/bouquet/`):** Studied session-gated intro curtain (`Skip Intro` + `Replay` flow), craft/floral universe switcher with giant background typography, curved SVG ribbon paths, scroll-controlled central stage engine (`0%` → `100%`), and horizontal pinned collection gallery.
- **Apple (`apple.com/iphone`), Lenis (`lenis.dev`), GSAP (`gsap.com`), Codrops:** Studied official Lenis–ScrollTrigger single-ticker synchronization, GSAP `Flip` layout transitions, sticky hardware/craft hotspot inspection, and pinned storytelling cadence.
- **Indian Craft & Luxury Benchmarks (`fabindia.com`, `okhai.org`, `jaypore.com`, `hermes.com`):** Studied editorial provenance hierarchy, warm natural surface tones, artisan town/material attribution, and restrained luxury whitespace.

---

## 5. Dependencies & Licences

| Dependency | Version | Licence | Location |
|---|---|---|---|
| **GSAP + ScrollTrigger + Flip** | `3.15.1` | GSAP Standard No-Charge Licence | `assets/js/vendor/{gsap,ScrollTrigger,Flip}.min.js` |
| **Lenis** | `1.3.32` | MIT Licence | `assets/js/vendor/lenis.min.js`, `lenis.css` |
| **India States & UTs SVG** | — | `CC BY-SA 4.0` (Saravask & KCVelaga) | `assets/images/brand/india-map.svg`, `assets/js/india-map.js` |
| **Craft & Story Artwork** | — | Own / Generated (Illustrative) | `assets/images/craft/*`, `assets/images/story/*` (documented in `credits.json`) |

---

## 6. Before & After Screenshots

Baseline (`before_shots/`) and transformed (`after_shots/`) captures were recorded via headless Google Chrome (`1440×900` desktop and `390×844` mobile) in the conversation scratch directory:
- `before_shots/home-desktop.png`, `before_shots/home-mobile.png`, `before_shots/product-desktop.png`
- `after_shots/home-desktop.png`, `after_shots/home-mobile.png`, `after_shots/craft-engine.png`, `after_shots/india-map.png`, `after_shots/shop-desktop.png`, `after_shots/product-desktop.png`, `after_shots/artisan-desktop.png`, `after_shots/admin-desktop.png`
- From Earth to Art `1366×768` / `1440×900` / `390×844` captures: `after_shots/ea-intro-1366.png`, `after_shots/ea-hero-1366.png`, `after_shots/ea-birth-1366.png`, `after_shots/ea-traditions-1366.png`, `after_shots/ea-creators-1440.png`, `after_shots/ea-showcase-1440.png`, `after_shots/ea-kala-1440.png`, `after_shots/ea-finale-1440.png`, `after_shots/ea-hero-mobile.png`

---

## 7. Responsive Testing Results

Tested in headless Google Chrome (`127.0.0.1:4173`) on `index.html`, `shop.html`, and `product.html` across all 10 requested widths:
- `320px`, `375px`, `390px`, `430px`, `768px`, `1024px`, `1366px`, `1440px`, `1920px`, `2560px`
- **Result:** `0` horizontal overflow issues (`overflowIssues: []`), plus verified laptop `1366×768` pinned-section fit (`allFitInViewport: true`, `#birth-of-craft` `card4Bottom: 691`, `footerBarBottom: 724`; `#eight-traditions` `fitsIn1366x768: true`).

---

## 8. Performance & Core Web Vitals (Measured in Headless Chrome)

Measured via Chrome `PerformanceObserver` on `http://127.0.0.1:4173/index.html` (`1440×900`):
- **LCP (Largest Contentful Paint):** `136 ms` (target `<= 2500 ms`)
- **CLS (Cumulative Layout Shift):** `0.0019` (target `<= 0.10`)
- *(Note: Standalone Lighthouse CLI audit was not run separately; LCP and CLS were measured directly in Chromium via `PerformanceObserver`.)*

---

## 9. Functional Testing Results (Automated Playwright Suite)

All 22 HTML pages (`index.html` through `credits.html`) loaded with **`0` console/page errors**, **`0` broken images**, and **`0` failed HTTP requests**:
- Intro curtain (`?replay=1`), `Skip Intro`, and `sessionStorage` replay flag verified (`introVisible: true`, `introSeenFlag: "1"`).
- Lenis smooth scroll initialized (`lenisActive: true`) and disabled under `prefers-reduced-motion: reduce` (`lenisNull: true`, `introPresent: false`).
- Interactive *The Birth of a Craft* stage selection (`[data-bcard="2"]` + `#birth-scrubber` at `68%`), *Eight Traditions* horizontal track, and India Regional Map (`west-india` click -> `"West India"`) verified.
- Shop smart search (`"brass lamp under ₹3,000"` -> `Interpreted as` chips, `"Showing 3 pieces"`), Quick-View modal + Escape close, and 2-item Side-by-Side Comparison modal verified.
- Product detail hotspot inspection (`Detail 02 · Geru Mineral Slip`), 2× zoom, variant switch (`₹1,790`), pincode estimator (`560001`), and Add-to-Bag verified.
- Demo Customer login -> Bag -> Test-Mode Checkout (`VERIFIED`) -> `checkout-result.html` -> Account order tracking verified.
- Ask Kala prompt response & Visual Craft Search sample matching verified.
- 4-step Artisan Registration -> Unapproved Artisan 1-tab gate -> Approved Artisan 7-tab portal + AI Description Drafter -> Admin Console login + Artisan Approval verified.

---

## 10. How to Run the Updated Website

1. **Recommended (Static HTTP Server — full `credits.json` fetch support):**
   ```powershell
   python -m http.server 3000 --directory "C:\Artisians and handicraft"
   ```
   Open `http://localhost:3000/index.html` (or add `?replay=1` to replay the intro).
2. **Direct File Opening:** Double-click `C:\Artisians and handicraft\index.html` in Chrome or Edge. *(Note: On `file://`, `credits.html`'s `fetch("credits.json")` shows a graceful fallback message because browsers block cross-file `fetch()` over `file://`; all other features and the inline India SVG map work over both `file://` and HTTP.)*

---

## 11. Remaining Limitations & Items Requiring Approval

- **Static Demo Architecture:** Authentication, orders, artisan approvals, inventory edits, and site content changes persist client-side in `localStorage` (`tapy_store_static_v1`). A real backend/database (Node/Supabase/Postgres) and Razorpay live keys would be needed for production deployment.
- **Ask Kala AI & Visual Search:** Uses deterministic client-side keyword/filter matching and filename/sample-based visual simulation—not an external LLM or vision API. Integrating a paid external AI service requires your explicit approval and backend key management.
- **Pending Media Permissions (`docs/permissions-needed.md`):** Google Arts & Culture, Daughters of India, PARI `CC BY-NC-ND`, and real artisan portraits remain on clearly labelled `Illustrative` artwork and faceless SVG studio crests until written consent/licences are obtained.

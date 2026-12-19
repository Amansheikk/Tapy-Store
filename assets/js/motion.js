(function () {
  "use strict";

  const prefersReduced = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isFinePointer = () =>
    window.matchMedia && window.matchMedia("(pointer: fine)").matches;

  let lenis = null;
  let lenisTickerFn = null;
  let triggers = [];
  let timelines = [];
  let observers = [];
  let marqueeTicker = null;
  let marqueeResizeHandler = null;
  let scrollFallbackHandler = null;
  let resizeTimer = null;
  let gsapContext = null;
  let craftEngine = null;
  let heroParticles = null;

  function initLenis() {
    if (lenis || prefersReduced() || !window.Lenis || !window.gsap || !window.ScrollTrigger) {
      return lenis;
    }
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    lenis = new window.Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.4,
      anchors: { offset: -84 },
      autoRaf: false,
      respectReducedMotion: true
    });
    window.lenis = lenis;

    lenis.on("scroll", ScrollTrigger.update);
    lenisTickerFn = (time) => {
      if (lenis) lenis.raf(time * 1000);
    };
    gsap.ticker.add(lenisTickerFn);
    gsap.ticker.lagSmoothing(0);

    document.querySelectorAll("[data-scroll]").forEach((btn) => {
      if (btn.dataset.lenisWired) return;
      btn.dataset.lenisWired = "1";
      btn.addEventListener("click", (e) => {
        const sel = btn.getAttribute("data-scroll");
        if (!sel) return;
        const target = document.querySelector(sel);
        if (!target) return;
        e.preventDefault();
        if (lenis) {
          lenis.scrollTo(target, {
            offset: 0,
            duration: 1.25,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t))
          });
        } else {
          target.scrollIntoView({ behavior: "smooth" });
        }
      });
    });

    return lenis;
  }

  function killAll() {
    if (gsapContext) {
      gsapContext.revert();
      gsapContext = null;
    }
    timelines.forEach((tl) => { try { tl.kill(); } catch {} });
    triggers.forEach((st) => { try { st.kill(); } catch {} });
    timelines = [];
    triggers = [];
    observers.forEach((obs) => { try { obs.disconnect(); } catch {} });
    observers = [];
    if (marqueeTicker && window.gsap) {
      window.gsap.ticker.remove(marqueeTicker);
      marqueeTicker = null;
    }
    if (marqueeResizeHandler) {
      window.removeEventListener("resize", marqueeResizeHandler);
      marqueeResizeHandler = null;
    }
    if (scrollFallbackHandler) {
      window.removeEventListener("scroll", scrollFallbackHandler);
      scrollFallbackHandler = null;
    }
    if (craftEngine) {
      craftEngine.destroy();
      craftEngine = null;
    }
    if (heroParticles) {
      heroParticles.destroy();
      heroParticles = null;
    }
  }

  function initSX1ThreadProgress() {
    if (prefersReduced()) return;
    if (CSS && CSS.supports && CSS.supports("animation-timeline: scroll()")) return;

    let ticking = false;
    const update = () => {
      ticking = false;
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / max));
      doc.style.setProperty("--sx1-offset", String(1 - progress));
    };
    scrollFallbackHandler = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    window.addEventListener("scroll", scrollFallbackHandler, { passive: true });
    update();
  }

  // Hero subtle particles & layered parallax
  function initHeroEffects(gsap) {
    const canvas = document.getElementById("hero-particles");
    if (canvas && window.TapyHeroParticles && !prefersReduced()) {
      heroParticles = new window.TapyHeroParticles(canvas);
    }

    const hero = document.getElementById("hero");
    const jali = document.querySelector(".kk-hero-jali");
    const sunray = document.querySelector(".kk-hero-sunray");
    const archHalo = document.querySelector(".kk-hero-arch-halo");
    if (!hero || prefersReduced() || window.innerWidth < 1024) return;

    if (jali) {
      const t1 = gsap.to(jali, {
        yPercent: -10,
        ease: "none",
        scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true }
      });
      if (t1.scrollTrigger) triggers.push(t1.scrollTrigger);
    }
    if (sunray) {
      const t2 = gsap.to(sunray, {
        yPercent: 8,
        ease: "none",
        scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true }
      });
      if (t2.scrollTrigger) triggers.push(t2.scrollTrigger);
    }
    if (archHalo) {
      const t3 = gsap.to(archHalo, {
        y: -36,
        ease: "none",
        scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true }
      });
      if (t3.scrollTrigger) triggers.push(t3.scrollTrigger);
    }
  }

  // Signature Scroll Animation — The Birth of a Craft (100vh Viewport-Fitted)
  function initBirthOfCraft(ScrollTrigger) {
    const section = document.getElementById("birth-of-craft");
    const canvasEl = document.getElementById("birth-canvas-overlay");
    const layers = Array.from(document.querySelectorAll(".kk-birth-layer"));
    const cards = Array.from(document.querySelectorAll(".kk-birth-card"));
    const fill = document.getElementById("birth-progress-fill");
    const pctEl = document.getElementById("birth-progress-pct");
    const stageBadge = document.getElementById("birth-stage-badge");
    const stageHeading = document.getElementById("birth-stage-heading");
    const ctaBtn = document.getElementById("birth-explore-btn");
    const slider = document.getElementById("birth-scrubber");
    if (!section || !layers.length || !cards.length) return;

    const STAGE_META = [
      { badge: "Stage 01 · Earth", heading: "Every masterpiece begins with the earth." },
      { badge: "Stage 02 · The Human Touch", heading: "Shaped by generations of knowledge." },
      { badge: "Stage 03 · The Details", heading: "Imperfection is its own kind of beauty." },
      { badge: "Stage 04 · The Masterpiece", heading: "From Earth to Art." }
    ];

    if (canvasEl && window.TapyCraftEngine && !prefersReduced()) {
      craftEngine = new window.TapyCraftEngine(canvasEl, { initialProgress: 0.08 });
    }

    function applyProgress(p) {
      const clamped = Math.max(0, Math.min(1, p));
      if (craftEngine) craftEngine.setProgress(clamped);
      const pct = Math.round(clamped * 100);
      if (fill) fill.style.width = pct + "%";
      if (pctEl) pctEl.textContent = pct + "%";
      if (slider) slider.value = String(pct);

      const idx = Math.min(3, Math.floor(clamped * 3.99));
      layers.forEach((l, i) => l.classList.toggle("is-active", i === idx));
      cards.forEach((c, i) => {
        c.classList.toggle("active", i === idx);
        c.setAttribute("aria-pressed", String(i === idx));
      });
      if (stageBadge) stageBadge.textContent = STAGE_META[idx].badge;
      if (stageHeading) stageHeading.textContent = STAGE_META[idx].heading;
      if (ctaBtn) {
        ctaBtn.style.opacity = idx === 3 ? "1" : "0.78";
        ctaBtn.style.transform = idx === 3 ? "scale(1.03)" : "scale(1)";
      }
    }

    cards.forEach((c, idx) => {
      if (c.dataset.wired) return;
      c.dataset.wired = "1";
      c.addEventListener("click", () => applyProgress((idx + 0.45) / 4));
    });

    if (slider && !slider.dataset.wired) {
      slider.dataset.wired = "1";
      slider.addEventListener("input", () => applyProgress(Number(slider.value) / 100));
    }

    if (prefersReduced()) {
      applyProgress(0.95);
      return;
    }

    if (window.innerWidth >= 1024 && ScrollTrigger) {
      const st = ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: "+=1900",
        pin: true,
        scrub: 0.6,
        anticipatePin: 1,
        onUpdate: (self) => applyProgress(self.progress)
      });
      triggers.push(st);
      applyProgress(0.05);
    } else if (ScrollTrigger) {
      const st = ScrollTrigger.create({
        trigger: section,
        start: "top 75%",
        end: "bottom 35%",
        scrub: 0.5,
        onUpdate: (self) => applyProgress(self.progress)
      });
      triggers.push(st);
      applyProgress(0.05);
    }
  }

  // Eight Traditions — Horizontal Gallery with Dynamic Background Transitions
  function initEightTraditions(gsap, ScrollTrigger) {
    const section = document.getElementById("eight-traditions");
    const track = document.getElementById("traditions-track");
    if (!section || !track) return;

    const panels = Array.from(track.querySelectorAll(".kk-tradition-panel"));
    const bgPalette = [
      "#253D35", "#3A2A22", "#2C2824", "#1F2B28",
      "#3F281E", "#253430", "#322524", "#1E3028"
    ];

    const setActiveTradition = (idx) => {
      section.style.setProperty("--tradition-bg", bgPalette[idx] || "#253D35");
      panels.forEach((p, i) => p.classList.toggle("is-active", i === idx));
    };

    panels.forEach((p, i) => {
      p.addEventListener("mouseenter", () => setActiveTradition(i));
      p.addEventListener("focusin", () => setActiveTradition(i));
    });

    if (prefersReduced() || window.innerWidth < 1024 || !ScrollTrigger) {
      setActiveTradition(0);
      return;
    }

    track.classList.add("is-pinned-ready");
    const getDist = () => Math.max(0, track.scrollWidth - (window.innerWidth - 110));
    if (getDist() <= 60) return;

    const tween = gsap.to(track, {
      x: () => -getDist(),
      ease: "none",
      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: () => "+=" + getDist(),
        pin: true,
        scrub: 0.8,
        invalidateOnRefresh: true,
        anticipatePin: 1,
        onUpdate: (self) => {
          const idx = Math.min(panels.length - 1, Math.floor(self.progress * panels.length));
          setActiveTradition(idx);
        }
      }
    });
    if (tween.scrollTrigger) triggers.push(tween.scrollTrigger);
  }

  // The Living Thread — SVG path drawing across sections
  function initLivingThread(gsap) {
    if (prefersReduced()) return;
    document.querySelectorAll(".kk-living-thread-path").forEach((pathEl) => {
      let len = 1200;
      try { len = Math.ceil(pathEl.getTotalLength()); } catch {}
      pathEl.style.strokeDasharray = String(len);
      pathEl.style.strokeDashoffset = String(len);
      const t = gsap.to(pathEl, {
        strokeDashoffset: 0,
        ease: "none",
        scrollTrigger: {
          trigger: pathEl,
          start: "top 90%",
          end: "bottom 42%",
          scrub: 0.6
        }
      });
      if (t.scrollTrigger) triggers.push(t.scrollTrigger);
    });
  }

  function initSX4Manifesto(gsap) {
    const el = document.getElementById("manifesto-text");
    if (!el) return;
    if (!el.dataset.split) {
      el.dataset.split = "1";
      const walk = (node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          const parts = node.nodeValue.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(part));
            } else {
              const span = document.createElement("span");
              span.className = "kk-manifesto-word";
              span.textContent = part;
              frag.appendChild(span);
            }
          });
          node.parentNode.replaceChild(frag, node);
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          Array.from(node.childNodes).forEach(walk);
        }
      };
      walk(el);
    }

    const words = el.querySelectorAll(".kk-manifesto-word");
    if (!words.length) return;
    if (prefersReduced()) {
      words.forEach((w) => { w.style.opacity = "1"; });
      return;
    }

    const tl = gsap.timeline({
      scrollTrigger: { trigger: el, start: "top 82%", end: "bottom 48%", scrub: true }
    });
    tl.fromTo(words, { opacity: 0.24 }, { opacity: 1, stagger: 0.08, ease: "none" });
    timelines.push(tl);
    if (tl.scrollTrigger) triggers.push(tl.scrollTrigger);
  }

  function initSX5Marquee(gsap, ScrollTrigger) {
    const band = document.getElementById("craft-marquee");
    const track = document.getElementById("craft-marquee-track");
    if (!band || !track) return;
    if (prefersReduced()) {
      track.style.transform = "none";
      return;
    }

    if (!track.dataset.cloned) {
      track.dataset.cloned = "1";
      const origChildren = Array.from(track.children);
      origChildren.forEach((child) => {
        const clone = document.createElement("span");
        clone.className = child.className + " kk-marquee-clone";
        clone.setAttribute("aria-hidden", "true");
        clone.innerHTML = child.innerHTML;
        track.appendChild(clone);
      });
    }

    let x = 0;
    let paused = false;
    const speedState = { mult: 1 };
    let halfWidth = track.scrollWidth / 2 || 1;
    marqueeResizeHandler = () => { halfWidth = track.scrollWidth / 2 || 1; };
    window.addEventListener("resize", marqueeResizeHandler, { passive: true });

    band.addEventListener("mouseenter", () => { paused = true; });
    band.addEventListener("mouseleave", () => { paused = false; });
    band.addEventListener("focusin", () => { paused = true; });
    band.addEventListener("focusout", () => { paused = false; });

    marqueeTicker = (time, deltaTime) => {
      if (paused) return;
      const dt = Math.min(0.05, (deltaTime || 16.67) / 1000);
      x -= 42 * speedState.mult * dt;
      if (x <= -halfWidth) x += halfWidth;
      track.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
    };
    gsap.ticker.add(marqueeTicker);

    const st = ScrollTrigger.create({
      onUpdate: (self) => {
        const vel = Math.abs(self.getVelocity());
        if (vel > 40) {
          const targetMult = Math.min(3, 1 + vel / 900);
          if (targetMult > speedState.mult) speedState.mult = targetMult;
          gsap.to(speedState, { mult: 1, duration: 1.2, ease: "power2.out", overwrite: "auto" });
        }
      }
    });
    triggers.push(st);
  }

  function initSX8MakingTimeline(gsap) {
    const section = document.getElementById("making-section");
    const wrap = document.getElementById("making-timeline");
    const threadFill = document.getElementById("making-thread-fill");
    const steps = Array.from(document.querySelectorAll(".kk-making-step"));
    const slides = Array.from(document.querySelectorAll(".kk-making-stage-slide"));
    if (!section || !wrap || !steps.length) return;

    const setActiveStep = (idx) => {
      steps.forEach((s, i) => s.classList.toggle("active", i === idx));
      slides.forEach((sl, i) => sl.classList.toggle("active", i === idx));
    };

    if (prefersReduced()) {
      steps.forEach((s) => s.classList.add("active"));
      setActiveStep(0);
      if (threadFill) threadFill.style.transform = "scaleY(1)";
      return;
    }

    if (window.innerWidth < 1024) {
      if ("IntersectionObserver" in window) {
        const obs = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) entry.target.classList.add("active");
          });
        }, { threshold: 0.2 });
        steps.forEach((s) => obs.observe(s));
        observers.push(obs);
      } else {
        steps.forEach((s) => s.classList.add("active"));
      }
      return;
    }

    setActiveStep(0);
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: "top 92px",
        end: "+=1350",
        pin: true,
        scrub: true,
        anticipatePin: 1,
        onUpdate: (self) => {
          const idx = Math.min(steps.length - 1, Math.floor(self.progress * steps.length));
          setActiveStep(idx);
        }
      }
    });
    if (threadFill) {
      tl.fromTo(threadFill, { scaleY: 0 }, { scaleY: 1, ease: "none" }, 0);
    }
    timelines.push(tl);
    if (tl.scrollTrigger) triggers.push(tl.scrollTrigger);
  }

  function initSX10FooterWordmark(gsap) {
    const wm = document.querySelector(".kk-footer-watermark");
    const footer = document.querySelector(".kk-footer");
    if (!wm || !footer) return;

    if (!wm.dataset.split) {
      wm.dataset.split = "1";
      const raw = wm.textContent || "TAPY STORE";
      wm.innerHTML = Array.from(raw)
        .map((ch) => `<span class="kk-wm-char">${ch === " " ? "&nbsp;" : ch}</span>`)
        .join("");
    }
    const chars = wm.querySelectorAll(".kk-wm-char");
    if (!chars.length) return;

    if (prefersReduced()) {
      chars.forEach((c) => { c.style.opacity = "1"; c.style.transform = "none"; });
      return;
    }

    const tween = gsap.fromTo(
      chars,
      { y: 34, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.9,
        stagger: 0.04,
        ease: "power3.out",
        scrollTrigger: { trigger: footer, start: "top 92%", once: true }
      }
    );
    if (tween.scrollTrigger) triggers.push(tween.scrollTrigger);
  }

  function initSectionReveals(gsap) {
    if (prefersReduced()) return;
    document.querySelectorAll("[data-reveal]").forEach((el) => {
      const t = gsap.fromTo(
        el,
        { y: 26, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 86%", once: true }
        }
      );
      if (t.scrollTrigger) triggers.push(t.scrollTrigger);
    });
  }

  function initPointerMicroInteractions() {
    if (prefersReduced() || !isFinePointer()) return;

    document.querySelectorAll(".kk-magnetic").forEach((el) => {
      if (el.dataset.magWired) return;
      el.dataset.magWired = "1";
      el.addEventListener("mousemove", (e) => {
        const rect = el.getBoundingClientRect();
        const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 12;
        const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 10;
        el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      el.addEventListener("mouseleave", () => {
        el.style.transform = "";
      });
    });

    document.querySelectorAll(".kk-tilt").forEach((el) => {
      if (el.dataset.tiltWired) return;
      el.dataset.tiltWired = "1";
      el.addEventListener("mousemove", (e) => {
        const rect = el.getBoundingClientRect();
        const rx = (((e.clientY - rect.top) / rect.height) - 0.5) * -6;
        const ry = (((e.clientX - rect.left) / rect.width) - 0.5) * 6;
        el.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      });
      el.addEventListener("mouseleave", () => {
        el.style.transform = "";
      });
    });
  }

  function flipContainer(container, mutateFn) {
    if (!container || typeof mutateFn !== "function") return;
    if (prefersReduced() || !window.Flip || !window.gsap) {
      mutateFn();
      return;
    }
    const items = container.children;
    const state = items.length ? window.Flip.getState(items) : null;
    mutateFn();
    if (state && container.children.length) {
      window.Flip.from(state, {
        duration: 0.45,
        ease: "power2.out",
        stagger: 0.02,
        scale: true,
        simple: true
      });
    }
  }

  function initAll() {
    killAll();
    initSX1ThreadProgress();
    initPointerMicroInteractions();

    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    if (!gsap || !ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    if (window.Flip) gsap.registerPlugin(window.Flip);

    initLenis();

    gsapContext = gsap.context(() => {
      initHeroEffects(gsap);
      initBirthOfCraft(ScrollTrigger);
      initEightTraditions(gsap, ScrollTrigger);
      initLivingThread(gsap);
      initSX4Manifesto(gsap);
      initSX5Marquee(gsap, ScrollTrigger);
      initSX8MakingTimeline(gsap);
      initSX10FooterWordmark(gsap);
      initSectionReveals(gsap);
    });

    const refresh = () => {
      try {
        if (lenis) lenis.resize();
        ScrollTrigger.refresh();
      } catch {}
    };
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(refresh);
    }
    window.addEventListener("load", refresh, { once: true });
    document.querySelectorAll("img").forEach((img) => {
      if (!img.complete) img.addEventListener("load", refresh, { once: true });
    });
  }

  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    }, 180);
  });

  window.addEventListener("pagehide", killAll);
  window.addEventListener("beforeunload", killAll);

  document.addEventListener("DOMContentLoaded", () => {
    if (document.body && document.body.dataset.shell === "none") {
      initAll();
    }
  });

  window.TapyMotion = {
    init: initAll,
    destroy: killAll,
    getLenis: () => lenis,
    stopLenis: () => { if (lenis) try { lenis.stop(); } catch {} },
    startLenis: () => { if (lenis) try { lenis.start(); } catch {} },
    flipContainer
  };
})();

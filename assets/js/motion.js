(function () {
  const prefersReduced = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let triggers = [];
  let timelines = [];
  let observers = [];
  let marqueeTicker = null;
  let marqueeResizeHandler = null;
  let scrollFallbackHandler = null;
  let resizeTimer = null;
  let gsapContext = null;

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
  }

  // SX1: CSS scroll-driven animation primary; passive scroll fallback only when unsupported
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

  // SX2: Expanding workshop image (scrubbed transform inside overflow-hidden wrapper)
  function initSX2WorkshopExpand(gsap, ScrollTrigger) {
    const band = document.getElementById("workshop-band");
    const frame = document.getElementById("workshop-frame");
    const mask = document.getElementById("workshop-arch-mask");
    if (!band || !frame) return;
    if (prefersReduced()) {
      frame.style.transform = "none";
      if (mask) mask.style.opacity = "0";
      return;
    }

    const startScale = window.innerWidth >= 1024 ? 0.6 : 0.88;
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: band,
        start: "top 88%",
        end: "top 10%",
        scrub: true,
        invalidateOnRefresh: true
      }
    });
    tl.fromTo(frame, { scale: startScale }, { scale: 1, ease: "none" }, 0);
    if (mask) {
      tl.fromTo(mask, { opacity: 1 }, { opacity: 0, ease: "none" }, 0);
    }
    timelines.push(tl);
    if (tl.scrollTrigger) triggers.push(tl.scrollTrigger);
  }

  // SX3: Stacking featured crafts (sticky cards + scale 0.94 & 10% dim on covered card)
  function initSX3StackingCards(gsap, ScrollTrigger) {
    const cards = Array.from(document.querySelectorAll(".kk-stack-card"));
    if (cards.length < 2) return;
    if (prefersReduced()) {
      cards.forEach((c) => {
        c.style.transform = "none";
        const dim = c.querySelector(".kk-stack-dim");
        if (dim) dim.style.opacity = "0";
      });
      return;
    }

    cards.forEach((card, i) => {
      const nextCard = cards[i + 1];
      if (!nextCard) return;
      const dim = card.querySelector(".kk-stack-dim");
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: nextCard,
          start: "top 88%",
          end: "top 116px",
          scrub: true
        }
      });
      tl.to(card, { scale: 0.94, ease: "none" }, 0);
      if (dim) tl.to(dim, { opacity: 0.1, ease: "none" }, 0);
      timelines.push(tl);
      if (tl.scrollTrigger) triggers.push(tl.scrollTrigger);
    });
  }

  // SX4: Word-fill manifesto
  function initSX4Manifesto(gsap, ScrollTrigger) {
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
      scrollTrigger: {
        trigger: el,
        start: "top 78%",
        end: "bottom 44%",
        scrub: true
      }
    });
    tl.fromTo(words, { opacity: 0.25 }, { opacity: 1, stagger: 0.08, ease: "none" });
    timelines.push(tl);
    if (tl.scrollTrigger) triggers.push(tl.scrollTrigger);
  }

  // SX5: Velocity marquee (40px/s base, up to 3x on scroll velocity, 1.2s ease back)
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
      x -= 40 * speedState.mult * dt;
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
          gsap.to(speedState, {
            mult: 1,
            duration: 1.2,
            ease: "power2.out",
            overwrite: "auto"
          });
        }
      }
    });
    triggers.push(st);
  }

  // SX6: Section tone shifts (ivory -> cream -> forest via CSS custom properties)
  function initSX6ToneShifts(gsap, ScrollTrigger) {
    const sections = Array.from(document.querySelectorAll(".kk-tone-section[data-tone]"));
    if (!sections.length) return;

    const TONES = {
      ivory: {
        bg: "#F8F5EF",
        fg: "#242321",
        heading: "#253D35",
        eyebrow: "#9A4A2B",
        muted: "#6B6A64"
      },
      cream: {
        bg: "#EFE7DA",
        fg: "#242321",
        heading: "#253D35",
        eyebrow: "#9A4A2B",
        muted: "#575650"
      },
      forest: {
        bg: "#253D35",
        fg: "#F8F5EF",
        heading: "#F8F5EF",
        eyebrow: "#D8C7A2",
        muted: "#D8C7A2"
      }
    };

    const applyToneVars = (el, t) => {
      el.style.setProperty("--kk-section-bg", t.bg);
      el.style.setProperty("--kk-section-fg", t.fg);
      el.style.setProperty("--kk-section-heading", t.heading);
      el.style.setProperty("--kk-section-eyebrow", t.eyebrow);
      el.style.setProperty("--kk-section-muted", t.muted);
    };

    if (prefersReduced()) {
      sections.forEach((sec) => applyToneVars(sec, TONES[sec.dataset.tone] || TONES.ivory));
      return;
    }

    // Mobile (<768px): switch tone at section edges with no scrub
    if (window.innerWidth < 768) {
      sections.forEach((sec) => applyToneVars(sec, TONES[sec.dataset.tone] || TONES.ivory));
      if ("IntersectionObserver" in window) {
        const obs = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const tone = entry.target.dataset.tone || "ivory";
            entry.target.classList.toggle("is-forest-tone", tone === "forest");
            entry.target.classList.toggle("is-cream-tone", tone === "cream");
            applyToneVars(entry.target, TONES[tone] || TONES.ivory);
          });
        }, { threshold: 0.25 });
        sections.forEach((s) => obs.observe(s));
        observers.push(obs);
      }
      return;
    }

    // Desktop & tablet (>=768px): scrub CSS custom properties from previous tone -> section tone
    sections.forEach((sec, idx) => {
      const targetKey = sec.dataset.tone || "ivory";
      const prevKey = idx > 0 ? (sections[idx - 1].dataset.tone || "ivory") : targetKey;
      const fromT = TONES[prevKey] || TONES.ivory;
      const toT = TONES[targetKey] || TONES.ivory;

      if (fromT === toT) {
        applyToneVars(sec, toT);
        return;
      }
      applyToneVars(sec, fromT);
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sec,
          start: "top 82%",
          end: "top 28%",
          scrub: true
        }
      });
      tl.fromTo(
        sec,
        {
          "--kk-section-bg": fromT.bg,
          "--kk-section-fg": fromT.fg,
          "--kk-section-heading": fromT.heading,
          "--kk-section-eyebrow": fromT.eyebrow,
          "--kk-section-muted": fromT.muted
        },
        {
          "--kk-section-bg": toT.bg,
          "--kk-section-fg": toT.fg,
          "--kk-section-heading": toT.heading,
          "--kk-section-eyebrow": toT.eyebrow,
          "--kk-section-muted": toT.muted,
          ease: "none"
        }
      );
      timelines.push(tl);
      if (tl.scrollTrigger) triggers.push(tl.scrollTrigger);
    });
  }

  // SX7: Depth layers (desktop >=1024px only: jali 0.3x + backplate 0.6x)
  function initSX7DepthLayers(gsap, ScrollTrigger) {
    const hero = document.querySelector(".kk-hero");
    const jali = document.querySelector(".kk-hero-jali");
    const plate = document.getElementById("hero-depth-plate");
    if (!hero || (!jali && !plate)) return;
    if (prefersReduced() || window.innerWidth < 1024) {
      if (jali) jali.style.transform = "none";
      if (plate) plate.style.transform = "none";
      return;
    }

    if (jali) {
      const t1 = gsap.to(jali, {
        y: -72,
        ease: "none",
        scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true }
      });
      if (t1.scrollTrigger) triggers.push(t1.scrollTrigger);
    }
    if (plate) {
      const t2 = gsap.to(plate, {
        y: -144,
        ease: "none",
        scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true }
      });
      if (t2.scrollTrigger) triggers.push(t2.scrollTrigger);
    }
  }

  // SX8: Pinned making timeline (product page, 1024px+)
  function initSX8MakingTimeline(gsap, ScrollTrigger) {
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

    // Mobile (<1024px): reveal each stacked step on entry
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

    // Desktop (>=1024px): pin section while 4 steps advance & gold thread fills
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

  // SX9: Sticky chapter indicator in Earth. Hand. Home.
  function initSX9ChapterIndicator(ScrollTrigger) {
    const nav = document.getElementById("thread-chapter-nav");
    const chapters = Array.from(document.querySelectorAll(".kk-thread-chapter"));
    if (!nav || !chapters.length) return;
    const pills = Array.from(nav.querySelectorAll(".kk-chapter-pill"));

    const activate = (id) => {
      pills.forEach((p) => {
        const match = p.dataset.chapterTarget === id;
        p.classList.toggle("active", match);
        p.setAttribute("aria-current", match ? "step" : "false");
      });
    };

    pills.forEach((p) => {
      p.addEventListener("click", () => {
        const target = document.getElementById("thread-ch-" + p.dataset.chapterTarget);
        if (target) {
          target.scrollIntoView({ behavior: prefersReduced() ? "auto" : "smooth", block: "center" });
        }
      });
    });

    if (prefersReduced() || !ScrollTrigger) {
      if ("IntersectionObserver" in window) {
        const obs = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) activate(entry.target.dataset.chapterId);
          });
        }, { threshold: 0.45 });
        chapters.forEach((ch) => obs.observe(ch));
        observers.push(obs);
      } else {
        activate(chapters[0].dataset.chapterId);
      }
      return;
    }

    chapters.forEach((ch) => {
      const st = ScrollTrigger.create({
        trigger: ch,
        start: "top 62%",
        end: "bottom 38%",
        onEnter: () => activate(ch.dataset.chapterId),
        onEnterBack: () => activate(ch.dataset.chapterId)
      });
      triggers.push(st);
    });
    activate(chapters[0].dataset.chapterId);
  }

  // SX10: Footer wordmark rise (40ms stagger, 900ms duration; fade only on reduced motion)
  function initSX10FooterWordmark(gsap, ScrollTrigger) {
    const wm = document.querySelector(".kk-footer-watermark");
    const footer = document.querySelector(".kk-footer");
    if (!wm || !footer) return;

    if (!wm.dataset.split) {
      wm.dataset.split = "1";
      const raw = wm.textContent || "Tapy store";
      wm.innerHTML = Array.from(raw)
        .map((ch) => `<span class="kk-wm-char">${ch === " " ? "&nbsp;" : ch}</span>`)
        .join("");
    }
    const chars = wm.querySelectorAll(".kk-wm-char");
    if (!chars.length) return;

    if (prefersReduced()) {
      gsap.fromTo(
        chars,
        { opacity: 0.2 },
        {
          opacity: 1,
          duration: 0.16,
          scrollTrigger: { trigger: footer, start: "top 95%", once: true }
        }
      );
      return;
    }

    const tween = gsap.fromTo(
      chars,
      { y: 28, opacity: 0 },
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

  function initAll() {
    killAll();
    initSX1ThreadProgress();

    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    if (!gsap || !ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);

    gsapContext = gsap.context(() => {
      initSX2WorkshopExpand(gsap, ScrollTrigger);
      initSX3StackingCards(gsap, ScrollTrigger);
      initSX4Manifesto(gsap, ScrollTrigger);
      initSX5Marquee(gsap, ScrollTrigger);
      initSX6ToneShifts(gsap, ScrollTrigger);
      initSX7DepthLayers(gsap, ScrollTrigger);
      initSX8MakingTimeline(gsap, ScrollTrigger);
      initSX9ChapterIndicator(ScrollTrigger);
      initSX10FooterWordmark(gsap, ScrollTrigger);
    });

    const refresh = () => {
      try { ScrollTrigger.refresh(); } catch {}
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

  window.TapyMotion = { init: initAll, destroy: killAll };
})();

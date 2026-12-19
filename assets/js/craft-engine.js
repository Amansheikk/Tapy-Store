(function () {
  "use strict";

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  class HeroParticles {
    constructor(canvasEl) {
      this.canvas = canvasEl;
      if (!this.canvas) return;
      this.ctx = this.canvas.getContext("2d", { alpha: true });
      this.destroyed = false;
      this.isVisible = true;
      this.rafId = null;
      this.time = 0;
      this.lastTs = performance.now();
      this.motes = Array.from({ length: 38 }, (_, i) => ({
        x: ((i * 59) % 100) / 100,
        y: ((i * 37) % 100) / 100,
        r: 1 + (i % 3) * 0.8,
        vx: ((i % 7) - 3) * 0.004,
        vy: -(0.008 + (i % 4) * 0.004),
        phase: i * 0.8
      }));

      this.resize = this.resize.bind(this);
      this.tick = this.tick.bind(this);
      this.onVis = this.onVis.bind(this);

      this.resize();
      window.addEventListener("resize", this.resize, { passive: true });
      document.addEventListener("visibilitychange", this.onVis);
      if ("IntersectionObserver" in window) {
        this.io = new IntersectionObserver((entries) => {
          this.isVisible = entries[0] ? entries[0].isIntersecting : true;
          if (this.isVisible && !this.rafId && !this.destroyed) {
            this.lastTs = performance.now();
            this.rafId = requestAnimationFrame(this.tick);
          }
        }, { threshold: 0.02 });
        this.io.observe(this.canvas);
      }
      this.rafId = requestAnimationFrame(this.tick);
    }

    resize() {
      if (!this.canvas || this.destroyed) return;
      const rect = this.canvas.parentElement ? this.canvas.parentElement.getBoundingClientRect() : { width: window.innerWidth, height: window.innerHeight };
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      this.w = Math.max(300, Math.round(rect.width));
      this.h = Math.max(300, Math.round(rect.height));
      this.canvas.width = this.w * dpr;
      this.canvas.height = this.h * dpr;
      if (this.ctx) this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    onVis() {
      if (!document.hidden && this.isVisible && !this.rafId && !this.destroyed) {
        this.lastTs = performance.now();
        this.rafId = requestAnimationFrame(this.tick);
      }
    }

    tick(now) {
      if (this.destroyed || document.hidden || !this.isVisible) {
        this.rafId = null;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.004, (now - this.lastTs) / 1000));
      this.lastTs = now;
      this.time += dt;
      const ctx = this.ctx;
      if (ctx) {
        ctx.clearRect(0, 0, this.w, this.h);
        this.motes.forEach((m, i) => {
          const x = ((m.x + this.time * m.vx + Math.sin(this.time * 0.6 + m.phase) * 0.02 + 10) % 1) * this.w;
          const y = ((m.y + this.time * m.vy + 10) % 1) * this.h;
          const a = 0.14 + 0.18 * Math.sin(this.time * 1.2 + i);
          ctx.fillStyle = i % 3 === 0 ? `rgba(184, 92, 56, ${a})` : `rgba(184, 155, 99, ${a})`;
          ctx.beginPath();
          ctx.arc(x, y, m.r, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      this.rafId = requestAnimationFrame(this.tick);
    }

    destroy() {
      this.destroyed = true;
      if (this.rafId) cancelAnimationFrame(this.rafId);
      window.removeEventListener("resize", this.resize);
      document.removeEventListener("visibilitychange", this.onVis);
      if (this.io) this.io.disconnect();
    }
  }

  class CraftProcessEngine {
    constructor(canvasOrHost, options) {
      this.opts = options || {};
      this.isCanvasDirect = canvasOrHost && canvasOrHost.tagName === "CANVAS";
      this.canvas = this.isCanvasDirect ? canvasOrHost : document.createElement("canvas");
      this.host = this.isCanvasDirect ? canvasOrHost.parentElement : canvasOrHost;
      if (!this.isCanvasDirect && this.host) {
        this.canvas.className = "kk-craft-canvas";
        this.canvas.setAttribute("aria-hidden", "true");
        this.host.innerHTML = "";
        this.host.appendChild(this.canvas);
      }
      this.ctx = this.canvas.getContext("2d", { alpha: true });
      this.progress = clamp(this.opts.initialProgress || 0, 0, 1);
      this.targetProgress = this.progress;
      this.time = 0;
      this.isVisible = true;
      this.destroyed = false;
      this.rafId = null;
      this.lastTs = performance.now();

      this.particles = Array.from({ length: 30 }, (_, i) => ({
        x: ((i * 73) % 100) / 100,
        y: ((i * 41) % 100) / 100,
        r: 1 + (i % 3) * 0.8,
        speed: 0.08 + (i % 5) * 0.03,
        phase: i * 0.7
      }));

      this.resize = this.resize.bind(this);
      this.tick = this.tick.bind(this);
      this.onVisChange = this.onVisChange.bind(this);

      this.resize();
      window.addEventListener("resize", this.resize, { passive: true });
      document.addEventListener("visibilitychange", this.onVisChange);

      if ("IntersectionObserver" in window && this.host) {
        this.io = new IntersectionObserver((entries) => {
          this.isVisible = entries[0] ? entries[0].isIntersecting : true;
          if (this.isVisible && !this.rafId && !this.destroyed) {
            this.lastTs = performance.now();
            this.rafId = requestAnimationFrame(this.tick);
          }
        }, { threshold: 0.02 });
        this.io.observe(this.host);
      }
      this.draw();
      this.rafId = requestAnimationFrame(this.tick);
    }

    resize() {
      if (!this.host || this.destroyed) return;
      const rect = this.host.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      this.w = Math.max(280, Math.round(rect.width || 600));
      this.h = Math.max(260, Math.round(rect.height || 440));
      this.canvas.width = this.w * dpr;
      this.canvas.height = this.h * dpr;
      if (this.ctx) this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.draw();
    }

    setProgress(p) {
      this.targetProgress = clamp(p, 0, 1);
    }

    onVisChange() {
      if (!document.hidden && this.isVisible && !this.rafId && !this.destroyed) {
        this.lastTs = performance.now();
        this.rafId = requestAnimationFrame(this.tick);
      }
    }

    tick(now) {
      if (this.destroyed || document.hidden || !this.isVisible) {
        this.rafId = null;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.004, (now - this.lastTs) / 1000));
      this.lastTs = now;
      this.time += dt;
      this.progress += (this.targetProgress - this.progress) * Math.min(1, dt * 10);
      this.draw();
      this.rafId = requestAnimationFrame(this.tick);
    }

    draw() {
      const ctx = this.ctx;
      if (!ctx || !this.w || !this.h) return;
      const w = this.w;
      const h = this.h;
      const p = this.progress;
      const cx = w * 0.5;
      const cy = h * 0.5;
      const minDim = Math.min(w, h);

      ctx.clearRect(0, 0, w, h);

      // Floating mineral / kiln dust particles intensifying around Stage 1 & Stage 3
      this.particles.forEach((pt, idx) => {
        const px = ((pt.x + Math.sin(this.time * pt.speed + pt.phase) * 0.03) * w);
        const py = ((pt.y - this.time * pt.speed * 0.2 + 10) % 1) * h;
        const alpha = (0.18 + 0.22 * Math.sin(this.time * 1.4 + idx)) * (0.55 + p * 0.45);
        ctx.fillStyle = idx % 2 === 0 ? `rgba(216, 199, 162, ${alpha})` : `rgba(214, 118, 68, ${alpha})`;
        ctx.beginPath();
        ctx.arc(px, py, pt.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Progressive Jharokha gold arch halo framing the craft transformation
      const archProgress = smoothstep(0.08, 0.94, p);
      const archW = minDim * 0.64;
      const archH = minDim * 0.78;
      const archLeft = cx - archW / 2;
      const archTop = cy - archH * 0.48;
      ctx.save();
      ctx.strokeStyle = `rgba(216, 199, 162, ${0.18 + archProgress * 0.48})`;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(archLeft, archTop + archH);
      ctx.lineTo(archLeft, archTop + archW * 0.5);
      ctx.arc(cx, archTop + archW * 0.5, archW * 0.5, Math.PI, 0, false);
      ctx.lineTo(archLeft + archW, archTop + archH);
      ctx.stroke();

      // Stage 2 rotating wheel cadence ring
      const wheelStrength = smoothstep(0.22, 0.30, p) * (1 - smoothstep(0.46, 0.54, p));
      if (wheelStrength > 0.02) {
        const spin = this.time * 2.4;
        ctx.setLineDash([]);
        ctx.strokeStyle = `rgba(184, 155, 99, ${0.42 * wheelStrength})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(cx, h * 0.84, minDim * 0.32, minDim * 0.055, 0, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 6; i++) {
          const a = spin + (i * Math.PI) / 3;
          ctx.fillStyle = `rgba(248, 245, 239, ${0.65 * wheelStrength})`;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * minDim * 0.28, h * 0.84 + Math.sin(a) * minDim * 0.045, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Stage 4 golden studio radiance
      const masterStrength = smoothstep(0.72, 0.96, p);
      if (masterStrength > 0.02) {
        const rad = ctx.createRadialGradient(cx, cy, 10, cx, cy, minDim * 0.5);
        rad.addColorStop(0, `rgba(216, 199, 162, ${0.24 * masterStrength})`);
        rad.addColorStop(1, "rgba(216, 199, 162, 0)");
        ctx.fillStyle = rad;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();
    }

    destroy() {
      this.destroyed = true;
      if (this.rafId) cancelAnimationFrame(this.rafId);
      window.removeEventListener("resize", this.resize);
      document.removeEventListener("visibilitychange", this.onVisChange);
      if (this.io) this.io.disconnect();
    }
  }

  window.TapyCraftEngine = CraftProcessEngine;
  window.TapyHeroParticles = HeroParticles;
})();

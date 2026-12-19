(function () {
  "use strict";

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * clamp(t, 0, 1);
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  class CraftProcessEngine {
    constructor(hostEl, options) {
      this.host = hostEl;
      this.opts = options || {};
      this.mode = this.opts.mode || "wheel"; // "wheel" | "loom"
      this.progress = clamp(this.opts.initialProgress || 0, 0, 1);
      this.targetProgress = this.progress;
      this.time = 0;
      this.isVisible = true;
      this.destroyed = false;
      this.rafId = null;
      this.lastTs = 0;

      this.canvas = document.createElement("canvas");
      this.canvas.className = "kk-craft-canvas";
      this.canvas.setAttribute("aria-hidden", "true");
      this.host.innerHTML = "";
      this.host.appendChild(this.canvas);
      this.ctx = this.canvas.getContext("2d", { alpha: true });

      this.particles = Array.from({ length: 34 }, (_, i) => ({
        x: ((i * 73) % 100) / 100,
        y: ((i * 41) % 100) / 100,
        r: 1 + (i % 3) * 0.85,
        speed: 0.08 + (i % 5) * 0.03,
        phase: i * 0.7
      }));

      this.resize = this.resize.bind(this);
      this.tick = this.tick.bind(this);
      this.onVisChange = this.onVisChange.bind(this);

      this.resize();
      window.addEventListener("resize", this.resize, { passive: true });
      document.addEventListener("visibilitychange", this.onVisChange);

      if ("IntersectionObserver" in window) {
        this.io = new IntersectionObserver(
          (entries) => {
            this.isVisible = entries[0] ? entries[0].isIntersecting : true;
            if (this.isVisible && !this.rafId && !this.destroyed) {
              this.lastTs = performance.now();
              this.rafId = requestAnimationFrame(this.tick);
            }
          },
          { threshold: 0.02 }
        );
        this.io.observe(this.host);
      }

      this.lastTs = performance.now();
      this.draw();
      this.rafId = requestAnimationFrame(this.tick);
    }

    resize() {
      if (!this.host || this.destroyed) return;
      const rect = this.host.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(280, Math.round(rect.width || 640));
      const h = Math.max(280, Math.round(rect.height || 520));
      this.w = w;
      this.h = h;
      this.dpr = dpr;
      this.canvas.width = w * dpr;
      this.canvas.height = h * dpr;
      this.canvas.style.width = w + "px";
      this.canvas.style.height = h + "px";
      if (this.ctx) {
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      this.draw();
    }

    setProgress(p) {
      this.targetProgress = clamp(p, 0, 1);
      if (this.opts.immediate) {
        this.progress = this.targetProgress;
        this.draw();
      }
    }

    setMode(mode) {
      this.mode = mode === "loom" ? "loom" : "wheel";
      this.draw();
    }

    onVisChange() {
      if (!document.hidden && this.isVisible && !this.rafId && !this.destroyed) {
        this.lastTs = performance.now();
        this.rafId = requestAnimationFrame(this.tick);
      }
    }

    tick(now) {
      if (this.destroyed) return;
      if (document.hidden || !this.isVisible) {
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
      const cy = h * 0.54;
      const minDim = Math.min(w, h);

      ctx.clearRect(0, 0, w, h);

      // Warm radial studio glow shifting from raw earth -> kiln amber -> luminous gallery
      const kilnGlow = smoothstep(0.55, 0.88, p) * (1 - smoothstep(0.9, 1.0, p) * 0.45);
      const grad = ctx.createRadialGradient(cx, cy - minDim * 0.04, minDim * 0.04, cx, cy, minDim * 0.62);
      grad.addColorStop(0, kilnGlow > 0.15 ? `rgba(214, 118, 68, ${0.24 + kilnGlow * 0.25})` : "rgba(184, 155, 99, 0.22)");
      grad.addColorStop(0.55, "rgba(37, 61, 53, 0.12)");
      grad.addColorStop(1, "rgba(28, 27, 25, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Floating mineral / cotton dust particles
      this.particles.forEach((pt, idx) => {
        const px = ((pt.x + Math.sin(this.time * pt.speed + pt.phase) * 0.03) * w);
        const py = ((pt.y - this.time * pt.speed * 0.18 + 10) % 1) * h;
        const alpha = (0.14 + 0.18 * Math.sin(this.time * 1.4 + idx)) * (0.5 + p * 0.5);
        ctx.fillStyle = idx % 2 === 0 ? `rgba(216, 199, 162, ${alpha})` : `rgba(184, 92, 56, ${alpha})`;
        ctx.beginPath();
        ctx.arc(px, py, pt.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Outer Jharokha gold arch frame that draws progressively
      const archProgress = smoothstep(0.05, 0.92, p);
      const archW = minDim * 0.58;
      const archH = minDim * 0.72;
      const archLeft = cx - archW / 2;
      const archTop = cy - archH * 0.52;
      ctx.save();
      ctx.strokeStyle = `rgba(184, 155, 99, ${0.24 + archProgress * 0.5})`;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(archLeft, archTop + archH);
      ctx.lineTo(archLeft, archTop + archW * 0.5);
      ctx.arc(cx, archTop + archW * 0.5, archW * 0.5, Math.PI, 0, false);
      ctx.lineTo(archLeft + archW, archTop + archH);
      ctx.stroke();
      ctx.restore();

      if (this.mode === "loom") {
        this.drawLoomSequence(ctx, cx, cy, minDim, p);
      } else {
        this.drawWheelSequence(ctx, cx, cy, minDim, p);
      }
    }

    drawWheelSequence(ctx, cx, cy, minDim, p) {
      const baseY = cy + minDim * 0.25;
      const wheelRx = minDim * 0.26;
      const wheelRy = minDim * 0.052;
      const spinAngle = this.time * (0.6 + smoothstep(0.12, 0.72, p) * 3.4);

      // 1. Potter's stone wheel disc & spinning spokes
      ctx.save();
      ctx.fillStyle = "#2E2C29";
      ctx.strokeStyle = "rgba(216, 199, 162, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 12, wheelRx, wheelRy, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#3E3A35";
      ctx.beginPath();
      ctx.ellipse(cx, baseY, wheelRx * 0.96, wheelRy * 0.88, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rotating spoke tick marks
      for (let i = 0; i < 8; i++) {
        const a = spinAngle + (i * Math.PI) / 4;
        const sx = cx + Math.cos(a) * wheelRx * 0.76;
        const sy = baseY + Math.sin(a) * wheelRy * 0.7;
        ctx.fillStyle = i % 2 === 0 ? "rgba(184, 155, 99, 0.72)" : "rgba(248, 245, 239, 0.35)";
        ctx.beginPath();
        ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 2. Progressive clay form interpolation: raw mound -> tall cylinder -> classic Bhujodi surahi
      const riseT = smoothstep(0.08, 0.42, p);
      const shapeT = smoothstep(0.32, 0.68, p);
      const slipT = smoothstep(0.62, 0.84, p);
      const finishT = smoothstep(0.8, 1.0, p);

      const hScale = lerp(0.28, 1.0, riseT);
      const potH = minDim * 0.44 * hScale;
      const topY = baseY - potH;
      const bellyY = baseY - potH * lerp(0.38, 0.44, shapeT);
      const shoulderY = baseY - potH * lerp(0.7, 0.74, shapeT);

      const footW = minDim * lerp(0.11, 0.068, shapeT);
      const bellyW = minDim * lerp(0.125, 0.165, shapeT);
      const neckW = minDim * lerp(0.09, 0.044, shapeT);
      const rimW = minDim * lerp(0.095, 0.064, shapeT);

      // Clay gradient shifts from wet river silt (#8C6552) to kiln-fired terracotta (#C9653D)
      const rCol = Math.round(lerp(142, 194, finishT * 0.8 + kilnBoost(p) * 0.2));
      const gCol = Math.round(lerp(108, 96, finishT));
      const bCol = Math.round(lerp(88, 60, finishT));

      const clayGrad = ctx.createLinearGradient(cx - bellyW, topY, cx + bellyW, baseY);
      clayGrad.addColorStop(0, `rgb(${rCol - 28}, ${gCol - 22}, ${bCol - 18})`);
      clayGrad.addColorStop(0.36, `rgb(${Math.min(255, rCol + 26)}, ${Math.min(255, gCol + 18)}, ${Math.min(255, bCol + 14)})`);
      clayGrad.addColorStop(0.72, `rgb(${rCol}, ${gCol}, ${bCol})`);
      clayGrad.addColorStop(1, `rgb(${rCol - 38}, ${gCol - 28}, ${bCol - 22})`);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - footW, baseY);
      ctx.bezierCurveTo(cx - bellyW * 1.04, bellyY + potH * 0.14, cx - bellyW, bellyY, cx - bellyW * 0.96, bellyY - potH * 0.06);
      ctx.bezierCurveTo(cx - bellyW * 0.82, shoulderY + potH * 0.08, cx - neckW, shoulderY, cx - neckW, topY + potH * 0.08);
      ctx.quadraticCurveTo(cx - rimW, topY + potH * 0.02, cx - rimW, topY);
      ctx.lineTo(cx + rimW, topY);
      ctx.quadraticCurveTo(cx + rimW, topY + potH * 0.02, cx + neckW, topY + potH * 0.08);
      ctx.bezierCurveTo(cx + neckW, shoulderY, cx + bellyW * 0.82, shoulderY + potH * 0.08, cx + bellyW * 0.96, bellyY - potH * 0.06);
      ctx.bezierCurveTo(cx + bellyW, bellyY, cx + bellyW * 1.04, bellyY + potH * 0.14, cx + footW, baseY);
      ctx.closePath();
      ctx.fillStyle = clayGrad;
      ctx.fill();

      // Subtle rim ellipse for 3D depth
      ctx.fillStyle = `rgb(${rCol - 44}, ${gCol - 34}, ${bCol - 26})`;
      ctx.beginPath();
      ctx.ellipse(cx, topY, rimW * 0.94, Math.max(3, rimW * 0.18), 0, 0, Math.PI * 2);
      ctx.fill();

      // 3. White geru mineral slip bands drawn onto shoulder/belly
      if (slipT > 0.02) {
        ctx.clip(); // clip bands neatly inside vessel silhouette!
        ctx.strokeStyle = `rgba(248, 245, 239, ${0.85 * slipT})`;
        ctx.lineCap = "round";

        [
          { y: shoulderY + potH * 0.04, w: 3, off: 0.0 },
          { y: shoulderY + potH * 0.08, w: 1.8, off: 0.12 },
          { y: bellyY - potH * 0.05, w: 3.5, off: 0.2 },
          { y: bellyY, w: 2, off: 0.3 }
        ].forEach((band) => {
          const drawPct = smoothstep(band.off, Math.min(1, band.off + 0.65), slipT);
          if (drawPct <= 0) return;
          ctx.lineWidth = band.w;
          ctx.beginPath();
          const startX = cx - bellyW;
          const endX = lerp(startX, cx + bellyW, drawPct);
          ctx.moveTo(startX, band.y);
          ctx.quadraticCurveTo(cx, band.y + 12, endX, band.y);
          ctx.stroke();
        });
      }
      ctx.restore();

      // 4. Kiln ember sparks during firing stage (0.65 -> 0.92)
      const emberStrength = smoothstep(0.62, 0.78, p) * (1 - smoothstep(0.86, 0.98, p));
      if (emberStrength > 0.02) {
        for (let i = 0; i < 14; i++) {
          const angle = (i / 14) * Math.PI * 2 + this.time * 0.9;
          const dist = minDim * (0.18 + ((i * 19) % 10) * 0.016);
          const ex = cx + Math.cos(angle) * dist;
          const ey = cy + Math.sin(angle) * dist * 0.6 - ((this.time * 28 + i * 17) % 45);
          ctx.fillStyle = `rgba(255, 168, 88, ${0.7 * emberStrength})`;
          ctx.beginPath();
          ctx.arc(ex, ey, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    drawLoomSequence(ctx, cx, cy, minDim, p) {
      const frameW = minDim * 0.56;
      const frameH = minDim * 0.54;
      const left = cx - frameW / 2;
      const top = cy - frameH / 2;

      // Wooden loom frame beams
      ctx.save();
      ctx.fillStyle = "#5C3A28";
      ctx.fillRect(left - 12, top - 12, frameW + 24, 12);
      ctx.fillRect(left - 12, top + frameH, frameW + 24, 12);
      ctx.fillRect(left - 12, top - 12, 10, frameH + 24);
      ctx.fillRect(left + frameW + 2, top - 12, 10, frameH + 24);

      // Vertical warp threads appearing 0 -> 0.25
      const warpT = smoothstep(0.02, 0.28, p);
      const warpCount = 24;
      for (let i = 0; i < warpCount; i++) {
        const x = left + ((i + 0.5) / warpCount) * frameW;
        const threadLen = frameH * clamp(warpT * 1.3 - (i / warpCount) * 0.25, 0, 1);
        ctx.strokeStyle = i % 4 === 0 ? "rgba(184, 155, 99, 0.85)" : "rgba(248, 245, 239, 0.55)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.lineTo(x, top + threadLen);
        ctx.stroke();
      }

      // Horizontal weft rows weaving up from bottom (0.2 -> 0.95)
      const weaveT = smoothstep(0.2, 0.95, p);
      const totalRows = 30;
      const activeRows = Math.floor(weaveT * totalRows);
      for (let r = 0; r < activeRows; r++) {
        const y = top + frameH - ((r + 0.5) / totalRows) * frameH;
        const isBorder = r < 5 || r >= totalRows - 5;
        const isIndigo = r >= 11 && r <= 18;
        ctx.strokeStyle = isBorder ? "#B85C38" : isIndigo ? "#2F7C74" : "#EFE7DA";
        ctx.lineWidth = (frameH / totalRows) * 0.78;
        ctx.beginPath();
        ctx.moveTo(left + 2, y);
        ctx.lineTo(left + frameW - 2, y);
        ctx.stroke();

        // Temple border diamond motifs
        if (isBorder && r % 2 === 0) {
          ctx.fillStyle = "#B89B63";
          for (let k = 1; k < 10; k++) {
            const mx = left + (k / 10) * frameW;
            ctx.beginPath();
            ctx.moveTo(mx, y - 4);
            ctx.lineTo(mx + 5, y);
            ctx.lineTo(mx, y + 4);
            ctx.lineTo(mx - 5, y);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      // Moving wooden shuttle oscillating cleanly with progress
      if (weaveT > 0.02 && weaveT < 0.98) {
        const shuttleY = top + frameH - weaveT * frameH;
        const shuttleX = cx + Math.sin(weaveT * Math.PI * 16) * (frameW * 0.42);
        ctx.fillStyle = "#B89B63";
        ctx.beginPath();
        ctx.ellipse(shuttleX, shuttleY, 24, 7, 0, 0, Math.PI * 2);
        ctx.fill();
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

  function kilnBoost(p) {
    return smoothstep(0.6, 0.85, p);
  }

  window.TapyCraftEngine = CraftProcessEngine;
})();

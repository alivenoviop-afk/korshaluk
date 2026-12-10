// Blizzard transition: a snowstorm sweeps across the screen — wind-driven snow
// whitens everything out, then the storm passes and the page is revealed.
// Used as a timed click wipe (BlizzardWipe) and a scroll-driven divider (BlizzardFX).
(function () {
  "use strict";

  function rng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 43758.5453 % 1;
    };
  }

  function build(w, h, seed) {
    const r = rng(seed * 7919 + 31);
    const flakes = [];
    const n = Math.round((w * h) / 2600);
    for (let i = 0; i < n; i++) {
      flakes.push({
        x: r() * (w + 400) - 200,
        y: r() * h,
        z: 0.35 + r() * 1.3,          // depth: size + speed
        sw: 0.5 + r() * 2,            // sway freq
        ph: r() * 6.28
      });
    }
    // wind streaks
    const streaks = [];
    for (let i = 0; i < 26; i++) {
      streaks.push({ y: r() * h, len: 120 + r() * 260, sp: 500 + r() * 900, ph: r() * 6.28 });
    }
    return { w: w, h: h, flakes: flakes, streaks: streaks };
  }

  // cover 0..1 = storm intensity
  function draw(ctx, w, h, t, cover, fx) {
    if (!fx) return;
    // whitening fog grows with the storm
    if (cover > 0.02) {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "rgba(244,250,255," + (cover * 0.97).toFixed(3) + ")");
      g.addColorStop(1, "rgba(225,238,250," + (cover * 0.94).toFixed(3) + ")");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }

    const wind = 1 + cover * 2.4;      // storm speed multiplier
    const dirX = 1, dirY = 0.34;       // slant of the wind

    // long wind streaks (only during the storm)
    if (cover > 0.15) {
      ctx.strokeStyle = "rgba(255,255,255," + (cover * 0.55).toFixed(3) + ")";
      ctx.lineCap = "round";
      for (const s of fx.streaks) {
        const span = w + 500;
        const x = ((s.x0 || 0) + t * s.sp * wind) % span - 250;
        const y = (s.y + t * s.sp * wind * dirY) % (h + 100) - 50;
        ctx.lineWidth = 1 + s.ph % 1.5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - s.len * dirX, y - s.len * dirY);
        ctx.stroke();
      }
    }

    // the snow itself
    const speed = (1 + cover * 3) ;
    for (const f of fx.flakes) {
      f.y += (60 + f.z * 160) * 0.016 * speed;
      f.x += (90 * f.z * wind + Math.sin(t * f.sw + f.ph) * 20) * 0.016;
      if (f.y > h + 20) { f.y = -20; f.x = Math.random() * (fx.w + 400) - 200; }
      if (f.x > w + 200) f.x = -200;
      const a = (0.25 + f.z * 0.4) * (0.5 + cover * 0.5);
      ctx.fillStyle = "rgba(255,255,255," + a.toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.z * 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const ease = (c) => c * c * (3 - 2 * c);

  // ---- timed wipe for clicks ----
  function BlizzardWipe() {
    this.active = false;
    this.canvas = document.createElement("canvas");
    this.canvas.className = "wipe";
    this.canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(this.canvas);
    this.ctx = this.canvas.getContext("2d");
    this._resize();
    window.addEventListener("resize", () => { if (!this.active) this._resize(); }, { passive: true });
  }

  BlizzardWipe.prototype._resize = function () {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  BlizzardWipe.prototype.run = function (onCovered) {
    if (this.active) return;
    this.active = true;
    this._resize();
    this.canvas.classList.add("on");
    document.body.classList.add("wiping");
    const fx = build(this.w, this.h, (Math.random() * 9999) | 0);
    const start = performance.now();
    const buildMs = 1700;   // storm rises to full white
    const holdMs = 450;     // whiteout (scroll happens here)
    const passMs = 1200;    // storm passes
    let covered = false;

    const step = (now) => {
      const el = now - start;
      let cover;
      if (el < buildMs) cover = ease(el / buildMs);
      else if (el < buildMs + holdMs) cover = 1;
      else cover = 1 - ease(Math.min(1, (el - buildMs - holdMs) / passMs));

      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);
      draw(ctx, this.w, this.h, now / 1000, cover, fx);

      if (!covered && el >= buildMs) {
        covered = true;
        try { onCovered && onCovered(); } catch (e) { /* ignore */ }
      }

      if (el < buildMs + holdMs + passMs) {
        requestAnimationFrame(step);
      } else {
        this.active = false;
        this.canvas.classList.remove("on");
        document.body.classList.remove("wiping");
        ctx.clearRect(0, 0, this.w, this.h);
      }
    };
    requestAnimationFrame(step);
  };

  window.BlizzardFX = { build: build, draw: draw };
  window.BlizzardWipe = BlizzardWipe;
})();

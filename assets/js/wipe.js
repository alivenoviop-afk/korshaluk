// Plow-wipe transition: a truck drives across the screen pushing a snow wave that
// covers the page; at full cover we scroll to the target, then the wave recedes.
(function () {
  "use strict";
  const TAU = Math.PI * 2;

  function PlowWipe() {
    this.active = false;
    this.canvas = document.createElement("canvas");
    this.canvas.className = "wipe";
    this.canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(this.canvas);
    this.ctx = this.canvas.getContext("2d");
    this._resize();
    window.addEventListener("resize", () => this._resize(), { passive: true });
    this.flakes = [];
    for (let i = 0; i < 90; i++) {
      this.flakes.push({ x: Math.random(), y: Math.random(), z: 0.4 + Math.random() });
    }
  }

  PlowWipe.prototype._resize = function () {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  // onCovered: called once, at the moment the screen is fully covered.
  PlowWipe.prototype.run = function (onCovered) {
    if (this.active) return;
    this.active = true;
    this.canvas.classList.add("on");
    document.body.classList.add("wiping");
    const start = performance.now();
    const coverMs = 1900;   // truck crosses + snow covers (slow, cinematic)
    const holdMs = 550;     // fully covered (scroll happens here)
    const recedeMs = 1400;  // wave pulls back
    let covered = false;

    const step = (now) => {
      const el = now - start;
      const ctx = this.ctx, w = this.w, h = this.h;
      ctx.clearRect(0, 0, w, h);

      // snow cover amount 0..1
      let cover;
      if (el < coverMs) cover = el / coverMs;
      else if (el < coverMs + holdMs) cover = 1;
      else cover = 1 - Math.min(1, (el - coverMs - holdMs) / recedeMs);

      const t = now / 1000;
      const groundY = h * 0.78;

      // ---- background behind the wave (dimmed page glimpse)
      ctx.fillStyle = "rgba(6,14,22," + (0.55 * cover).toFixed(3) + ")";
      ctx.fillRect(0, 0, w, h);

      // ---- the snow cover: a big bank rising from the bottom with a moving crest
      const bankH = cover * h * 1.25;
      if (bankH > 1) {
        const g = ctx.createLinearGradient(0, h - bankH, 0, h);
        g.addColorStop(0, "#ffffff");
        g.addColorStop(0.4, "#eef5fa");
        g.addColorStop(1, "#c9d8e5");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, h - bankH * 0.86);
        for (let x = 0; x <= w; x += 26) {
          const crest = Math.sin(x * 0.012 + t * 5) * 16 + Math.sin(x * 0.03 - t * 3) * 8;
          ctx.lineTo(x, h - bankH * (0.9 + 0.06 * Math.sin(x * 0.006 + t * 2)) + crest * (1 - cover * 0.5));
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
        // blue shading in the bank
        ctx.fillStyle = "rgba(140,175,205,.25)";
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, h - bankH * 0.5);
        for (let x = 0; x <= w; x += 40) {
          ctx.lineTo(x, h - bankH * 0.5 + Math.sin(x * 0.01 + t * 4) * 20);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
      }

      // ---- the truck plowing across, riding on top of the growing bank
      const truckPhase = Math.min(1, el / (coverMs + 200));
      const tx = -0.35 * w + truckPhase * (w * 1.75);
      const scale = Math.max(0.5, Math.min(1.05, w / 1500));
      const ty = Math.min(h * 0.94, h - bankH * 0.82 + 40);
      if (truckPhase < 1.02) {
        // spray at the blade
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = "rgba(244,250,255,.9)";
          ctx.beginPath();
          ctx.arc(tx + 330 * scale + Math.random() * 50,
            ty - Math.random() * 90 * scale,
            (4 + Math.random() * 12) * scale, 0, TAU);
          ctx.fill();
        }
        window.drawPlowTruck(ctx, { x: tx, y: ty, scale: scale, wheelAng: el * 0.02, t: t });
      }

      // ---- falling snow over everything while transitioning
      ctx.fillStyle = "rgba(240,248,255,.85)";
      for (const f of this.flakes) {
        const fx = ((f.x + t * 0.05 * f.z) % 1) * w;
        const fy = ((f.y + t * 0.12 * f.z) % 1) * h;
        ctx.globalAlpha = 0.3 + f.z * 0.4;
        ctx.beginPath();
        ctx.arc(fx, fy, f.z * 2.6, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (!covered && el >= coverMs) {
        covered = true;
        try { onCovered && onCovered(); } catch (e) { /* ignore */ }
      }

      if (el < coverMs + holdMs + recedeMs) {
        requestAnimationFrame(step);
      } else {
        this.active = false;
        this.canvas.classList.remove("on");
        document.body.classList.remove("wiping");
        ctx.clearRect(0, 0, w, h);
      }
    };
    requestAnimationFrame(step);
  };

  window.PlowWipe = PlowWipe;
})();

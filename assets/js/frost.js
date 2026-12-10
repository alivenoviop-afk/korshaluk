// Frost transition: ice crystals grow from the screen edges and freeze it over.
// Used as a timed click wipe (FrostWipe) and as a scroll-driven divider (FrostFX).
(function () {
  "use strict";

  function rng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // fractal frost branches starting at every edge
  function build(w, h, seed) {
    const r = rng(seed * 7919 + 7);
    const branches = [];
    const total = Math.max(26, Math.round((w + h) / 34));
    for (let i = 0; i < total; i++) {
      const e = i % 4;
      let x, y, ang;
      const t = r();
      if (e === 0) { x = t * w; y = -8; ang = Math.PI / 2 + (r() - 0.5) * 1.1; }
      else if (e === 1) { x = w + 8; y = t * h; ang = Math.PI + (r() - 0.5) * 1.1; }
      else if (e === 2) { x = t * w; y = h + 8; ang = -Math.PI / 2 + (r() - 0.5) * 1.1; }
      else { x = -8; y = t * h; ang = (r() - 0.5) * 1.1; }

      const all = [];
      let cum = 0;
      let cx = x, cy = y, ca = ang;
      let len = 18 + r() * 26;
      const steps = 12 + ((r() * 10) | 0);
      for (let s = 0; s < steps; s++) {
        ca += (r() - 0.5) * 0.5;
        const nx = cx + Math.cos(ca) * len;
        const ny = cy + Math.sin(ca) * len;
        all.push({ x1: cx, y1: cy, x2: nx, y2: ny, c: cum, w: Math.max(1, 4.5 - s * 0.22) });
        cum += len;
        cx = nx; cy = ny;
        len *= 0.94;
        // side twigs
        if (r() < 0.6 && s > 1) {
          let ta = ca + (r() < 0.5 ? 1 : -1) * (0.5 + r() * 0.6);
          let tx = cx - Math.cos(ca) * len, ty = cy - Math.sin(ca) * len;
          let tl = len * (0.55 + r() * 0.4);
          let tcum = cum - len + 3;
          for (let k = 0; k < 4 + ((r() * 3) | 0); k++) {
            ta += (r() - 0.5) * 0.4;
            const nx2 = tx + Math.cos(ta) * tl;
            const ny2 = ty + Math.sin(ta) * tl;
            all.push({ x1: tx, y1: ty, x2: nx2, y2: ny2, c: tcum, w: Math.max(0.8, 2.2 - k * 0.35) });
            tcum += tl;
            tx = nx2; ty = ny2; tl *= 0.8;
          }
        }
      }
      // normalize growth progress to 0..1
      let maxC = 1;
      for (const s of all) if (s.c > maxC) maxC = s.c;
      for (const s of all) s.c = s.c / maxC;
      branches.push({ segs: all });
    }
    // twinkling sparkle spots
    const sparks = [];
    for (let i = 0; i < 14; i++) sparks.push({ x: r() * w, y: r() * h, ph: r() * 6.28 });
    return { w: w, h: h, branches: branches, sparks: sparks };
  }

  function draw(ctx, w, h, t, cover, fx) {
    if (cover <= 0.01 || !fx) return;
    // icy veil — the page freezes over
    const g = ctx.createLinearGradient(0, 0, w * 0.7, h);
    g.addColorStop(0, "rgba(214,235,252," + (cover * 0.96).toFixed(3) + ")");
    g.addColorStop(0.5, "rgba(238,248,255," + (cover * 0.98).toFixed(3) + ")");
    g.addColorStop(1, "rgba(203,227,250," + (cover * 0.96).toFixed(3) + ")");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // crystals growing from the edges
    const show = Math.min(1, cover * 2.2);
    ctx.lineCap = "round";
    for (const b of fx.branches) {
      for (const s of b.segs) {
        if (s.c > cover) continue;
        const nearTip = s.c > cover - 0.08;
        ctx.strokeStyle = nearTip
          ? "rgba(255,255,255," + (0.95 * show).toFixed(3) + ")"
          : "rgba(240,250,255," + (0.5 * show).toFixed(3) + ")";
        ctx.lineWidth = s.w;
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
        ctx.stroke();
      }
    }

    // sparkles on the ice
    for (const sp of fx.sparks) {
      const a = (Math.sin(t * 3 + sp.ph) * 0.5 + 0.5) * cover;
      if (a < 0.05) continue;
      ctx.strokeStyle = "rgba(255,255,255," + a.toFixed(3) + ")";
      ctx.lineWidth = 1.5;
      const r = 4 + a * 5;
      ctx.beginPath();
      ctx.moveTo(sp.x - r, sp.y); ctx.lineTo(sp.x + r, sp.y);
      ctx.moveTo(sp.x, sp.y - r); ctx.lineTo(sp.x, sp.y + r);
      ctx.stroke();
    }
  }

  const ease = (c) => c * c * (3 - 2 * c);

  // ---- timed wipe for clicks ----
  function FrostWipe() {
    this.active = false;
    this.canvas = document.createElement("canvas");
    this.canvas.className = "wipe";
    this.canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(this.canvas);
    this.ctx = this.canvas.getContext("2d");
    this._resize();
    window.addEventListener("resize", () => { if (!this.active) this._resize(); }, { passive: true });
  }

  FrostWipe.prototype._resize = function () {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  FrostWipe.prototype.run = function (onCovered) {
    if (this.active) return;
    this.active = true;
    this._resize();
    this.canvas.classList.add("on");
    document.body.classList.add("wiping");
    const fx = build(this.w, this.h, (Math.random() * 9999) | 0);
    const start = performance.now();
    const coverMs = 1900;   // frost creeps in
    const holdMs = 450;     // fully frozen (scroll happens here)
    const meltMs = 1200;    // thaw → page revealed
    let covered = false;

    const step = (now) => {
      const el = now - start;
      let cover;
      if (el < coverMs) cover = ease(el / coverMs);
      else if (el < coverMs + holdMs) cover = 1;
      else cover = 1 - ease(Math.min(1, (el - coverMs - holdMs) / meltMs));

      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);
      draw(ctx, this.w, this.h, now / 1000, cover, fx);

      if (!covered && el >= coverMs) {
        covered = true;
        try { onCovered && onCovered(); } catch (e) { /* ignore */ }
      }

      if (el < coverMs + holdMs + meltMs) {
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

  window.FrostFX = { build: build, draw: draw };
  window.FrostWipe = FrostWipe;
})();

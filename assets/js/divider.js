// Page divider: a full-screen "between pages" scene. Snow accumulates as you scroll,
// a plow truck drives across clearing it, then the next page title rises.
// Root markup: <div class="divider" data-divider data-variant="night|dawn|dusk">
(function () {
  "use strict";
  const TAU = Math.PI * 2;

  const PALETTES = {
    night: { sky1: "#08111d", sky2: "#1d3a52", glow: "rgba(140,200,255,.16)", tree: "#0a161d" },
    dawn:  { sky1: "#0d1626", sky2: "#41607a", glow: "rgba(255,214,170,.20)", tree: "#0d1a22" },
    dusk:  { sky1: "#120e1e", sky2: "#4d3a58", glow: "rgba(255,180,160,.18)", tree: "#120d1a" },
    map:   { map: true },
    frost: { frost: true },
    blizzard: { blizzard: true }
  };

  function Divider(root, index) {
    this.root = root;
    this.index = index;
    this.canvas = root.querySelector("canvas");
    this.titleEl = root.querySelector(".divider-title");
    this.depthEl = root.querySelector("[data-d-depth]");
    this.noEl = root.querySelector("[data-d-no]");
    if (!this.canvas || !this.canvas.getContext) { this.ok = false; return; }
    this.ok = true;
    this.ctx = this.canvas.getContext("2d");
    this.p = 0;
    this.t = 0;
    this.palette = PALETTES[root.getAttribute("data-variant")] || PALETTES.night;
    this._resize();
    this._seed();
    window.addEventListener("resize", () => { this._resize(); this._seed(); }, { passive: true });
    this._loop = this._loop.bind(this);
    this.raf = requestAnimationFrame(this._loop);
  }

  Divider.prototype._resize = function () {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = this.canvas.clientWidth || window.innerWidth;
    this.h = this.canvas.clientHeight || window.innerHeight;
    this.canvas.width = Math.max(2, Math.floor(this.w * dpr));
    this.canvas.height = Math.max(2, Math.floor(this.h * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  Divider.prototype._seed = function () {
    if (this.palette.map) {
      this.map = window.KorshalukMap ? window.KorshalukMap.build(this.w, this.h, 500 + this.index * 37) : null;
      this.flakes = [];
      return;
    }
    if (this.palette.frost) {
      this.fx = window.FrostFX ? window.FrostFX.build(this.w, this.h, 500 + this.index * 37) : null;
      return;
    }
    if (this.palette.blizzard) {
      this.fx = window.BlizzardFX ? window.BlizzardFX.build(this.w, this.h, 500 + this.index * 37) : null;
      return;
    }
    const rnd = (n) => {
      const x = Math.sin(n * 127.1 + this.index * 311.7) * 43758.5453;
      return x - Math.floor(x);
    };
    // snow piles along the road
    this.piles = [];
    const n = Math.max(7, Math.round(this.w / 130));
    for (let i = 0; i < n; i++) {
      this.piles.push({
        x: (i + 0.5) * (this.w / n) + (rnd(i) - 0.5) * 40,
        w: 80 + rnd(i + 50) * 70,
        maxH: 70 + rnd(i + 90) * 90,
        h: 0
      });
    }
    // treeline silhouettes
    this.trees = [];
    for (let i = 0; i < 60; i++) {
      this.trees.push({ x: rnd(i + 200) * (this.w + 200), h: 30 + rnd(i + 300) * 70 });
    }
    // falling snow
    this.flakes = [];
    const count = Math.round((this.w * this.h) / 9000);
    for (let i = 0; i < count; i++) {
      this.flakes.push({
        x: Math.random() * this.w,
        y: Math.random() * this.h,
        z: 0.3 + Math.random() * 1.2,
        ph: Math.random() * TAU
      });
    }
  };

  Divider.prototype.setProgress = function (p) {
    this.p = Math.max(0, Math.min(1, p));
  };

  Divider.prototype._draw = function (ctx, w, h, t, p) {
    // map variant: plows sweep the white street grid to black as you scroll
    if (this.palette.map && this.map && window.KorshalukMap) {
      const sw = window.KorshalukMap.sweepsFor(this.map, Math.min(1, p * 1.25));
      window.KorshalukMap.draw(ctx, w, h, this.map, { t: t, widen: 0, sv: sw.sv, sh: sw.sh });
      let cleared = 0, total = sw.sv.length + sw.sh.length;
      for (const v of sw.sv) cleared += v;
      for (const v of sw.sh) cleared += v;
      return { truckX: 2, depth: total ? (cleared / total) * 100 : 0, grow: 1, pct: true };
    }
    // frost variant: crystals freeze the screen as you scroll
    if (this.palette.frost && this.fx && window.FrostFX) {
      const cover = Math.min(1, p * 1.3);
      window.FrostFX.draw(ctx, w, h, t, cover, this.fx);
      return { truckX: 2, depth: cover * 100, grow: 1, pct: true };
    }
    // blizzard variant: the storm whitens everything out as you scroll
    if (this.palette.blizzard && this.fx && window.BlizzardFX) {
      const cover = Math.min(1, p * 1.3);
      window.BlizzardFX.draw(ctx, w, h, t, cover, this.fx);
      return { truckX: 2, depth: cover * 100, grow: 1, pct: true };
    }
    const pal = this.palette;
    const horizon = h * 0.44;
    const roadTop = h * 0.66;
    const roadBottom = h * 0.88;

    // sky
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, pal.sky1);
    sky.addColorStop(1, pal.sky2);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizon + 2);
    const glow = ctx.createRadialGradient(w * 0.7, horizon * 0.5, 0, w * 0.7, horizon * 0.5, w * 0.4);
    glow.addColorStop(0, pal.glow);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, horizon);

    // far ridge
    ctx.fillStyle = "rgba(20,34,48,.9)";
    ctx.beginPath();
    ctx.moveTo(-20, horizon + 4);
    for (let x = -20; x <= w + 20; x += 30) {
      const y = horizon - 40 - 34 * Math.sin(x * 0.006 + this.index) - 20 * Math.sin(x * 0.017 + 2);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w + 20, horizon + 4);
    ctx.closePath();
    ctx.fill();

    // treeline
    ctx.fillStyle = pal.tree;
    for (const tr of this.trees) {
      const x = ((tr.x - t * 8) % (w + 200) + w + 200) % (w + 200) - 100;
      ctx.beginPath();
      ctx.moveTo(x, horizon + 6);
      ctx.lineTo(x + tr.h * 0.3, horizon - tr.h);
      ctx.lineTo(x + tr.h * 0.6, horizon + 6);
      ctx.closePath();
      ctx.fill();
      // snow caps
      ctx.fillStyle = "rgba(225,238,248,.7)";
      ctx.beginPath();
      ctx.moveTo(x + tr.h * 0.3, horizon - tr.h);
      ctx.lineTo(x + tr.h * 0.4, horizon - tr.h * 0.6);
      ctx.lineTo(x + tr.h * 0.2, horizon - tr.h * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = pal.tree;
    }

    // snowfield
    const field = ctx.createLinearGradient(0, horizon, 0, h);
    field.addColorStop(0, "#c9d8e5");
    field.addColorStop(0.5, "#e8f0f7");
    field.addColorStop(1, "#f6fafd");
    ctx.fillStyle = field;
    ctx.fillRect(0, horizon, w, h - horizon);

    // road
    const rg = ctx.createLinearGradient(0, roadTop, 0, roadBottom);
    rg.addColorStop(0, "#93a6b6");
    rg.addColorStop(1, "#71869a");
    ctx.fillStyle = rg;
    ctx.fillRect(0, roadTop, w, roadBottom - roadTop);
    // lane dashes
    ctx.strokeStyle = "rgba(240,220,120,.55)";
    ctx.lineWidth = 5;
    ctx.setLineDash([54, 40]);
    ctx.lineDashOffset = -t * 60;
    ctx.beginPath();
    ctx.moveTo(0, (roadTop + roadBottom) / 2);
    ctx.lineTo(w, (roadTop + roadBottom) / 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // snow crust on road edges
    ctx.fillStyle = "rgba(240,247,252,.9)";
    ctx.fillRect(0, roadTop - 8, w, 12);
    ctx.fillRect(0, roadBottom - 4, w, 14);

    // ---- truck phase: crosses during p 0.30 → 0.92
    const tp = (p - 0.30) / 0.62;
    const truckX = -0.5 + Math.max(0, Math.min(1.35, tp)) * 1.9;   // fraction of width
    const scale = Math.max(0.5, Math.min(0.95, w / 1500));

    // piles: grow until the truck reaches them
    const grow = Math.min(1, p / 0.42);
    let depth = 0;
    for (const pl of this.piles) {
      const frac = pl.x / w;
      const target = grow * pl.maxH * (frac > 0.06 ? 1 : 0.4);
      const cleared = frac <= truckX;
      const goal = cleared ? 0 : target;
      pl.h += (goal - pl.h) * 0.09;
      if (pl.h < 1.5) continue;
      if (frac > truckX) depth = Math.max(depth, pl.h);
      const halfW = pl.w / 2;
      const gy = roadTop + 6;
      const pg = ctx.createLinearGradient(0, gy - pl.h, 0, gy);
      pg.addColorStop(0, "#ffffff");
      pg.addColorStop(1, "#c4d5e3");
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.moveTo(pl.x - halfW, gy);
      ctx.quadraticCurveTo(pl.x - halfW * 0.5, gy - pl.h * 1.2, pl.x, gy - pl.h);
      ctx.quadraticCurveTo(pl.x + halfW * 0.5, gy - pl.h * 1.2, pl.x + halfW, gy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(125,155,182,.32)";
      ctx.beginPath();
      ctx.moveTo(pl.x, gy);
      ctx.quadraticCurveTo(pl.x + halfW * 0.5, gy - pl.h * 1.2, pl.x + halfW, gy);
      ctx.closePath();
      ctx.fill();
    }

    // snow spray + truck
    if (tp > -0.05 && tp < 1.35) {
      const tx = truckX * w;
      const ty = roadBottom - 14;
      if (tp > 0 && tp < 1 && Math.random() < 0.7) {
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = "rgba(244,250,255,.9)";
          ctx.beginPath();
          ctx.arc(tx + 330 * scale + Math.random() * 55,
            ty - Math.random() * 95 * scale,
            (4 + Math.random() * 13) * scale, 0, TAU);
          ctx.fill();
        }
      }
      // headlight beam at dusk/night
      if (this.palette !== PALETTES.dawn) {
        const beam = ctx.createLinearGradient(tx + 300 * scale, ty, tx + 800 * scale, ty);
        beam.addColorStop(0, "rgba(255,240,200,.16)");
        beam.addColorStop(1, "rgba(255,240,200,0)");
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(tx + 260 * scale, ty - 130 * scale);
        ctx.lineTo(tx + 800 * scale, ty - 20 * scale);
        ctx.lineTo(tx + 800 * scale, ty + 24 * scale);
        ctx.lineTo(tx + 260 * scale, ty - 60 * scale);
        ctx.closePath();
        ctx.fill();
      }
      window.drawPlowTruck(ctx, {
        x: tx, y: ty, scale: scale, wheelAng: t * 5.2, t: t
      });
    }

    // falling snow — heavier while snow accumulates
    const wind = Math.sin(t * 0.4) * 26;
    const density = 0.4 + grow * 0.6;
    ctx.fillStyle = "#f2f9ff";
    for (const f of this.flakes) {
      if (f.z / 1.5 > density) continue;
      f.y += (34 + f.z * 78) * 0.016;
      f.x += (wind * f.z + Math.sin(t + f.ph) * 10) * 0.016;
      if (f.y > h) { f.y = -6; f.x = Math.random() * w; }
      if (f.x > w) f.x = -6;
      if (f.x < -6) f.x = w + 6;
      ctx.globalAlpha = 0.25 + f.z * 0.45;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.z * 2.5, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    return { truckX: truckX, depth: depth, grow: grow };
  };

  Divider.prototype._loop = function (now) {
    this.raf = requestAnimationFrame(this._loop);
    if (document.hidden) return;
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000);
    this.last = now;
    this.t += dt;

    // only draw when near viewport
    const r = this.root.getBoundingClientRect();
    if (r.bottom < -100 || r.top > window.innerHeight + 100) return;

    const ctx = this.ctx, w = this.w, h = this.h;
    ctx.clearRect(0, 0, w, h);
    const res = this._draw(ctx, w, h, this.t, this.p);

    // depth HUD (cm) — or % cleared for map dividers
    if (this.depthEl) {
      const cm = res.pct
        ? Math.round(res.depth)
        : Math.round((res.depth / 160) * 45);
      if (this._lastCm !== cm) { this.depthEl.textContent = cm; this._lastCm = cm; }
    }

    // next page title rises after the truck passed the middle
    if (this.titleEl) {
      const a = Math.max(0, Math.min(1, (this.p - 0.72) / 0.2));
      const e = a * a * (3 - 2 * a);
      this.titleEl.style.opacity = e;
      this.titleEl.style.transform = "translateY(" + ((1 - e) * 60).toFixed(1) + "px)";
    }
  };

  window.KorshalukDivider = Divider;
})();

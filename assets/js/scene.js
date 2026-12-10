// KORSHALUK background: realistic winter road — snowy mountains, forest, road with
// a plow truck driving, throwing a snow plume, plus falling snow.
(function () {
  "use strict";
  const TAU = Math.PI * 2;

  function SnowScene(canvas) {
    this.canvas = canvas;
    this.ok = !!canvas.getContext;
    if (!this.ok) { canvas.classList.add("scene-fallback"); return; }
    this.ctx = canvas.getContext("2d");
    this.t = 0;
    this.dist = 0;          // distance travelled (drives wheels + road texture)
    this.mx = 0; this.my = 0; this.tx = 0; this.ty = 0;
    this.spray = [];
    this.flakes = [];
    this.exhaust = [];
    this._resize();
    this._seed();
    window.addEventListener("resize", () => { this._resize(); this._seed(); }, { passive: true });
    window.addEventListener("mousemove", (e) => {
      this.tx = e.clientX / window.innerWidth * 2 - 1;
      this.ty = -(e.clientY / window.innerHeight * 2 - 1);
    }, { passive: true });
    this._loop = this._loop.bind(this);
    this.raf = requestAnimationFrame(this._loop);
  }

  SnowScene.prototype.diveTo = function (on) { this.fast = !!on; };

  SnowScene.prototype._resize = function () {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = this.canvas.clientWidth || window.innerWidth;
    this.h = this.canvas.clientHeight || window.innerHeight;
    this.canvas.width = Math.max(2, Math.floor(this.w * dpr));
    this.canvas.height = Math.max(2, Math.floor(this.h * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  SnowScene.prototype._seed = function () {
    this.flakes = [];
    const n = Math.round((this.w * this.h) / 7000);
    for (let i = 0; i < n; i++) {
      this.flakes.push({
        x: Math.random() * this.w,
        y: Math.random() * this.h,
        z: 0.3 + Math.random() * 1.2,
        ph: Math.random() * TAU,
        sw: 0.4 + Math.random() * 1.4
      });
    }
    // fixed roadside elements: light poles + trees positions (recurring)
    this.poles = [];
    const spacing = 520;
    for (let i = 0; i < 8; i++) this.poles.push(i * spacing);
    this.trees = [];
    for (let i = 0; i < 40; i++) {
      this.trees.push({
        x: Math.random() * 4200,
        h: 60 + Math.random() * 130,
        far: Math.random() > 0.5
      });
    }
  };

  // ---------- static-ish scenery helpers ----------
  SnowScene.prototype._sky = function (ctx, w, h, horizon) {
    const g = ctx.createLinearGradient(0, 0, 0, horizon);
    g.addColorStop(0, "#0a1522");
    g.addColorStop(0.55, "#17324a");
    g.addColorStop(1, "#3d5c74");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, horizon + 2);
    // pale winter sun glow
    const sg = ctx.createRadialGradient(w * 0.72, horizon * 0.35, 0, w * 0.72, horizon * 0.35, w * 0.35);
    sg.addColorStop(0, "rgba(255,240,220,.30)");
    sg.addColorStop(1, "rgba(255,240,220,0)");
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, w, horizon);
  };

  SnowScene.prototype._mountains = function (ctx, w, horizon, off, color1, color2, amp, seed) {
    ctx.beginPath();
    ctx.moveTo(-40, horizon + 4);
    for (let x = -40; x <= w + 40; x += 18) {
      const p = (x + off) * 0.004 + seed;
      const y = horizon
        - amp * (0.55 + 0.45 * Math.sin(p))
        - amp * 0.5 * Math.sin(p * 2.3 + 1.7)
        - amp * 0.25 * Math.sin(p * 5.1 + 0.6);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w + 40, horizon + 4);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, horizon - amp * 1.6, 0, horizon);
    g.addColorStop(0, color1);
    g.addColorStop(1, color2);
    ctx.fillStyle = g;
    ctx.fill();
    // snow caps: white stroke along ridge
    ctx.strokeStyle = "rgba(235,244,252,.75)";
    ctx.lineWidth = 3;
    ctx.stroke();
  };

  SnowScene.prototype._tree = function (ctx, x, baseY, h, dark) {
    const w = h * 0.42;
    ctx.fillStyle = dark ? "#0e1c22" : "#14303a";
    // three tiers
    for (let i = 0; i < 3; i++) {
      const ty = baseY - (h * i) / 3;
      const tw = w * (1 - i * 0.24);
      const th = h * 0.46;
      ctx.beginPath();
      ctx.moveTo(x, ty - th);
      ctx.lineTo(x + tw / 2, ty);
      ctx.lineTo(x - tw / 2, ty);
      ctx.closePath();
      ctx.fill();
      // snow on tier
      ctx.fillStyle = "rgba(230,240,250,.85)";
      ctx.beginPath();
      ctx.moveTo(x, ty - th);
      ctx.lineTo(x + tw * 0.3, ty - th * 0.45);
      ctx.lineTo(x - tw * 0.3, ty - th * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = dark ? "#0e1c22" : "#14303a";
    }
    ctx.fillStyle = "#0a141a";
    ctx.fillRect(x - 2, baseY - 6, 4, 8);
  };

  SnowScene.prototype._road = function (ctx, w, h, horizon, dist) {
    const roadTop = horizon;
    const g = ctx.createLinearGradient(0, roadTop, 0, h);
    g.addColorStop(0, "#8ea3b4");
    g.addColorStop(0.15, "#b9c9d6");
    g.addColorStop(1, "#dfe9f1");
    ctx.fillStyle = g;
    ctx.fillRect(0, roadTop, w, h - roadTop);

    // packed-snow wheel tracks scrolling with distance
    const trackY1 = roadTop + (h - roadTop) * 0.42;
    const trackY2 = roadTop + (h - roadTop) * 0.78;
    ctx.strokeStyle = "rgba(120,142,160,.4)";
    ctx.lineWidth = 14;
    [trackY1, trackY2].forEach((ty) => {
      ctx.setLineDash([46, 30]);
      ctx.lineDashOffset = -dist * 0.9;
      ctx.beginPath();
      ctx.moveTo(0, ty);
      ctx.lineTo(w, ty);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // centre line peeking through
    ctx.strokeStyle = "rgba(240,220,120,.5)";
    ctx.lineWidth = 5;
    ctx.setLineDash([60, 46]);
    ctx.lineDashOffset = -dist;
    ctx.beginPath();
    ctx.moveTo(0, roadTop + (h - roadTop) * 0.58);
    ctx.lineTo(w, roadTop + (h - roadTop) * 0.58);
    ctx.stroke();
    ctx.setLineDash([]);

    // snowbanks at road edges
    const bankH = 26;
    ctx.fillStyle = "#eef5fa";
    ctx.beginPath();
    ctx.moveTo(0, roadTop + bankH);
    for (let x = 0; x <= w; x += 40) {
      ctx.lineTo(x, roadTop + bankH * (0.5 + 0.5 * Math.sin((x + dist * 0.4) * 0.02)));
    }
    ctx.lineTo(w, roadTop - 6);
    ctx.lineTo(0, roadTop - 6);
    ctx.closePath();
    ctx.fill();
  };

  SnowScene.prototype._loop = function (now) {
    this.raf = requestAnimationFrame(this._loop);
    if (document.hidden) return;
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000);
    this.last = now;
    this.t += dt;
    const speed = this.fast ? 620 : 300;   // px/s — world scrolls past the truck
    this.dist += speed * dt;
    this.mx += (this.tx - this.mx) * 0.04;
    this.my += (this.ty - this.my) * 0.04;

    const ctx = this.ctx, w = this.w, h = this.h;
    const horizon = h * 0.52;
    const px = this.mx * 26, py = this.my * 14;

    ctx.clearRect(0, 0, w, h);

    // sky
    this._sky(ctx, w, h, horizon + py * 0.3);

    // mountains (two ranges, parallax)
    this._mountains(ctx, w, horizon + py * 0.5, this.dist * 0.05 + px * 0.4, "#8fa9bd", "#c6d6e3", h * 0.2, 0);
    this._mountains(ctx, w, horizon + py * 0.8, this.dist * 0.12 + px * 0.8, "#5d7b93", "#9fb8ca", h * 0.14, 3.4);

    // forest band
    const forestBase = horizon + py + 4;
    const span = 4200;
    for (const tr of this.trees) {
      let x = (tr.x - this.dist * (tr.far ? 0.25 : 0.5)) % span;
      if (x < -100) x += span;
      if (x > w + 100) continue;
      this._tree(ctx, x + px * (tr.far ? 0.5 : 1), forestBase, tr.h * (tr.far ? 0.7 : 1), tr.far);
    }

    // road
    this._road(ctx, w, h, horizon + py, this.dist);

    // roadside light poles
    const poleSpan = 520 * 4;
    for (let i = 0; i < 8; i++) {
      let x = (this.poles[i] - this.dist * 0.7) % poleSpan;
      if (x < -200) x += poleSpan;
      if (x > w + 200) continue;
      const baseY = horizon + py + 10;
      ctx.strokeStyle = "#26333e";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.lineTo(x, baseY - 170);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, baseY - 170);
      ctx.lineTo(x + 34, baseY - 170);
      ctx.stroke();
      // lamp glow
      const lg = ctx.createRadialGradient(x + 34, baseY - 166, 2, x + 34, baseY - 166, 60);
      lg.addColorStop(0, "rgba(255,214,140,.55)");
      lg.addColorStop(1, "rgba(255,214,140,0)");
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(x + 34, baseY - 166, 60, 0, TAU); ctx.fill();
      ctx.fillStyle = "#ffd68c";
      ctx.beginPath(); ctx.arc(x + 34, baseY - 166, 5, 0, TAU); ctx.fill();
    }

    // ---- the truck (fixed on screen, world moves past it)
    const scale = Math.min(1.0, Math.max(0.5, w / 1900));
    const truckX = w * 0.68 + px * 0.6;
    const truckY = horizon + (h - horizon) * 0.84 + Math.sin(this.t * 9) * 1.5;
    const wheelAng = this.dist / (62 * scale);

    // headlight beam on the snow
    const beam = ctx.createLinearGradient(truckX + 300 * scale, truckY, truckX + 760 * scale, truckY);
    beam.addColorStop(0, "rgba(255,240,200,.20)");
    beam.addColorStop(1, "rgba(255,240,200,0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(truckX + 260 * scale, truckY - 130 * scale);
    ctx.lineTo(truckX + 760 * scale, truckY - 30 * scale);
    ctx.lineTo(truckX + 760 * scale, truckY + 30 * scale);
    ctx.lineTo(truckX + 260 * scale, truckY - 60 * scale);
    ctx.closePath();
    ctx.fill();

    window.drawPlowTruck(ctx, {
      x: truckX, y: truckY, scale: scale, wheelAng: wheelAng, t: this.t
    });

    // ---- snow spray from the blade (world flows past → plume blows back/up)
    if (Math.random() < (this.fast ? 0.9 : 0.55)) {
      const bx = truckX + 330 * scale;
      const by = truckY - 10 * scale;
      for (let i = 0; i < 3; i++) {
        this.spray.push({
          x: bx + (Math.random() - 0.3) * 30 * scale,
          y: by - Math.random() * 40 * scale,
          vx: 180 + Math.random() * 460,
          vy: -260 - Math.random() * 420,
          r: (3 + Math.random() * 12) * scale,
          life: 0.5 + Math.random() * 0.9,
          age: 0
        });
      }
    }
    // exhaust puffs
    if (Math.random() < 0.1) {
      this.exhaust.push({
        x: truckX - 60 * scale, y: truckY - 380 * scale,
        vx: -40 - Math.random() * 60, vy: -30 - Math.random() * 40,
        r: 8 + Math.random() * 10, life: 1.4, age: 0
      });
    }

    for (let i = this.spray.length - 1; i >= 0; i--) {
      const p = this.spray[i];
      p.age += dt;
      if (p.age > p.life) { this.spray.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 520 * dt;
      p.vx *= 0.985;
      const a = (1 - p.age / p.life) * 0.85;
      ctx.fillStyle = "rgba(240,248,255," + a.toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (1 + p.age * 0.6), 0, TAU);
      ctx.fill();
    }
    for (let i = this.exhaust.length - 1; i >= 0; i--) {
      const p = this.exhaust[i];
      p.age += dt;
      if (p.age > p.life) { this.exhaust.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const a = (1 - p.age / p.life) * 0.18;
      ctx.fillStyle = "rgba(200,214,226," + a.toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (1 + p.age), 0, TAU);
      ctx.fill();
    }

    // ---- falling snow (two depths)
    const wind = Math.sin(this.t * 0.4) * 22 + this.mx * 30;
    for (const f of this.flakes) {
      f.y += (30 + f.z * 70) * dt * (1 + (this.fast ? 1.4 : 0));
      f.x += (wind * f.z + Math.sin(this.t * f.sw + f.ph) * 14) * dt;
      if (f.y > h + 6) { f.y = -6; f.x = Math.random() * w; }
      if (f.x > w + 6) f.x = -6;
      if (f.x < -6) f.x = w + 6;
      const r = f.z * 2.4;
      ctx.globalAlpha = 0.2 + f.z * 0.4;
      ctx.fillStyle = "#eef7ff";
      ctx.beginPath();
      ctx.arc(f.x + this.mx * 20 * f.z, f.y, r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  window.KorshalukScene = SnowScene;
})();

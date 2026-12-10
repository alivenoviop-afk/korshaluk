// Street section: scroll-driven animation — snow piles grow along the street,
// then a plow truck drives through and clears them.
(function () {
  "use strict";
  const TAU = Math.PI * 2;

  function StreetScene(root) {
    this.root = root;
    this.canvas = root.querySelector("#street-canvas");
    this.labelEl = root.querySelector("[data-street-status]");
    this.depthEl = root.querySelector("[data-street-depth]");
    if (!this.canvas || !this.canvas.getContext) { this.ok = false; return; }
    this.ok = true;
    this.ctx = this.canvas.getContext("2d");
    this.t = 0;
    this.progress = 0;      // 0..1 scroll progress through the section
    this.truckX = -0.6;     // truck position in fractions of width (off-screen left)
    this.cleared = 0;       // how many piles are already plowed
    this._resize();
    window.addEventListener("resize", () => this._resize(), { passive: true });
    this._loop = this._loop.bind(this);
    this.raf = requestAnimationFrame(this._loop);
  }

  StreetScene.prototype._resize = function () {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = this.canvas.clientWidth || 800;
    this.h = this.canvas.clientHeight || 450;
    this.canvas.width = Math.max(2, Math.floor(this.w * dpr));
    this.canvas.height = Math.max(2, Math.floor(this.h * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this._build();
  };

  // Houses, poles and pile anchors laid out for the current width.
  StreetScene.prototype._build = function () {
    this.houses = [];
    const hw = 190;
    for (let i = 0; i < Math.ceil(this.w / hw) + 1; i++) {
      this.houses.push({
        x: i * hw,
        w: hw - 16,
        h: 120 + ((i * 73) % 90),
        windows: 3 + (i % 3),
        lit: (i * 5) % 4 !== 0
      });
    }
    this.piles = [];
    const n = Math.max(6, Math.round(this.w / 150));
    for (let i = 0; i < n; i++) {
      this.piles.push({
        x: (i + 0.5) * (this.w / n),
        w: 70 + ((i * 37) % 50),
        h: 0,
        seed: i * 1.7
      });
    }
  };

  StreetScene.prototype.setProgress = function (p) { this.progress = Math.max(0, Math.min(1, p)); };

  StreetScene.prototype._drawStatic = function (ctx, w, h, groundY) {
    // sky
    const sky = ctx.createLinearGradient(0, 0, 0, groundY);
    sky.addColorStop(0, "#0c1a2a");
    sky.addColorStop(1, "#2c4a63");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, groundY);

    // falling-snow curtain intensity grows with progress handled dynamically

    // houses row
    for (const ho of this.houses) {
      const top = groundY - 140 - ho.h;
      // wall
      const wg = ctx.createLinearGradient(0, top, 0, groundY);
      wg.addColorStop(0, "#243b4d");
      wg.addColorStop(1, "#162634");
      ctx.fillStyle = wg;
      ctx.fillRect(ho.x, top, ho.w, groundY - top);
      // roof (snow accumulates on it with progress)
      ctx.fillStyle = "#0f1b26";
      ctx.beginPath();
      ctx.moveTo(ho.x - 8, top);
      ctx.lineTo(ho.x + ho.w / 2, top - 42);
      ctx.lineTo(ho.x + ho.w + 8, top);
      ctx.closePath();
      ctx.fill();
      const snowOnRoof = Math.min(1, this.progress * 1.6);
      if (snowOnRoof > 0.02) {
        ctx.fillStyle = "rgba(235,244,252," + (0.9 * snowOnRoof).toFixed(2) + ")";
        ctx.beginPath();
        ctx.moveTo(ho.x - 8, top);
        ctx.lineTo(ho.x + ho.w / 2, top - 42 - 8 * snowOnRoof);
        ctx.lineTo(ho.x + ho.w + 8, top);
        ctx.lineTo(ho.x + ho.w + 8, top + 6 * snowOnRoof);
        ctx.lineTo(ho.x - 8, top + 6 * snowOnRoof);
        ctx.closePath();
        ctx.fill();
      }
      // windows
      const cols = ho.windows;
      const rows = 2 + ((ho.h / 60) | 0);
      const cw = ho.w / (cols + 1);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const wx = ho.x + cw * (c + 0.5);
          const wy = top + 18 + r * ((ho.h - 24) / rows);
          const lit = ho.lit && ((r * 7 + c * 3 + (ho.x | 0)) % 5) < 3;
          ctx.fillStyle = lit ? "rgba(255,206,120,.85)" : "rgba(120,150,175,.35)";
          ctx.fillRect(wx, wy, 18, 24);
        }
      }
    }

    // ground / sidewalk
    const gg = ctx.createLinearGradient(0, groundY, 0, h);
    gg.addColorStop(0, "#dfe9f1");
    gg.addColorStop(1, "#b9c9d6");
    ctx.fillStyle = gg;
    ctx.fillRect(0, groundY, w, h - groundY);

    // road strip
    const roadTop = groundY + (h - groundY) * 0.35;
    ctx.fillStyle = "#7f93a5";
    ctx.fillRect(0, roadTop, w, h - roadTop);
    ctx.strokeStyle = "rgba(240,220,120,.55)";
    ctx.lineWidth = 4;
    ctx.setLineDash([40, 30]);
    ctx.lineDashOffset = -this.t * 40;
    ctx.beginPath();
    ctx.moveTo(0, roadTop + (h - roadTop) * 0.5);
    ctx.lineTo(w, roadTop + (h - roadTop) * 0.5);
    ctx.stroke();
    ctx.setLineDash([]);

    // curb snow layer thickens with progress
    const curb = Math.min(1, this.progress * 1.4);
    if (curb > 0.02) {
      ctx.fillStyle = "rgba(238,245,251," + (0.95 * curb).toFixed(2) + ")";
      ctx.beginPath();
      ctx.moveTo(0, roadTop + 6);
      for (let x = 0; x <= w; x += 30) {
        ctx.lineTo(x, roadTop + 6 - 10 * curb * (0.6 + 0.4 * Math.sin(x * 0.05 + 1)));
      }
      ctx.lineTo(w, roadTop + 26);
      ctx.lineTo(0, roadTop + 26);
      ctx.closePath();
      ctx.fill();
    }
    return roadTop;
  };

  StreetScene.prototype._drawPiles = function (ctx, groundY) {
    // piles grow with progress; ones behind the truck (left of it) are cleared
    const grow = Math.min(1, this.progress * 1.25);
    for (const p of this.piles) {
      const target = grow * (60 + 50 * (0.5 + 0.5 * Math.sin(p.seed)));
      const inFrontOfTruck = p.x / this.w > this.truckX;
      const goal = inFrontOfTruck ? target : 0;
      p.h += (goal - p.h) * 0.08;
      if (p.h < 1) continue;
      const hgt = p.h;
      const halfW = p.w / 2;
      // mound
      const g = ctx.createLinearGradient(0, groundY - hgt, 0, groundY);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(1, "#c9d8e5");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(p.x - halfW, groundY);
      ctx.quadraticCurveTo(p.x - halfW * 0.5, groundY - hgt * 1.15, p.x, groundY - hgt);
      ctx.quadraticCurveTo(p.x + halfW * 0.5, groundY - hgt * 1.15, p.x + halfW, groundY);
      ctx.closePath();
      ctx.fill();
      // shadow side
      ctx.fillStyle = "rgba(120,150,175,.35)";
      ctx.beginPath();
      ctx.moveTo(p.x, groundY);
      ctx.quadraticCurveTo(p.x + halfW * 0.5, groundY - hgt * 1.15, p.x + halfW, groundY);
      ctx.closePath();
      ctx.fill();
      // sparkle
      ctx.fillStyle = "rgba(255,255,255,.9)";
      ctx.beginPath();
      ctx.arc(p.x - halfW * 0.3, groundY - hgt * 0.7, 2, 0, TAU);
      ctx.fill();
    }
  };

  StreetScene.prototype._loop = function (now) {
    this.raf = requestAnimationFrame(this._loop);
    if (document.hidden) return;
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000);
    this.last = now;
    this.t += dt;

    const ctx = this.ctx, w = this.w, h = this.h;
    const groundY = h * 0.62;
    ctx.clearRect(0, 0, w, h);
    this._drawStatic(ctx, w, h, groundY);
    this._drawPiles(ctx, groundY);

    // truck drives through during the last 45% of the scroll
    const tp = (this.progress - 0.55) / 0.45;
    const moving = tp > 0 && tp < 1.4;
    if (tp > -0.1) this.truckX = -0.35 + Math.min(1.5, tp) * 1.75;
    if (tp >= 1.4) this.truckX = 1.6;

    if (this.truckX > -0.4 && this.truckX < 1.5) {
      const scale = Math.min(0.9, Math.max(0.45, w / 1400));
      const tx = this.truckX * w;
      const ty = groundY + (h - groundY) * 0.62;
      // spray while moving
      if (moving && Math.random() < 0.6) {
        for (let i = 0; i < 2; i++) {
          ctx.fillStyle = "rgba(240,248,255,.8)";
          ctx.beginPath();
          ctx.arc(tx + 320 * scale + Math.random() * 40, ty - Math.random() * 60 * scale,
            (3 + Math.random() * 9) * scale, 0, TAU);
          ctx.fill();
        }
      }
      window.drawPlowTruck(ctx, {
        x: tx, y: ty, scale: scale,
        wheelAng: this.t * 6, t: this.t
      });
    }

    // HUD text
    if (this.labelEl) {
      const depth = Math.round(Math.max(0, Math.min(1, this.progress * 1.25)) * 45
        * (this.truckX > 0.1 ? Math.max(0, 1 - this.truckX) : 1));
      this.depthEl.textContent = String(depth);
      const ru = (document.documentElement.lang || "ru") === "ru";
      let status;
      if (this.progress < 0.15) status = ru ? "ЧИСТО" : "ТАЗА";
      else if (this.progress < 0.55) status = ru ? "СНЕГ КОПИТСЯ" : "ҚАР ЖИНАЛУДА";
      else if (this.truckX < 1.2) status = ru ? "СНЕГОУБОРОЧНАЯ В РАБОТЕ" : "ҚАР ТАЗАЛАУШЫ ЖҰМЫСТА";
      else status = ru ? "УЛИЦА РАСЧИЩЕНА" : "КӨШЕ ТАЗАЛАНДЫ";
      if (this.labelEl.textContent !== status) this.labelEl.textContent = status;
    }
  };

  window.KorshalukStreet = StreetScene;
})();

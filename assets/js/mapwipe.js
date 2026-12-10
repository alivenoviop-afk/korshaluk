// Map wipe: top-down city map, many plows sweep white streets to black;
// when the map is fully cleared it floods dark, we scroll, then it pulls away.
(function () {
  "use strict";

  function MapWipe() {
    this.active = false;
    this.canvas = document.createElement("canvas");
    this.canvas.className = "wipe wipe-map";
    this.canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(this.canvas);
    this.ctx = this.canvas.getContext("2d");
    this._resize();
    window.addEventListener("resize", () => { if (!this.active) this._resize(); }, { passive: true });
  }

  MapWipe.prototype._resize = function () {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  // onCovered: called once, at the moment the map is fully dark.
  MapWipe.prototype.run = function (onCovered) {
    if (this.active) return;
    this.active = true;
    this._resize();
    this.canvas.classList.add("on");
    document.body.classList.add("wiping");
    const L = window.KorshalukMap.build(this.w, this.h, (Math.random() * 9999) | 0);
    const start = performance.now();
    const sweepMs = 2400;    // plows clear the streets
    const darkenMs = 700;    // cleared map floods dark
    const holdMs = 400;      // fully dark (scroll happens here)
    const awayMs = 1100;     // map pulls away to reveal the page
    let covered = false;

    const step = (now) => {
      const el = now - start;
      const ctx = this.ctx, w = this.w, h = this.h;
      ctx.clearRect(0, 0, w, h);

      // sweep phase 0..1, then darken 0..1
      const sweep = Math.min(1, el / sweepMs);
      const dark = el > sweepMs ? Math.min(1, (el - sweepMs) / darkenMs) : 0;
      const sw = window.KorshalukMap.sweepsFor(L, sweep);
      const st = { t: now / 1000, widen: dark, sv: sw.sv, sh: sw.sh };
      window.KorshalukMap.draw(ctx, w, h, L, st);

      // closing iris: darken whole map as it prepares to pull away
      if (el > sweepMs + darkenMs + holdMs * 0.4) {
        const away = Math.min(1, (el - sweepMs - darkenMs - holdMs * 0.4) / awayMs);
        ctx.fillStyle = "rgba(4,8,14," + (away * 0.98).toFixed(3) + ")";
        ctx.fillRect(0, 0, w, h);
        // scale the map slightly while it recedes
        if (away > 0 && away < 1) {
          ctx.save();
          ctx.globalAlpha = 1 - away;
          ctx.restore();
        }
      }

      if (!covered && dark >= 1) {
        covered = true;
        try { onCovered && onCovered(); } catch (e) { /* ignore */ }
      }

      if (el < sweepMs + darkenMs + holdMs + awayMs) {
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

  window.MapWipe = MapWipe;
})();

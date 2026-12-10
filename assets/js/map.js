// KORSHALUK top-down city map: snow-covered streets, many plow trucks sweeping them
// back to black asphalt. Shared by the map wipe transition and map page dividers.
(function () {
  "use strict";
  const TAU = Math.PI * 2;

  function rng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

  // ---- layout: street grid + blocks with buildings / parks ----
  function build(w, h, seed) {
    const r = rng(seed * 7919 + 13);
    const sw = 26;
    const vs = [], hs = [];
    let x = 20 + r() * 90;
    while (x < w) { vs.push(x); x += 150 + r() * 170; }
    let y = 15 + r() * 70;
    while (y < h) { hs.push(y); y += 140 + r() * 160; }
    const blocks = [];
    const xs = [-60].concat(vs, [w + 60]);
    const ys = [-60].concat(hs, [h + 60]);
    for (let i = 0; i < xs.length - 1; i++) {
      for (let j = 0; j < ys.length - 1; j++) {
        const bx = xs[i] + sw / 2 + 6;
        const by = ys[j] + sw / 2 + 6;
        const bw = xs[i + 1] - sw / 2 - 6 - bx;
        const bh = ys[j + 1] - sw / 2 - 6 - by;
        if (bw < 34 || bh < 34) continue;
        if (r() < 0.13) {
          blocks.push({ x: bx, y: by, w: bw, h: bh, park: true });
        } else {
          const blds = [];
          const n = 2 + Math.floor(r() * 4);
          for (let k = 0; k < n; k++) {
            const w2 = Math.min(bw - 10, 34 + r() * Math.max(34, bw * 0.5));
            const h2 = Math.min(bh - 10, 30 + r() * Math.max(30, bh * 0.5));
            const x2 = bx + 5 + r() * Math.max(1, bw - w2 - 10);
            const y2 = by + 5 + r() * Math.max(1, bh - h2 - 10);
            blds.push({ x: x2, y: y2, w: w2, h: h2, d: r() });
          }
          blocks.push({ x: bx, y: by, w: bw, h: bh, buildings: blds });
        }
      }
    }
    return { w: w, h: h, sw: sw, vs: vs, hs: hs, blocks: blocks };
  }

  // ---- top-down plow truck (points along +x before rotation) ----
  function drawTopTruck(ctx, x, y, ang, s, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.scale(s, s);
    // shadow
    ctx.fillStyle = "rgba(10,16,24,.3)";
    ctx.beginPath(); ctx.ellipse(-1, 4, 18, 15, 0, 0, TAU); ctx.fill();
    // blade (V, apex forward)
    ctx.fillStyle = "#e26a10";
    ctx.beginPath();
    ctx.moveTo(22, 0); ctx.lineTo(6, -12); ctx.lineTo(6, 12);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255,220,170,.8)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(22, 0); ctx.lineTo(6, -12);
    ctx.moveTo(22, 0); ctx.lineTo(6, 12);
    ctx.stroke();
    // hazard marks on blade ends
    ctx.fillStyle = "#f2f4f6"; ctx.fillRect(5, -12, 4, 4); ctx.fillRect(5, 8, 4, 4);
    ctx.fillStyle = "#d8232f"; ctx.fillRect(5, -8, 4, 3); ctx.fillRect(5, 11, 4, 3);
    // cargo box
    const g = ctx.createLinearGradient(0, -11, 0, 11);
    g.addColorStop(0, "#ff9a4d");
    g.addColorStop(1, "#d9600e");
    ctx.fillStyle = g;
    ctx.fillRect(-16, -11, 21, 22);
    ctx.strokeStyle = "rgba(110,45,0,.4)";
    ctx.lineWidth = 1;
    for (let i = -12; i < 4; i += 5) {
      ctx.beginPath(); ctx.moveTo(i, -10); ctx.lineTo(i, 10); ctx.stroke();
    }
    // cab
    ctx.fillStyle = "#f47a1f";
    ctx.fillRect(5, -9, 11, 18);
    ctx.fillStyle = "#17222e";
    ctx.fillRect(8, -7, 7, 14);
    // beacons (flash)
    const on = Math.sin(t * 8) > 0;
    ctx.fillStyle = on ? "#ffd257" : "#9a6a12";
    ctx.beginPath(); ctx.arc(5.5, -5, 2.4, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(5.5, 5, 2.4, 0, TAU); ctx.fill();
    if (on) {
      ctx.fillStyle = "rgba(255,200,70,.32)";
      ctx.beginPath(); ctx.arc(5.5, -5, 7, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(5.5, 5, 7, 0, TAU); ctx.fill();
    }
    // wheels
    ctx.fillStyle = "#14181d";
    ctx.fillRect(-12, -13, 6, 3);
    ctx.fillRect(-12, 10, 6, 3);
    ctx.fillRect(6, -13, 5, 3);
    ctx.fillRect(6, 10, 5, 3);
    ctx.restore();
  }

  // st: { t, widen, sv:[], sh:[] } — sweep progress per vertical/horizontal street
  function draw(ctx, w, h, L, st) {
    const t = st.t || 0;
    const widen = st.widen || 0;
    const sw = L.sw;

    // snow base
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#f5f9fc");
    bg.addColorStop(1, "#e7eef6");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // blocks
    for (const b of L.blocks) {
      if (b.park) {
        ctx.fillStyle = "#d5e6da";
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = "#b7d3c1";
        for (let tx = b.x + 12; tx < b.x + b.w - 8; tx += 24) {
          for (let ty = b.y + 12; ty < b.y + b.h - 8; ty += 24) {
            const f = Math.sin(tx * 12.9 + ty * 78.2) * 43758.5453;
            if ((f - Math.floor(f)) < 0.45) continue;
            ctx.beginPath(); ctx.arc(tx, ty, 5, 0, TAU); ctx.fill();
          }
        }
      } else {
        ctx.fillStyle = "#dde5ec";
        ctx.fillRect(b.x, b.y, b.w, b.h);
        for (const bd of b.buildings) {
          ctx.fillStyle = bd.d > 0.5 ? "#c7d1db" : "#bcc8d3";
          ctx.fillRect(bd.x, bd.y, bd.w, bd.h);
          ctx.fillStyle = "rgba(255,255,255,.55)";
          ctx.fillRect(bd.x, bd.y, bd.w, 2);
          ctx.fillStyle = "rgba(88,108,128,.3)";
          ctx.fillRect(bd.x + bd.w - 2, bd.y, 2, bd.h);
        }
      }
    }

    // streets: snow-covered (uncleared)
    ctx.fillStyle = "#fbfdfe";
    for (const x of L.vs) ctx.fillRect(x - sw / 2, 0, sw, h);
    for (const y of L.hs) ctx.fillRect(0, y - sw / 2, w, sw);
    ctx.strokeStyle = "rgba(148,168,190,.4)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const x of L.vs) {
      ctx.moveTo(x - sw / 2 + 0.5, 0); ctx.lineTo(x - sw / 2 + 0.5, h);
      ctx.moveTo(x + sw / 2 - 0.5, 0); ctx.lineTo(x + sw / 2 - 0.5, h);
    }
    for (const y of L.hs) {
      ctx.moveTo(0, y - sw / 2 + 0.5); ctx.lineTo(w, y - sw / 2 + 0.5);
      ctx.moveTo(0, y + sw / 2 - 0.5); ctx.lineTo(w, y + sw / 2 - 0.5);
    }
    ctx.stroke();

    // cleared asphalt behind trucks (widens to cover the screen at the end)
    const maxd = Math.max(w, h);
    const cw = sw + widen * maxd;
    const ch = sw + widen * maxd;

    const clearedV = (x, y0, y1) => {
      ctx.fillStyle = "#2b323a";
      ctx.fillRect(x - cw / 2, y0, cw, y1 - y0);
      // sidewalks edge
      ctx.fillStyle = "rgba(255,255,255,.14)";
      ctx.fillRect(x - cw / 2, y0, 2, y1 - y0);
      ctx.fillRect(x + cw / 2 - 2, y0, 2, y1 - y0);
      // centerline + tire tracks
      ctx.save();
      ctx.beginPath(); ctx.rect(x - cw / 2, y0, cw, y1 - y0); ctx.clip();
      ctx.strokeStyle = "rgba(232,210,122,.75)";
      ctx.lineWidth = 2;
      ctx.setLineDash([14, 12]);
      ctx.lineDashOffset = -t * 30;
      ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(165,180,196,.3)";
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x - 7, y0); ctx.lineTo(x - 7, y1); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 7, y0); ctx.lineTo(x + 7, y1); ctx.stroke();
      ctx.restore();
    };
    const clearedH = (y, x0, x1) => {
      ctx.fillStyle = "#2b323a";
      ctx.fillRect(x0, y - ch / 2, x1 - x0, ch);
      ctx.fillStyle = "rgba(255,255,255,.14)";
      ctx.fillRect(x0, y - ch / 2, x1 - x0, 2);
      ctx.fillRect(x0, y + ch / 2 - 2, x1 - x0, 2);
      ctx.save();
      ctx.beginPath(); ctx.rect(x0, y - ch / 2, x1 - x0, ch); ctx.clip();
      ctx.strokeStyle = "rgba(232,210,122,.75)";
      ctx.lineWidth = 2;
      ctx.setLineDash([14, 12]);
      ctx.lineDashOffset = -t * 30;
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(165,180,196,.3)";
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x0, y - 7); ctx.lineTo(x1, y - 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x0, y + 7); ctx.lineTo(x1, y + 7); ctx.stroke();
      ctx.restore();
    };

    for (let i = 0; i < L.vs.length; i++) {
      const sp = st.sv[i] || 0;
      if (sp <= 0.001) continue;
      const down = i % 2 === 0;
      const pos = down ? sp * h : (1 - sp) * h;
      clearedV(L.vs[i], down ? 0 : pos, down ? pos : h);
    }
    for (let i = 0; i < L.hs.length; i++) {
      const sp = st.sh[i] || 0;
      if (sp <= 0.001) continue;
      const right = i % 2 === 0;
      const pos = right ? sp * w : (1 - sp) * w;
      clearedH(L.hs[i], right ? 0 : pos, right ? pos : w);
    }

    // trucks + spray at the blade
    const spray = (x, y, ang, key) => {
      for (let k = 0; k < 3; k++) {
        const ph = ((t * 2.4 + k * 0.37 + key * 0.13) % 1);
        const fwd = 24 + ph * 26;
        const side = Math.sin(ph * 9 + key) * 12;
        const sx = x + Math.cos(ang) * fwd - Math.sin(ang) * side;
        const sy = y + Math.sin(ang) * fwd + Math.cos(ang) * side;
        ctx.fillStyle = "rgba(255,255,255," + ((1 - ph) * 0.85).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(sx, sy, 3 + ph * 6, 0, TAU);
        ctx.fill();
      }
    };
    for (let i = 0; i < L.vs.length; i++) {
      const sp = st.sv[i] || 0;
      if (sp <= 0.02 || sp >= 0.985) continue;
      const down = i % 2 === 0;
      const pos = down ? sp * h : (1 - sp) * h;
      const ang = down ? Math.PI / 2 : -Math.PI / 2;
      drawTopTruck(ctx, L.vs[i], pos, ang, 1, t);
      spray(L.vs[i], pos, ang, i);
    }
    for (let i = 0; i < L.hs.length; i++) {
      const sp = st.sh[i] || 0;
      if (sp <= 0.02 || sp >= 0.985) continue;
      const right = i % 2 === 0;
      const pos = right ? sp * w : (1 - sp) * w;
      const ang = right ? 0 : Math.PI;
      drawTopTruck(ctx, pos, L.hs[i], ang, 1, t);
      spray(pos, L.hs[i], ang, i + 30);
    }

    // falling snow over the map
    ctx.fillStyle = "#ffffff";
    const n = 70;
    for (let k = 0; k < n; k++) {
      const f = Math.sin(k * 91.7) * 43758.5453;
      const f2 = f - Math.floor(f);
      const fx = ((f2 * w + t * (14 + (k % 7) * 6)) % (w + 20)) - 10;
      const fy = ((f2 * h * 1.7 + t * (40 + (k % 5) * 18)) % (h + 20)) - 10;
      ctx.globalAlpha = 0.35 + f2 * 0.5;
      ctx.beginPath();
      ctx.arc(fx, fy, 1.4 + f2 * 2.2, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // final guarantee of full cover while widening
    if (widen > 0.92) {
      ctx.fillStyle = "rgba(9,13,19," + (((widen - 0.92) / 0.08) * 0.95).toFixed(3) + ")";
      ctx.fillRect(0, 0, w, h);
    }
  }

  // compute staggered sweep progress for a global 0..1 phase
  function sweepsFor(L, phase) {
    const sv = [], sh = [];
    const q = clamp01(phase);
    for (let i = 0; i < L.vs.length; i++) {
      const delay = ((i * 3) % 7) * 0.05;
      sv.push(clamp01((q - delay) / 0.55));
    }
    for (let i = 0; i < L.hs.length; i++) {
      const delay = ((i * 5) % 7) * 0.05 + 0.03;
      sh.push(clamp01((q - delay) / 0.55));
    }
    return { sv: sv, sh: sh };
  }

  window.KorshalukMap = {
    build: build,
    draw: draw,
    drawTopTruck: drawTopTruck,
    sweepsFor: sweepsFor,
    clamp01: clamp01
  };
})();

// KORSHALUK — detailed side-view snowplow truck (orange, like a real municipal plow).
// Shared by the background scene, the wipe transition and the street section.
(function () {
  "use strict";

  const TAU = Math.PI * 2;

  function wheel(ctx, x, y, r, ang) {
    ctx.save();
    ctx.translate(x, y);
    // tire
    ctx.fillStyle = "#101317";
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    // treads (rotate)
    ctx.rotate(ang);
    ctx.strokeStyle = "#2a3037";
    ctx.lineWidth = Math.max(3, r * 0.09);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86);
      ctx.lineTo(Math.cos(a) * r * 0.99, Math.sin(a) * r * 0.99);
      ctx.stroke();
    }
    // rim
    ctx.fillStyle = "#c7d0d8";
    ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, TAU); ctx.fill();
    ctx.fillStyle = "#7e8a95";
    ctx.beginPath(); ctx.arc(0, 0, r * 0.46, 0, TAU); ctx.fill();
    ctx.fillStyle = "#39414a";
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.29, Math.sin(a) * r * 0.29, r * 0.075, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = "#e6ecf1";
    ctx.beginPath(); ctx.arc(0, 0, r * 0.13, 0, TAU); ctx.fill();
    ctx.restore();
  }

  // red/white diagonal hazard stripes inside a rect
  function stripes(ctx, x, y, w, h, sw) {
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.fillStyle = "#f2f4f6";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#d8232f";
    const step = sw * 2;
    for (let i = -h; i < w + h; i += step) {
      ctx.beginPath();
      ctx.moveTo(x + i, y + h);
      ctx.lineTo(x + i + sw, y + h);
      ctx.lineTo(x + i + sw + h, y);
      ctx.lineTo(x + i + h, y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // o: { x, y, scale, wheelAng, t }  — (x, y) = ground point under truck center,
  // truck faces right, local units ≈ 700 long, 390 tall.
  function drawPlowTruck(ctx, o) {
    const s = o.scale || 1;
    const t = o.t || 0;
    const ang = o.wheelAng || 0;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.scale(s, s);

    // ground shadow
    ctx.fillStyle = "rgba(6,12,20,.4)";
    ctx.beginPath(); ctx.ellipse(10, 6, 380, 26, 0, 0, TAU); ctx.fill();

    // wheels: rear tandem + front
    wheel(ctx, -170, -62, 62, ang);
    wheel(ctx, -50, -62, 62, ang);
    wheel(ctx, 130, -62, 62, ang);

    // chassis frame
    const fr = ctx.createLinearGradient(0, -118, 0, -92);
    fr.addColorStop(0, "#2c3239");
    fr.addColorStop(1, "#171b20");
    ctx.fillStyle = fr;
    ctx.fillRect(-340, -118, 560, 26);

    // fuel tank between axles
    ctx.fillStyle = "#8f9aa5";
    ctx.fillRect(18, -96, 44, 40);
    ctx.fillStyle = "rgba(255,255,255,.35)";
    ctx.fillRect(18, -96, 44, 5);

    // ---- spreader body (rear box)
    const bx = -320, bw = 305, by = -300, bh = 185;
    const g = ctx.createLinearGradient(0, by, 0, by + bh);
    g.addColorStop(0, "#ff9a4d");
    g.addColorStop(0.45, "#f47a1f");
    g.addColorStop(1, "#c25a0e");
    ctx.fillStyle = g;
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = "rgba(80,30,0,.25)";
    ctx.fillRect(bx, by + bh - 34, bw, 34);
    // ribs
    ctx.strokeStyle = "rgba(110,45,0,.4)";
    ctx.lineWidth = 3;
    for (let i = 1; i < 8; i++) {
      const x = bx + (i * bw) / 8;
      ctx.beginPath(); ctx.moveTo(x, by + 8); ctx.lineTo(x, by + bh - 8); ctx.stroke();
    }
    // top rail
    ctx.fillStyle = "#a84e0c";
    ctx.fillRect(bx - 5, by - 9, bw + 10, 11);
    ctx.fillStyle = "rgba(255,255,255,.25)";
    ctx.fillRect(bx - 5, by - 9, bw + 10, 3);
    // brand
    ctx.fillStyle = "rgba(92,36,0,.72)";
    ctx.font = "700 44px Oswald, Impact, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("KORSHALUK", bx + bw / 2, by + bh / 2 + 4);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    // rear hazard panel + chute + tail light
    stripes(ctx, bx + 2, by + 52, 30, 108, 9);
    ctx.fillStyle = "#22262c";
    ctx.fillRect(bx - 20, by + bh - 64, 24, 58);
    ctx.fillStyle = "#c81e28";
    ctx.fillRect(bx - 4, by + bh - 98, 8, 22);

    // ---- cab
    const cy = -335, ch = 230;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(184, cy);
    ctx.lineTo(210, cy + 56);
    ctx.lineTo(210, cy + ch);
    ctx.lineTo(0, cy + ch);
    ctx.closePath();
    const cg = ctx.createLinearGradient(0, cy, 0, cy + ch);
    cg.addColorStop(0, "#ffa055");
    cg.addColorStop(0.5, "#f47a1f");
    cg.addColorStop(1, "#bf5710");
    ctx.fillStyle = cg;
    ctx.fill();
    // side window
    const wg = ctx.createLinearGradient(0, cy + 16, 0, cy + 96);
    wg.addColorStop(0, "#31465c");
    wg.addColorStop(1, "#0e151d");
    ctx.fillStyle = wg;
    ctx.fillRect(96, cy + 18, 96, 78);
    // windshield edge
    ctx.strokeStyle = "#10161e";
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(186, cy + 4); ctx.lineTo(206, cy + 52); ctx.stroke();
    // glass reflection
    ctx.fillStyle = "rgba(255,255,255,.14)";
    ctx.beginPath();
    ctx.moveTo(100, cy + 92); ctx.lineTo(140, cy + 22);
    ctx.lineTo(158, cy + 22); ctx.lineTo(118, cy + 92);
    ctx.closePath(); ctx.fill();
    // door seam + handle
    ctx.strokeStyle = "rgba(100,40,0,.5)";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(84, cy + 8, 118, ch - 22);
    ctx.fillStyle = "#3a2a1a";
    ctx.fillRect(178, cy + 112, 22, 7);
    // mirror
    ctx.strokeStyle = "#1a1e23";
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(206, cy + 40); ctx.lineTo(232, cy + 26); ctx.stroke();
    ctx.fillStyle = "#14181d";
    ctx.fillRect(226, cy + 8, 14, 40);
    // grill lines
    ctx.fillStyle = "rgba(40,20,0,.55)";
    for (let i = 0; i < 3; i++) ctx.fillRect(198, cy + 140 + i * 9, 12, 4);
    // headlight + glow
    const hl = ctx.createRadialGradient(204, cy + 178, 2, 204, cy + 178, 26);
    hl.addColorStop(0, "rgba(255,244,214,.95)");
    hl.addColorStop(1, "rgba(255,230,170,0)");
    ctx.fillStyle = hl;
    ctx.beginPath(); ctx.arc(204, cy + 178, 26, 0, TAU); ctx.fill();
    ctx.fillStyle = "#fff3d6";
    ctx.fillRect(196, cy + 170, 14, 18);

    // ---- beacon bar (flashing)
    ctx.fillStyle = "#181c21";
    ctx.fillRect(56, cy - 12, 96, 12);
    const on = Math.sin(t * 7) > 0;
    [76, 130].forEach((b) => {
      ctx.fillStyle = on ? "#ffbf3f" : "#a06a12";
      ctx.beginPath();
      ctx.ellipse(b, cy - 14, 15, 13, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "rgba(255,220,150,.9)";
      ctx.beginPath();
      ctx.ellipse(b, cy - 18, 7, 5, 0, Math.PI, 0);
      ctx.fill();
      if (on) {
        const bg = ctx.createRadialGradient(b, cy - 16, 2, b, cy - 16, 60);
        bg.addColorStop(0, "rgba(255,170,40,.5)");
        bg.addColorStop(1, "rgba(255,170,40,0)");
        ctx.fillStyle = bg;
        ctx.beginPath(); ctx.arc(b, cy - 16, 60, 0, TAU); ctx.fill();
      }
    });

    // ---- plow blade (front)
    ctx.strokeStyle = "#262b32";
    ctx.lineWidth = 15;
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(212, -102); ctx.lineTo(288, -96); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(212, -84); ctx.lineTo(300, -46); ctx.stroke();
    ctx.lineCap = "butt";
    // moldboard
    ctx.beginPath();
    ctx.moveTo(272, -188);
    ctx.lineTo(330, -178);
    ctx.quadraticCurveTo(348, -92, 352, -8);
    ctx.lineTo(296, -6);
    ctx.closePath();
    const bg2 = ctx.createLinearGradient(272, 0, 352, 0);
    bg2.addColorStop(0, "#e06c12");
    bg2.addColorStop(0.55, "#ff8c33");
    bg2.addColorStop(1, "#c85a0d");
    ctx.fillStyle = bg2;
    ctx.fill();
    // hazard strip on top of blade
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(272, -188); ctx.lineTo(330, -178);
    ctx.lineTo(336, -140); ctx.lineTo(274, -150);
    ctx.closePath(); ctx.clip();
    stripes(ctx, 268, -192, 74, 56, 10);
    ctx.restore();
    // near-side plate
    ctx.fillStyle = "#b8520c";
    ctx.beginPath();
    ctx.moveTo(272, -188); ctx.lineTo(272, -6); ctx.lineTo(296, -6);
    ctx.closePath(); ctx.fill();
    // wear edge
    ctx.strokeStyle = "#33383f";
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(296, -3); ctx.lineTo(352, -5); ctx.stroke();

    ctx.restore();
  }

  window.drawPlowTruck = drawPlowTruck;
})();

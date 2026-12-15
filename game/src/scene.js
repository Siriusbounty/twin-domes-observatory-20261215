// Procedural observatory night scene, drawn fresh on a 2D canvas.
// Both panels call this with the same seed; the right panel additionally
// passes a Set of difference ids whose altered variant should be drawn.
// One focal read for thumbnails: big moon (left) + twin domes (right).

import { streamFor, range } from "./rng.js";
import { PANEL_W as W, PANEL_H as H } from "./differences.js";

function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function rr(ctx, x, y, w, h, r, fill) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function drawSky(ctx, v) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#0a1440"); g.addColorStop(0.45, "#123063");
  g.addColorStop(0.75, "#17506b"); g.addColorStop(1, "#1b5f63");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // Aurora ribbons — teal/green normally, magenta/violet when altered.
  const hues = v.has("auroraHue")
    ? ["rgba(255,92,200,.26)", "rgba(168,85,247,.20)", "rgba(255,150,120,.13)"]
    : ["rgba(45,255,190,.22)", "rgba(45,212,191,.16)", "rgba(125,211,252,.11)"];
  hues.forEach((color, band) => {
    ctx.beginPath();
    const baseY = 104 + band * 26;
    ctx.moveTo(-10, baseY + 26);
    for (let x = -10; x <= W + 10; x += 28) {
      ctx.lineTo(x, baseY + Math.sin(x / 74 + band * 1.7) * 17 - band * 4);
    }
    for (let x = W + 10; x >= -10; x -= 28) {
      ctx.lineTo(x, baseY + 27 + Math.sin(x / 74 + band * 1.7) * 17);
    }
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  });
}

function drawStars(ctx, seed, v) {
  const rng = streamFor(seed, "stars");
  for (let i = 0; i < 150; i++) {
    const x = rng() * W, y = rng() * 300, r = range(rng, 0.6, 1.9);
    ctx.globalAlpha = range(rng, 0.35, 1);
    circle(ctx, x, y, r, rng() > 0.85 ? "#ffe9a8" : "#eaf1ff");
  }
  ctx.globalAlpha = 1;
  // The one bright sparkle star — gold normally, cyan when altered.
  const sx = 158, sy = 172, col = v.has("starColor") ? "#4de8ff" : "#ffd94d";
  glow(ctx, sx, sy, 30, v.has("starColor") ? "rgba(77,232,255,.45)" : "rgba(255,217,77,.45)");
  ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(sx - 15, sy); ctx.lineTo(sx + 15, sy);
  ctx.moveTo(sx, sy - 15); ctx.lineTo(sx, sy + 15);
  ctx.stroke();
  circle(ctx, sx, sy, 4.5, "#ffffff");
}

function drawMoon(ctx, v) {
  const x = 88, y = 80, r = 37;
  glow(ctx, x, y, 86, "rgba(255,240,190,.38)");
  const g = ctx.createRadialGradient(x - 12, y - 14, 6, x, y, r);
  g.addColorStop(0, "#fffbe8"); g.addColorStop(0.75, "#f7e7b4"); g.addColorStop(1, "#e8cf8e");
  circle(ctx, x, y, r, g);
  // Craters
  [[-12, 6, 7], [10, -14, 5.5], [14, 14, 6], [-4, -22, 4], [22, -2, 4]].forEach(([dx, dy, cr]) => {
    circle(ctx, x + dx, y + dy, cr, "rgba(196,164,96,.45)");
    circle(ctx, x + dx - 1.5, y + dy - 1.5, cr * 0.72, "rgba(255,248,214,.5)");
  });
  if (v.has("moonPhase")) {
    // Bite a crescent out of the right side with sky-coloured shadow.
    const sg = ctx.createLinearGradient(x, y - r, x + r, y + r);
    sg.addColorStop(0, "#0d1a4c"); sg.addColorStop(1, "#14356a");
    circle(ctx, x + 24, y - 7, 31, sg);
    ctx.strokeStyle = "rgba(255,244,200,.55)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x + 24, y - 7, 31, Math.PI * 0.62, Math.PI * 1.42); ctx.stroke();
  }
}

function drawComet(ctx, v) {
  const hx = 258, hy = 46;
  const tail = v.has("cometTail") ? 36 : 96; // altered: tail shrinks hard
  const tx = hx - tail, ty = hy + tail * 0.5;
  const g = ctx.createLinearGradient(hx, hy, tx, ty);
  g.addColorStop(0, "rgba(210,248,255,.98)"); g.addColorStop(0.55, "rgba(125,211,252,.55)");
  g.addColorStop(1, "rgba(125,211,252,0)");
  // Wide bright tail wedge + a thinner second streamer
  poly(ctx, [[hx + 3, hy - 9], [tx, ty], [hx - 7, hy + 11]], g);
  poly(ctx, [[hx, hy + 4], [tx + 14, ty + 16], [hx - 9, hy + 12]], "rgba(165,243,252,.35)");
  glow(ctx, hx, hy, 34, "rgba(165,243,252,.75)");
  circle(ctx, hx, hy, 9, "#f0fdff");
  circle(ctx, hx - 2.5, hy - 2.5, 4, "#ffffff");
}

function drawConstellation(ctx, v) {
  const pts = [[292, 120], [316, 86], [344, 106], [372, 72], [394, 102]];
  const missing = v.has("constellationStar") ? 2 : -1;
  ctx.strokeStyle = "rgba(190,215,255,.55)"; ctx.lineWidth = 1.6;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  pts.forEach(([x, y], i) => {
    if (i === missing) return;
    if (i === 0 || i === missing + 1) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke(); ctx.setLineDash([]);
  pts.forEach(([x, y], i) => {
    if (i === missing) return;
    glow(ctx, x, y, 13, "rgba(210,230,255,.5)");
    circle(ctx, x, y, 3.6, "#ffffff");
  });
}

function drawPlanet(ctx, v) {
  const x = 502, y = 84;
  glow(ctx, x, y, 44, "rgba(255,180,140,.30)");
  if (!v.has("planetRing")) {
    ctx.strokeStyle = "rgba(255,214,165,.9)"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(x, y + 3, 38, 11, -0.32, Math.PI * 0.95, Math.PI * 2.05); ctx.stroke();
  }
  const g = ctx.createRadialGradient(x - 7, y - 8, 3, x, y, 21);
  g.addColorStop(0, "#ffd9b0"); g.addColorStop(0.6, "#f49a6b"); g.addColorStop(1, "#c95f4a");
  circle(ctx, x, y, 20, g);
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = "rgba(255,235,205,.5)";
  ctx.fillRect(x - 20, y - 9, 40, 5); ctx.fillRect(x - 20, y + 4, 40, 6);
  ctx.restore();
  if (!v.has("planetRing")) {
    ctx.strokeStyle = "#ffe3ba"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(x, y + 3, 38, 11, -0.32, Math.PI * 0.02, Math.PI * 0.92); ctx.stroke();
  }
}

function drawSatellite(ctx, v) {
  const x = v.has("satellitePos") ? 480 : 446;
  const y = v.has("satellitePos") ? 184 : 154;
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.5);
  ctx.fillStyle = "#3b82c4";
  rr(ctx, -27, -6, 19, 12, 2, "#3b82c4"); rr(ctx, 8, -6, 19, 12, 2, "#3b82c4");
  ctx.strokeStyle = "rgba(190,225,255,.8)"; ctx.lineWidth = 1;
  [-21, -15, 14, 20].forEach((lx) => { ctx.beginPath(); ctx.moveTo(lx, -6); ctx.lineTo(lx, 6); ctx.stroke(); });
  rr(ctx, -8, -8, 16, 16, 3, "#d7e3f5");
  circle(ctx, 0, 0, 3.4, "#f59e0b");
  ctx.restore();
  glow(ctx, x, y - 12, 12, "rgba(255,93,108,.55)");
  circle(ctx, x, y - 12, 2.6, "#ff5d6c");
}

function drawBalloon(ctx, v) {
  const x = 52, y = 210;
  const main = v.has("balloonColor") ? "#14b8a6" : "#e8455a";
  const alt = v.has("balloonColor") ? "#f0fdfa" : "#ffe3a3";
  glow(ctx, x, y, 40, "rgba(255,190,150,.18)");
  ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, 21, 25, 0, 0, Math.PI * 2); ctx.clip();
  for (let i = -2; i <= 2; i++) { ctx.fillStyle = i % 2 ? alt : main; ctx.fillRect(x + i * 9 - 4.5, y - 26, 9, 52); }
  ctx.restore();
  ctx.strokeStyle = "rgba(20,24,50,.7)"; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.ellipse(x, y, 21, 25, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 9, y + 22); ctx.lineTo(x - 6, y + 36);
  ctx.moveTo(x + 9, y + 22); ctx.lineTo(x + 6, y + 36); ctx.stroke();
  rr(ctx, x - 8, y + 36, 16, 11, 2, "#8a5a33");
  circle(ctx, x, y + 34, 3.4, "#ffd94d"); // tiny burner flame
}

function pine(ctx, x, baseY, h, tone = "#14532d") {
  ctx.fillStyle = "#5b3a22"; ctx.fillRect(x - 2.5, baseY - 8, 5, 9);
  const w = h * 0.42;
  for (let i = 0; i < 3; i++) {
    const ty = baseY - 6 - i * h * 0.27, tw = w * (1 - i * 0.24);
    poly(ctx, [[x - tw / 2, ty], [x + tw / 2, ty], [x, ty - h * 0.42]], i === 2 ? "#1a6b3c" : tone);
  }
  // Snow dusting on the top tier
  poly(ctx, [[x - w * 0.13, baseY - 6 - h * 0.78], [x + w * 0.13, baseY - 6 - h * 0.78], [x, baseY - 6 - h * 0.96]], "rgba(240,248,255,.85)");
}

function drawMountains(ctx, seed, v) {
  // Far range
  poly(ctx, [[-10, 360], [70, 272], [140, 330], [196, 252], [268, 336], [330, 282], [420, 352], [500, 296], [570, 360]],
    "#26356e");
  // Near range, left — the snow-capped peak is a difference site.
  poly(ctx, [[-10, 392], [60, 310], [120, 356], [196, 262], [262, 352], [310, 392]], "#1b2a57");
  if (!v.has("snowCap")) {
    poly(ctx, [[172, 292], [196, 262], [221, 293], [207, 286], [196, 296], [184, 285]], "#eef6ff");
  } else {
    poly(ctx, [[182, 282], [196, 262], [210, 283], [196, 276]], "#3a4a86");
  }
  poly(ctx, [[42, 328], [60, 310], [79, 329], [68, 323], [59, 331], [50, 322]], "#dbeafe");
  // Ridge shading strokes
  ctx.strokeStyle = "rgba(140,170,235,.28)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(196, 262); ctx.lineTo(228, 330); ctx.moveTo(60, 310); ctx.lineTo(92, 362); ctx.stroke();

  const rng = streamFor(seed, "ridge-pines");
  for (let i = 0; i < 16; i++) pine(ctx, range(rng, 6, 300), range(rng, 366, 392), range(rng, 26, 44), "#123f2a");
}

function drawGround(ctx, seed) {
  const g = ctx.createLinearGradient(0, 372, 0, H);
  g.addColorStop(0, "#dbeafe"); g.addColorStop(0.35, "#b9d2f2"); g.addColorStop(1, "#8fb0dd");
  ctx.beginPath();
  ctx.moveTo(0, 388);
  ctx.quadraticCurveTo(150, 368, 320, 384);
  ctx.quadraticCurveTo(460, 396, W, 386);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
  ctx.fillStyle = g; ctx.fill();
  // Path from the observatory door
  poly(ctx, [[392, 396], [414, 396], [428, H], [378, H]], "rgba(240,246,255,.75)");
  const rng = streamFor(seed, "snow-sparkle");
  for (let i = 0; i < 60; i++) circle(ctx, rng() * W, 384 + rng() * 34, range(rng, 0.8, 1.8), "rgba(255,255,255,.9)");
}

function warmWindow(ctx, x, y, w, h, lit = true) {
  rr(ctx, x - 2, y - 2, w + 4, h + 4, 3, "#2c3560");
  if (lit) {
    glow(ctx, x + w / 2, y + h / 2, w * 1.15, "rgba(255,190,80,.4)");
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, "#ffe9a8"); g.addColorStop(1, "#ffb84d");
    rr(ctx, x, y, w, h, 2, g);
  } else {
    rr(ctx, x, y, w, h, 2, "#16224d");
    ctx.strokeStyle = "rgba(150,180,240,.5)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x + 2, y + h - 3); ctx.lineTo(x + w - 5, y + 3); ctx.stroke();
  }
  ctx.strokeStyle = "rgba(44,53,96,.85)"; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2);
  ctx.stroke();
}

function drawObservatory(ctx, v) {
  // Annex (left wing) with chimney
  rr(ctx, 268, 322, 78, 72, 4, "#46538c");
  poly(ctx, [[260, 324], [307, 296], [354, 324]], "#5b6cae");
  poly(ctx, [[260, 324], [307, 296], [354, 324], [344, 324], [307, 303], [270, 324]], "#e8f1ff");
  rr(ctx, 262, 292, 15, 30, 2, "#6b4a3a"); // chimney
  rr(ctx, 259, 288, 21, 7, 2, "#8a5a44");
  warmWindow(ctx, 284, 340, 18, 22);
  warmWindow(ctx, 316, 340, 18, 22);

  // Chimney smoke — three fat puffs, or one thin wisp when altered.
  const puffs = v.has("smokePuffs") ? [[270, 272, 6]] : [[270, 276, 8], [262, 260, 11], [250, 242, 14]];
  puffs.forEach(([x, y, r]) => {
    circle(ctx, x, y, r, "rgba(226,236,255,.72)");
    circle(ctx, x - r * 0.35, y - r * 0.3, r * 0.62, "rgba(248,251,255,.8)");
  });

  // Main hall
  rr(ctx, 338, 306, 168, 90, 5, "#52619e");
  ctx.fillStyle = "rgba(255,255,255,.10)"; ctx.fillRect(338, 306, 168, 10);
  // Stone courses
  ctx.strokeStyle = "rgba(30,40,84,.35)"; ctx.lineWidth = 1.4;
  for (let y = 330; y < 396; y += 16) { ctx.beginPath(); ctx.moveTo(340, y); ctx.lineTo(504, y); ctx.stroke(); }

  // Small twin dome (right) behind the hall roofline
  ctx.beginPath(); ctx.arc(484, 306, 37, Math.PI, 0); ctx.closePath();
  const dg2 = ctx.createLinearGradient(447, 269, 521, 306);
  dg2.addColorStop(0, "#d5e2fa"); dg2.addColorStop(1, "#7d92c9");
  ctx.fillStyle = dg2; ctx.fill();
  ctx.strokeStyle = "rgba(70,90,150,.4)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(484, 306, 37, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = "#31406f"; ctx.fillRect(478, 262, 12, 24); // its slit
  circle(ctx, 484, 260, 3.4, "#ffd94d");

  // Great dome
  const cx = 405, cy = 310, R = 92;
  ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, 0); ctx.closePath();
  const dg = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy);
  dg.addColorStop(0, "#e6efff"); dg.addColorStop(0.45, "#a9bde6"); dg.addColorStop(1, "#6d84bd");
  ctx.fillStyle = dg; ctx.fill();
  // Dome ribs + snow rim
  ctx.strokeStyle = "rgba(70,90,150,.45)"; ctx.lineWidth = 2;
  [-0.62, -0.3, 0.3, 0.62].forEach((t) => {
    ctx.beginPath();
    ctx.moveTo(cx + Math.sin(t) * R * 0.98, cy - Math.cos(t) * R * 0.98 + 4);
    ctx.quadraticCurveTo(cx + Math.sin(t) * R * 1.02, cy - R * 0.45, cx + Math.sin(t) * R, cy);
    ctx.stroke();
  });
  ctx.fillStyle = "#f2f8ff"; ctx.fillRect(cx - R - 3, cy - 5, R * 2 + 6, 9);
  rr(ctx, cx - R - 3, cy - 5, R * 2 + 6, 9, 4, "#f2f8ff");

  // Telescope slit + telescope (angle is a difference)
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, 0); ctx.closePath(); ctx.clip();
  ctx.fillStyle = "#141d42";
  ctx.save(); ctx.translate(cx + 34, cy - 62); ctx.rotate(0.62);
  ctx.fillRect(-11, -58, 22, 92); ctx.restore();
  ctx.restore();
  const ang = v.has("telescopeAngle") ? -0.18 : -0.78; // shallow vs steep
  ctx.save(); ctx.translate(cx + 38, cy - 66); ctx.rotate(ang);
  glow(ctx, 52, 0, 20, "rgba(165,243,252,.35)");
  rr(ctx, -16, -9, 74, 18, 8, "#2b3a6e");
  rr(ctx, 34, -11, 26, 22, 7, "#f59e0b");
  circle(ctx, 60, 0, 8, "#a5f3fc");
  circle(ctx, 60, 0, 4, "#ecfeff");
  rr(ctx, -26, -5, 12, 10, 3, "#94a3c8");
  ctx.restore();

  // Flag on the dome crown — direction flips when altered.
  ctx.strokeStyle = "#dbe6ff"; ctx.lineWidth = 3; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(cx, cy - R + 2); ctx.lineTo(cx, 128); ctx.stroke();
  circle(ctx, cx, 126, 4, "#ffd94d");
  const dir = v.has("flagDirection") ? -1 : 1;
  ctx.beginPath();
  ctx.moveTo(cx, 130);
  ctx.quadraticCurveTo(cx + dir * 18, 126, cx + dir * 34, 133);
  ctx.quadraticCurveTo(cx + dir * 18, 141, cx, 146);
  ctx.closePath(); ctx.fillStyle = "#e8455a"; ctx.fill();
  circle(ctx, cx + dir * 12, 137, 3.4, "#ffffff");

  // Clock on the hall's left tower face
  const kx = 348, ky = 326;
  glow(ctx, kx, ky, 30, "rgba(255,230,170,.35)");
  circle(ctx, kx, ky, 17, "#f8f3df");
  ctx.strokeStyle = "#31406f"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(kx, ky, 17, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    circle(ctx, kx + Math.sin(a) * 13, ky - Math.cos(a) * 13, 1.4, "#31406f");
  }
  const [hh, mm] = v.has("clockHands") ? [4.6, 35] : [10.15, 10];
  const ha = ((hh % 12) / 12) * Math.PI * 2, ma = (mm / 60) * Math.PI * 2;
  ctx.strokeStyle = "#1e2a52"; ctx.lineCap = "round";
  ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(kx + Math.sin(ha) * 8.5, ky - Math.cos(ha) * 8.5); ctx.stroke();
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(kx + Math.sin(ma) * 12.5, ky - Math.cos(ma) * 12.5); ctx.stroke();
  circle(ctx, kx, ky, 2.2, "#e8455a");

  // Hall windows — the right pair goes dark when altered.
  warmWindow(ctx, 380, 322, 17, 21);
  warmWindow(ctx, 448, 318, 19, 24, !v.has("windowLit"));
  warmWindow(ctx, 476, 318, 19, 24, !v.has("windowLit"));

  // Door — shut with a wreath, or open spilling light.
  const dx = 402, dy = 396;
  if (v.has("doorOpen")) {
    glow(ctx, dx, dy - 22, 46, "rgba(255,190,80,.5)");
    rr(ctx, dx - 15, dy - 46, 30, 46, 12, "#3a2a12");
    const lg = ctx.createLinearGradient(0, dy - 46, 0, dy);
    lg.addColorStop(0, "#ffe9a8"); lg.addColorStop(1, "#ffab3d");
    rr(ctx, dx - 12, dy - 43, 24, 43, 10, lg);
    poly(ctx, [[dx - 12, dy], [dx + 12, dy], [dx + 26, H], [dx - 26, H]], "rgba(255,205,110,.45)");
    ctx.save(); ctx.translate(dx + 13, dy - 23); ctx.transform(0.42, 0, 0, 1, 0, 0);
    rr(ctx, 0, -23, 26, 46, 4, "#7c4a26"); ctx.restore();
  } else {
    rr(ctx, dx - 15, dy - 46, 30, 46, 12, "#7c4a26");
    ctx.strokeStyle = "rgba(60,34,14,.7)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(dx, dy - 44); ctx.lineTo(dx, dy - 2); ctx.stroke();
    circle(ctx, dx + 8, dy - 22, 3, "#ffd94d");
    // Wreath
    ctx.strokeStyle = "#1a7a45"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(dx, dy - 34, 8, 0, Math.PI * 2); ctx.stroke();
    circle(ctx, dx, dy - 42, 2.6, "#e8455a"); circle(ctx, dx - 7, dy - 29, 2.4, "#e8455a");
    circle(ctx, dx + 7, dy - 29, 2.4, "#ffd94d");
  }
  rr(ctx, dx - 20, dy - 3, 40, 5, 2, "#e8f1ff"); // snowy step
}

function drawCat(ctx, v) {
  // Roof cat on the annex — tail up and proud, or curled when altered.
  const x = 312, y = 302;
  ctx.strokeStyle = "#2b2f45"; ctx.lineCap = "round";
  ctx.lineWidth = 6;
  ctx.beginPath();
  if (v.has("catTail")) {
    ctx.moveTo(x + 12, y + 6);
    ctx.quadraticCurveTo(x + 30, y + 10, x + 28, y - 4);
  } else {
    ctx.moveTo(x + 12, y + 4);
    ctx.quadraticCurveTo(x + 26, y - 12, x + 20, y - 28);
  }
  ctx.stroke();
  // Body + head silhouette with amber eyes
  ctx.fillStyle = "#2b2f45";
  ctx.beginPath(); ctx.ellipse(x, y + 2, 15, 11, 0, 0, Math.PI * 2); ctx.fill();
  circle(ctx, x - 11, y - 9, 9.5, "#2b2f45");
  poly(ctx, [[x - 19, y - 14], [x - 16, y - 24], [x - 11, y - 16]], "#2b2f45");
  poly(ctx, [[x - 9, y - 16], [x - 4, y - 25], [x - 1, y - 14]], "#2b2f45");
  circle(ctx, x - 14, y - 10, 1.9, "#ffc94d");
  circle(ctx, x - 7, y - 10, 1.9, "#ffc94d");
  ctx.strokeStyle = "rgba(230,238,255,.65)"; ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - 20, y - 6); ctx.lineTo(x - 27, y - 8);
  ctx.moveTo(x - 20, y - 4); ctx.lineTo(x - 27, y - 2);
  ctx.stroke();
}

function drawForeground(ctx, seed, v) {
  // Pine cluster, left — one extra tree appears when altered.
  pine(ctx, 66, 398, 78); pine(ctx, 140, 402, 88); pine(ctx, 96, 406, 58);
  if (v.has("pineCount")) pine(ctx, 112, 400, 96, "#175c34");

  // Owl on a branch — eyes open, or squeezed shut when altered.
  const ox = 238, oy = 348;
  ctx.strokeStyle = "#5b3a22"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(ox - 34, oy + 20); ctx.quadraticCurveTo(ox, oy + 12, ox + 36, oy + 18); ctx.stroke();
  pine(ctx, ox + 44, 402, 84);
  ctx.fillStyle = "#8a5a33";
  ctx.beginPath(); ctx.ellipse(ox, oy, 14, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#e8d3ae";
  ctx.beginPath(); ctx.ellipse(ox, oy + 6, 9, 11, 0, 0, Math.PI * 2); ctx.fill();
  poly(ctx, [[ox - 13, oy - 13], [ox - 10, oy - 24], [ox - 4, oy - 15]], "#8a5a33");
  poly(ctx, [[ox + 13, oy - 13], [ox + 10, oy - 24], [ox + 4, oy - 15]], "#8a5a33");
  if (v.has("owlEyes")) {
    ctx.strokeStyle = "#3a2a12"; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(ox - 6, oy - 7, 4.4, Math.PI * 0.15, Math.PI * 0.85);
    ctx.moveTo(ox + 10.4, oy - 7);
    ctx.arc(ox + 6, oy - 7, 4.4, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  } else {
    circle(ctx, ox - 6, oy - 8, 5.6, "#ffffff"); circle(ctx, ox + 6, oy - 8, 5.6, "#ffffff");
    circle(ctx, ox - 6, oy - 8, 3.1, "#f59e0b"); circle(ctx, ox + 6, oy - 8, 3.1, "#f59e0b");
    circle(ctx, ox - 6, oy - 8, 1.5, "#1c1408"); circle(ctx, ox + 6, oy - 8, 1.5, "#1c1408");
  }
  poly(ctx, [[ox - 3.4, oy - 2], [ox + 3.4, oy - 2], [ox, oy + 3]], "#f59e0b");

  // Signpost — arrow board flips direction when altered.
  const sx = 168, sy = 382;
  ctx.fillStyle = "#6b4a2a"; ctx.fillRect(sx - 3, sy - 26, 6, 44);
  const dir = v.has("signArrow") ? -1 : 1;
  ctx.save(); ctx.translate(sx, sy - 20); ctx.scale(dir, 1);
  poly(ctx, [[-24, -9], [16, -9], [30, 0], [16, 9], [-24, 9]], "#8a5a33");
  ctx.strokeStyle = "rgba(50,30,10,.6)"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-24, -9); ctx.lineTo(16, -9); ctx.lineTo(30, 0); ctx.lineTo(16, 9); ctx.lineTo(-24, 9); ctx.closePath(); ctx.stroke();
  // Painted star on the board
  ctx.fillStyle = "#ffe9a8";
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 3 : 7;
    const px = -4 + Math.cos(a) * r, py = Math.sin(a) * r;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
  ctx.restore();
  circle(ctx, sx, sy - 29, 4, "#e8f1ff"); // snow cap on post

  // Lantern by the path — warm amber, or eerie green when altered.
  const lx = 522, ly = 362;
  ctx.strokeStyle = "#232c52"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(lx, 402); ctx.lineTo(lx, ly - 22); ctx.stroke();
  const lamp = v.has("lanternColor") ? "#3dff9a" : "#ffb84d";
  glow(ctx, lx, ly, 44, v.has("lanternColor") ? "rgba(61,255,154,.5)" : "rgba(255,184,77,.5)");
  poly(ctx, [[lx - 13, ly - 14], [lx + 13, ly - 14], [lx, ly - 26]], "#232c52");
  rr(ctx, lx - 10, ly - 14, 20, 26, 3, lamp);
  rr(ctx, lx - 5, ly - 9, 10, 16, 2, "#fffbe8");
  ctx.strokeStyle = "#232c52"; ctx.lineWidth = 2.4;
  ctx.strokeRect(lx - 10, ly - 14, 20, 26);
}

// Draw the whole scene. `variants` is a Set of difference ids to alter.
export function drawScene(ctx, seed, variants = new Set()) {
  ctx.clearRect(0, 0, W, H);
  drawSky(ctx, variants);
  drawStars(ctx, seed, variants);
  drawMoon(ctx, variants);
  drawComet(ctx, variants);
  drawConstellation(ctx, variants);
  drawPlanet(ctx, variants);
  drawSatellite(ctx, variants);
  drawBalloon(ctx, variants);
  drawMountains(ctx, seed, variants);
  drawGround(ctx, seed);
  drawObservatory(ctx, variants);
  drawCat(ctx, variants);
  drawForeground(ctx, seed, variants);
  // Gentle vignette to seat the panels
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(4,6,24,.34)");
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}

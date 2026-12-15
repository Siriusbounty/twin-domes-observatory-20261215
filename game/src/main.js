// Twin Domes — game state, rendering, input, timer, scoring, staging shots.
// Two panels show the same seeded observatory night; the right one carries
// the planted differences. Click either panel to mark a find.

import { generateLevel, LEVEL_NAMES, PANEL_W, PANEL_H } from "./differences.js";
import { drawScene } from "./scene.js";
import * as sfx from "./audio.js";

const $ = (id) => document.getElementById(id);
const canvases = [$("panel-left"), $("panel-right")];
const ctxs = canvases.map((c) => c.getContext("2d"));

const SHOT = new URLSearchParams(location.hash.slice(1)).get("shot");
const BASE_SEED = SHOT ? 20261215 : (Date.now() % 1000000000);

const state = {
  mode: "start", // start | playing | paused | levelDone | gameOver | win
  levelIndex: 0,
  seed: BASE_SEED,
  level: null,          // generateLevel() result
  found: new Map(),     // diffId -> find order (1-based)
  score: 0,
  levelStartScore: 0,
  combo: 0,
  hints: 3,
  timeLeft: 0,
  wrongMarks: [],       // {panel,x,y,at}
  particles: [],        // sparkle burst bits
  hintDiff: null,
  hintUntil: 0,
  crosshair: { panel: 0, x: PANEL_W / 2, y: PANEL_H / 2, visible: false },
  lastTickSecond: -1,
  frozen: Boolean(SHOT),
};

let sceneLeft = null, sceneRight = null; // pre-rendered panel art

function prerender() {
  const mk = (variants) => {
    const c = document.createElement("canvas");
    c.width = PANEL_W; c.height = PANEL_H;
    drawScene(c.getContext("2d"), state.seed, variants);
    return c;
  };
  sceneLeft = mk(new Set());
  sceneRight = mk(new Set(state.level.diffs.map((d) => d.id)));
}

function loadLevel(levelIndex, seed) {
  state.levelIndex = levelIndex;
  state.seed = seed;
  state.level = generateLevel(seed, levelIndex);
  state.found = new Map();
  state.combo = 0;
  state.hints = 3;
  state.timeLeft = state.level.timeLimit;
  state.wrongMarks = [];
  state.particles = [];
  state.hintDiff = null;
  state.lastTickSecond = -1;
  prerender();
  syncHud();
}

function leftCount() { return state.level.count - state.found.size; }

function syncHud(pop = false) {
  $("left-count").textContent = leftCount();
  $("level-name").textContent = `${state.levelIndex + 1} · ${LEVEL_NAMES[state.levelIndex]}`;
  $("score").textContent = state.score.toLocaleString("en-US");
  $("combo").textContent = state.combo >= 2 ? `×${state.combo} combo` : "";
  $("hints").textContent = `×${state.hints}`;
  $("hint-btn").disabled = state.hints <= 0 || state.mode !== "playing";
  $("found-label").textContent = `Found ${state.found.size} of ${state.level.count}`;
  const dots = $("level-dots");
  dots.innerHTML = "";
  for (let i = 0; i < 6; i++) {
    const el = document.createElement("i");
    el.className = i < state.levelIndex ? "done" : i === state.levelIndex ? "now" : "";
    dots.appendChild(el);
  }
  if (pop) {
    const c = $("counter");
    c.classList.remove("pop"); void c.offsetWidth; c.classList.add("pop");
  }
  syncTimer();
}

function syncTimer() {
  const t = Math.max(0, Math.ceil(state.timeLeft));
  $("time").textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
  const frac = Math.max(0, state.timeLeft / state.level.timeLimit);
  const fill = $("time-fill");
  fill.style.width = `${frac * 100}%`;
  const low = state.timeLeft <= 15 && state.mode === "playing";
  fill.classList.toggle("low", low);
  $("time").classList.toggle("low", low);
  // The big counter itself turns urgent so time pressure reads at a glance.
  $("counter").classList.toggle("urgent", low);
}

let toastTimer = 0;
function toast(msg, ms = 2200) {
  const el = $("toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, ms);
}

function showOverlay({ eyebrow, title, text, button }) {
  $("overlay-eyebrow").textContent = eyebrow;
  $("overlay-title").textContent = title;
  $("overlay-text").textContent = text;
  $("overlay-btn").textContent = button;
  $("overlay").hidden = false;
}
function hideOverlay() { $("overlay").hidden = true; }

function startGame() {
  sfx.unlockAudio();
  state.score = 0;
  state.levelStartScore = 0;
  loadLevel(0, BASE_SEED + Math.floor(Math.random() * 100000));
  state.mode = "playing";
  hideOverlay();
  syncHud();
  toast("Level 1 — find 5 differences. The moon is a good place to start… or is it?");
}

function restartLevel() {
  if (!state.level) return;
  sfx.unlockAudio();
  state.score = state.levelStartScore;
  loadLevel(state.levelIndex, state.seed + 104729);
  state.mode = "playing";
  hideOverlay();
  syncHud();
  toast(`Level ${state.levelIndex + 1} reshuffled — fresh sky, same domes.`);
}

function levelComplete() {
  const bonus = Math.ceil(state.timeLeft) * 5;
  state.score += bonus;
  sfx.levelFanfare();
  if (state.levelIndex >= 5) {
    state.mode = "win";
    showOverlay({
      eyebrow: "Zenith reached",
      title: "🏆 Master of the Twin Domes",
      text: `Every lying sky exposed. Final score ${state.score.toLocaleString("en-US")} — the cat, the owl and both domes salute you.`,
      button: "Observe again",
    });
  } else {
    state.mode = "levelDone";
    showOverlay({
      eyebrow: `Level ${state.levelIndex + 1} complete · +${bonus} time bonus`,
      title: `${LEVEL_NAMES[state.levelIndex]} — cleared!`,
      text: `Score ${state.score.toLocaleString("en-US")}. Next: ${LEVEL_NAMES[state.levelIndex + 1]}, with ${[5, 6, 7, 7, 8, 9][state.levelIndex + 1]} differences hiding in a fresh sky.`,
      button: `Start level ${state.levelIndex + 2}`,
    });
  }
  syncHud(true);
}

function gameOver() {
  state.mode = "gameOver";
  sfx.gameOverTone();
  showOverlay({
    eyebrow: "Dawn breaks",
    title: "The night ran out…",
    text: `${leftCount()} difference${leftCount() === 1 ? "" : "s"} stayed hidden on ${LEVEL_NAMES[state.levelIndex]}. Score ${state.score.toLocaleString("en-US")}. The domes will wait for you tomorrow night.`,
    button: "Retry this level",
  });
  syncHud();
}

function burst(x, y) {
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + Math.random() * 0.3;
    const sp = 40 + Math.random() * 90;
    state.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 26,
      born: performance.now(), life: 620 + Math.random() * 320,
      r: 1.6 + Math.random() * 2.6,
    });
  }
}

function markAt(panel, x, y) {
  if (state.mode !== "playing") return;
  sfx.unlockAudio();
  const hit = state.level.diffs.find((d) =>
    !state.found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= Math.max(d.r, 30));
  if (hit) {
    state.combo += 1;
    const gained = 100 + (state.combo - 1) * 25;
    state.score += gained;
    state.found.set(hit.id, state.found.size + 1);
    if (state.hintDiff?.id === hit.id) state.hintDiff = null;
    sfx.foundChime(state.combo);
    burst(hit.x, hit.y);
    toast(`✓ ${hit.name}  +${gained}${state.combo >= 2 ? `  (×${state.combo} combo)` : ""}`);
    syncHud(true);
    if (leftCount() === 0) setTimeout(levelComplete, 650);
    return;
  }
  const already = state.level.diffs.find((d) =>
    state.found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= Math.max(d.r, 30));
  if (already) { toast("Already ringed — that one's yours."); return; }

  state.combo = 0;
  state.score = Math.max(0, state.score - 50);
  state.timeLeft = Math.max(0, state.timeLeft - 5);
  state.wrongMarks.push({ panel, x, y, at: performance.now() });
  sfx.wrongThud();
  const stage = $("stage");
  stage.classList.remove("shake"); void stage.offsetWidth; stage.classList.add("shake");
  toast("✗ Nothing changed there — −5s, −50 pts");
  syncHud();
  if (state.timeLeft <= 0) gameOver();
}

function useHint() {
  if (state.mode !== "playing" || state.hints <= 0) return;
  sfx.unlockAudio();
  const remaining = state.level.diffs.filter((d) => !state.found.has(d.id));
  if (!remaining.length) return;
  state.hints -= 1;
  state.score = Math.max(0, state.score - 75);
  state.hintDiff = remaining[Math.floor(Math.random() * remaining.length)];
  state.hintUntil = performance.now() + 2600;
  sfx.hintPing();
  toast("Hint: watch the pulsing ring — the change is inside it.");
  syncHud();
}

function togglePause() {
  if (state.mode === "playing") {
    state.mode = "paused";
    showOverlay({
      eyebrow: "Paused",
      title: "Clouds roll in…",
      text: "The sky is holding still. Your timer is frozen too.",
      button: "Keep observing",
    });
  } else if (state.mode === "paused") {
    state.mode = "playing";
    hideOverlay();
  }
  syncHud();
}

$("overlay-btn").addEventListener("click", () => {
  sfx.unlockAudio();
  if (state.mode === "start" || state.mode === "win") startGame();
  else if (state.mode === "levelDone") {
    state.levelStartScore = state.score;
    loadLevel(state.levelIndex + 1, state.seed + 7919);
    state.mode = "playing";
    hideOverlay(); syncHud();
    toast(`Level ${state.levelIndex + 1} · ${LEVEL_NAMES[state.levelIndex]} — ${state.level.count} differences.`);
  } else if (state.mode === "gameOver") restartLevel();
  else if (state.mode === "paused") togglePause();
});
$("hint-btn").addEventListener("click", useHint);
$("pause-btn").addEventListener("click", togglePause);
$("restart-btn").addEventListener("click", restartLevel);

canvases.forEach((canvas, panel) => {
  canvas.addEventListener("pointerdown", (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * PANEL_W;
    const y = ((e.clientY - rect.top) / rect.height) * PANEL_H;
    state.crosshair = { panel, x, y, visible: false };
    markAt(panel, x, y);
  });
});

window.addEventListener("keydown", (e) => {
  const ch = state.crosshair;
  const step = e.shiftKey ? 26 : 12;
  if (e.key.startsWith("Arrow")) {
    e.preventDefault();
    ch.visible = true;
    if (e.key === "ArrowLeft") { if (ch.x <= step && ch.panel === 1) { ch.panel = 0; ch.x = PANEL_W - step; } else ch.x -= step; }
    if (e.key === "ArrowRight") { if (ch.x >= PANEL_W - step && ch.panel === 0) { ch.panel = 1; ch.x = step; } else ch.x += step; }
    if (e.key === "ArrowUp") ch.y -= step;
    if (e.key === "ArrowDown") ch.y += step;
    ch.x = Math.max(8, Math.min(PANEL_W - 8, ch.x));
    ch.y = Math.max(8, Math.min(PANEL_H - 8, ch.y));
  } else if (e.key === "Enter" || e.key === " ") {
    if (state.mode === "playing" && ch.visible) { e.preventDefault(); markAt(ch.panel, ch.x, ch.y); }
  } else if (e.key === "h" || e.key === "H") useHint();
  else if (e.key === "p" || e.key === "P") togglePause();
  else if (e.key === "r" || e.key === "R") restartLevel();
});

// ---------- drawing ----------
function drawMarker(ctx, diff, order, now) {
  const r = Math.max(21, Math.min(36, diff.r * 0.82));
  const pulse = 1 + Math.sin(now / 420 + order) * 0.035;
  ctx.save();
  ctx.translate(diff.x, diff.y); ctx.scale(pulse, pulse);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,201,77,.10)"; ctx.fill();
  ctx.lineWidth = 4.5; ctx.strokeStyle = "#ffc94d"; ctx.stroke();
  ctx.lineWidth = 1.6; ctx.strokeStyle = "rgba(255,255,255,.92)";
  ctx.beginPath(); ctx.arc(0, 0, r - 3.6, 0, Math.PI * 2); ctx.stroke();
  // Number badge
  const bx = r * 0.74, by = -r * 0.74;
  ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2);
  ctx.fillStyle = "#ffc94d"; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = "#7a5410"; ctx.stroke();
  ctx.fillStyle = "#241a02";
  ctx.font = "800 13px 'Avenir Next','Segoe UI',system-ui,sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(String(order), bx, by + 0.5);
  // Twinkling sparkles on the ring
  for (let i = 0; i < 3; i++) {
    const a = now / 900 + order * 2.1 + (i * Math.PI * 2) / 3;
    const sx = Math.cos(a) * r, sy = Math.sin(a) * r;
    const s = 4.5 + Math.sin(now / 260 + i * 2) * 1.6;
    ctx.strokeStyle = "rgba(255,240,190,.95)"; ctx.lineWidth = 2; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(sx - s, sy); ctx.lineTo(sx + s, sy);
    ctx.moveTo(sx, sy - s); ctx.lineTo(sx, sy + s);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPanel(panel, now) {
  const ctx = ctxs[panel];
  ctx.drawImage(panel === 0 ? sceneLeft : sceneRight, 0, 0);

  if (state.hintDiff && now < state.hintUntil) {
    const d = state.hintDiff;
    const r = 62 + Math.sin(now / 190) * 9;
    ctx.save();
    ctx.strokeStyle = "rgba(45,212,191,.95)"; ctx.lineWidth = 3.5;
    ctx.setLineDash([12, 9]); ctx.lineDashOffset = -now / 28;
    ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  for (const diff of state.level.diffs) {
    const order = state.found.get(diff.id);
    if (order) drawMarker(ctx, diff, order, now);
  }

  // Wrong-click X marks fade out
  state.wrongMarks = state.wrongMarks.filter((m) => now - m.at < 950);
  for (const m of state.wrongMarks) {
    if (m.panel !== panel) continue;
    const age = (now - m.at) / 950;
    ctx.save();
    ctx.globalAlpha = 1 - age;
    ctx.strokeStyle = "#ff5d6c"; ctx.lineWidth = 5; ctx.lineCap = "round";
    const s = 13 + age * 5;
    ctx.beginPath();
    ctx.moveTo(m.x - s, m.y - s); ctx.lineTo(m.x + s, m.y + s);
    ctx.moveTo(m.x + s, m.y - s); ctx.lineTo(m.x - s, m.y + s);
    ctx.stroke();
    ctx.restore();
  }

  // Sparkle particles (both panels celebrate a find)
  for (const p of state.particles) {
    const age = (now - p.born) / p.life;
    if (age >= 1) continue;
    ctx.save();
    ctx.globalAlpha = 1 - age;
    ctx.fillStyle = age < 0.4 ? "#fff3c4" : "#ffc94d";
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 - age * 0.5), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  const ch = state.crosshair;
  if (ch.visible && ch.panel === panel && state.mode === "playing") {
    ctx.save();
    ctx.strokeStyle = "#2dd4bf"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(ch.x, ch.y, 15, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ch.x - 22, ch.y); ctx.lineTo(ch.x - 8, ch.y);
    ctx.moveTo(ch.x + 8, ch.y); ctx.lineTo(ch.x + 22, ch.y);
    ctx.moveTo(ch.x, ch.y - 22); ctx.lineTo(ch.x, ch.y - 8);
    ctx.moveTo(ch.x, ch.y + 8); ctx.lineTo(ch.x, ch.y + 22);
    ctx.stroke();
    ctx.restore();
  }
}

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;

  if (state.mode === "playing" && !state.frozen) {
    state.timeLeft -= dt;
    const sec = Math.ceil(state.timeLeft);
    if (sec <= 10 && sec >= 1 && sec !== state.lastTickSecond) {
      state.lastTickSecond = sec;
      sfx.tick();
    }
    if (state.timeLeft <= 0) { state.timeLeft = 0; gameOver(); }
    syncTimer();
  }

  // Particle physics
  state.particles = state.particles.filter((p) => now - p.born < p.life);
  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 130 * dt;
    p.vx *= 0.985; p.vy *= 0.985;
  }

  drawPanel(0, now);
  drawPanel(1, now);
  requestAnimationFrame(frame);
}

// ---------- staging shots (#shot=cover|play|late|win) ----------
// Deterministic real-game states for screenshots: timer frozen, markers
// already placed, counter honest. No hash => normal start screen, but the
// twin panels and counter are already on show behind the welcome card.
function stageShot(kind) {
  const presets = {
    cover: { level: 2, found: 3, time: 54, score: 1450, combo: 3 },
    play:  { level: 0, found: 1, time: 71, score: 250, combo: 1, wrong: true },
    late:  { level: 5, found: 5, time: 8, score: 3900, combo: 4 },
    win:   { level: 5, found: 9, time: 23, score: 5240, combo: 9 },
  };
  const p = presets[kind] || presets.cover;
  loadLevel(p.level, BASE_SEED + p.level * 7919);
  state.level.diffs.slice(0, p.found).forEach((d, i) => state.found.set(d.id, i + 1));
  state.timeLeft = p.time;
  state.score = p.score;
  state.combo = p.combo;
  state.mode = "playing";
  if (p.wrong) {
    state.wrongMarks.push({ panel: 1, x: 210, y: 210, at: performance.now() - 180 });
  }
  if (kind === "win") {
    state.mode = "win";
    showOverlay({
      eyebrow: "Zenith reached",
      title: "🏆 Master of the Twin Domes",
      text: `Every lying sky exposed. Final score ${state.score.toLocaleString("en-US")} — the cat, the owl and both domes salute you.`,
      button: "Observe again",
    });
  }
  syncHud();
}

if (SHOT) {
  stageShot(SHOT);
} else {
  loadLevel(0, BASE_SEED);
  state.mode = "start";
  showOverlay({
    eyebrow: "Twin Domes Observatory",
    title: "Two skies. One is lying.",
    text: "Find every difference between the twin observatory scenes before the night runs out. Click either panel to mark a change — wrong clicks cost 5 seconds.",
    button: "Start observing",
  });
  syncHud();
}
requestAnimationFrame(frame);

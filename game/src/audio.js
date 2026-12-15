// Tiny WebAudio synth — no assets. Created lazily on first user gesture
// so browsers never block it; every call is a no-op until then.

let ctx = null;
let master = null;

export function unlockAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

function tone(freq, { type = "sine", at = 0, dur = 0.22, vol = 0.5, slideTo = null } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

// Rising two-note chime; pitch climbs with the combo so streaks sing.
export function foundChime(combo = 1) {
  const base = 660 * Math.pow(2, Math.min(combo - 1, 7) / 12);
  tone(base, { type: "sine", dur: 0.28, vol: 0.55 });
  tone(base * 1.5, { type: "sine", at: 0.07, dur: 0.34, vol: 0.5 });
  tone(base * 2, { type: "triangle", at: 0.14, dur: 0.3, vol: 0.28 });
}

export function wrongThud() {
  tone(150, { type: "triangle", dur: 0.22, vol: 0.6, slideTo: 82 });
  tone(75, { type: "sine", dur: 0.26, vol: 0.55, slideTo: 55 });
}

export function hintPing() {
  tone(1180, { type: "sine", dur: 0.3, vol: 0.3 });
  tone(1180, { type: "sine", at: 0.16, dur: 0.3, vol: 0.2 });
}

export function tick() {
  tone(980, { type: "square", dur: 0.05, vol: 0.12 });
}

export function levelFanfare() {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
    tone(f, { type: "triangle", at: i * 0.11, dur: 0.42, vol: 0.5 }));
  tone(1318.5, { type: "sine", at: 0.46, dur: 0.6, vol: 0.4 });
}

export function gameOverTone() {
  [392, 329.63, 261.63].forEach((f, i) =>
    tone(f, { type: "triangle", at: i * 0.18, dur: 0.45, vol: 0.45 }));
}

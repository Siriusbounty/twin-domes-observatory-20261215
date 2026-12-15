// Difference catalogue + fair level generation.
// Coordinates live in panel space (560x420). Each entry knows where its
// change happens and how big the click target is; scene.js knows how to
// draw the original and the altered variant for every id.
// `subtle` 0 = obvious (early levels), 2 = sneaky (late levels only).

import { streamFor, shuffle, dist2 } from "./rng.js";

export const PANEL_W = 560;
export const PANEL_H = 420;

// Differences per level 1..6 — count climbs 5 -> 9 as the night deepens.
export const LEVEL_COUNTS = [5, 6, 7, 7, 8, 9];
export const LEVEL_NAMES = ["First Light", "Star Chart", "Comet Watch", "Deep Field", "Aurora Shift", "Zenith"];
export const LEVEL_TIMES = [95, 95, 90, 90, 85, 85];

export const CATALOG = [
  { id: "moonPhase",        name: "The moon changed phase",        x: 88,  y: 80,  r: 42, subtle: 0 },
  { id: "cometTail",        name: "The comet's tail shrank",       x: 238, y: 60,  r: 44, subtle: 0 },
  { id: "constellationStar",name: "A constellation star vanished", x: 332, y: 94,  r: 40, subtle: 1 },
  { id: "planetRing",       name: "The planet lost its ring",      x: 502, y: 84,  r: 38, subtle: 0 },
  { id: "auroraHue",        name: "The aurora changed colour",     x: 205, y: 138, r: 46, subtle: 1 },
  { id: "satellitePos",     name: "The satellite drifted",         x: 462, y: 168, r: 32, subtle: 1 },
  { id: "starColor",        name: "The bright star changed colour",x: 158, y: 172, r: 30, subtle: 2 },
  { id: "balloonColor",     name: "The balloon changed colour",    x: 52,  y: 218, r: 32, subtle: 0 },
  { id: "flagDirection",    name: "The dome flag flipped",         x: 398, y: 138, r: 32, subtle: 1 },
  { id: "snowCap",          name: "The peak lost its snow",        x: 196, y: 258, r: 38, subtle: 1 },
  { id: "telescopeAngle",   name: "The telescope re-aimed",        x: 448, y: 222, r: 44, subtle: 0 },
  { id: "smokePuffs",       name: "The chimney smoke thinned",     x: 272, y: 272, r: 32, subtle: 2 },
  { id: "catTail",          name: "The roof cat's tail moved",     x: 312, y: 300, r: 30, subtle: 2 },
  { id: "pineCount",        name: "An extra pine appeared",        x: 112, y: 336, r: 38, subtle: 1 },
  { id: "owlEyes",          name: "The owl blinked",               x: 238, y: 348, r: 28, subtle: 2 },
  { id: "clockHands",       name: "The tower clock jumped",        x: 348, y: 326, r: 30, subtle: 1 },
  { id: "windowLit",        name: "A window went dark",            x: 462, y: 330, r: 32, subtle: 1 },
  { id: "signArrow",        name: "The signpost flipped",          x: 168, y: 382, r: 34, subtle: 0 },
  { id: "doorOpen",         name: "The observatory door opened",   x: 402, y: 372, r: 32, subtle: 0 },
  { id: "lanternColor",     name: "The lantern changed colour",    x: 522, y: 362, r: 28, subtle: 2 },
];

const byId = new Map(CATALOG.map((d) => [d.id, d]));
export function differenceById(id) { return byId.get(id); }

// Two hit areas clash when their circles (plus a fairness margin) overlap,
// so one click can never plausibly mean two different differences.
function clashes(a, b) {
  const need = a.r + b.r + 6;
  return dist2(a.x, a.y, b.x, b.y) < need * need;
}

// Pick a fair subset for one level: right count, no overlapping targets,
// and subtlety gated so early levels stay welcoming while late levels
// can hide the sneaky ones. Deterministic for a given (seed, levelIndex).
export function generateLevel(seed, levelIndex) {
  const count = LEVEL_COUNTS[levelIndex];
  const maxSubtle = levelIndex <= 1 ? 1 : 2; // sneaky ones join from level 3
  const rng = streamFor(seed, `level-${levelIndex}`);

  // Try shuffled orders until one fills the level without clashes.
  // With 20 candidates this virtually always succeeds on the first pass;
  // the retry loop just makes the guarantee airtight for every seed.
  for (let attempt = 0; attempt < 200; attempt++) {
    const pool = shuffle(rng, CATALOG.filter((d) => d.subtle <= maxSubtle));
    // Bias: prefer a spread of subtlety — sort stable by a jittered key so
    // obvious and subtle mix instead of clustering at one difficulty.
    pool.sort((a, b) => (a.subtle + rng() * 1.6) - (b.subtle + rng() * 1.6));
    const chosen = [];
    for (const cand of pool) {
      if (chosen.length >= count) break;
      if (chosen.some((c) => clashes(c, cand))) continue;
      chosen.push(cand);
    }
    if (chosen.length === count) {
      return {
        seed, levelIndex, count,
        name: LEVEL_NAMES[levelIndex],
        timeLimit: LEVEL_TIMES[levelIndex],
        diffs: chosen.map((d) => ({ ...d })),
      };
    }
  }
  throw new Error(`could not generate fair level ${levelIndex} for seed ${seed}`);
}

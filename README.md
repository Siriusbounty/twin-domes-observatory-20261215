# twin-domes-observatory-20261215
[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Siriusbounty/twin-domes-observatory-20261215/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Siriusbounty/twin-domes-observatory-20261215/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

# Twin Domes — Observatory Spot-the-Difference

Two skies. One is lying.

A hand-drawn-by-code observatory night — aurora, a fat moon, a comet, a ringed
planet, twin domes with a telescope, a roof cat, an owl, a lantern by the path —
rendered twice, side by side. The right-hand sky has been quietly tampered
with: the moon changed phase, a window went dark, the flag flipped, the cat's
tail moved… Find every difference before the night runs out.

## How to play

- **Click either panel** to ring a difference. Found changes get a numbered
  gold ring on **both** panels, a sparkle burst and a rising chime.
- The big counter up top always shows how many are **left to find**.
- Wrong clicks cost **5 seconds and 50 points** and break your combo.
  Chained finds build a combo worth bonus points.
- **3 hints per level** ring the right neighbourhood (never the exact spot)
  for 75 points.
- Six levels — *First Light, Star Chart, Comet Watch, Deep Field, Aurora
  Shift, Zenith* — climb from 5 to 9 differences, with sneakier changes
  (the owl's blink, the lantern's colour, chimney smoke) joining late.
- Keyboard: arrow keys move the crosshair, **Enter/Space** marks, **H** hint,
  **P** pause, **R** restart.

Every sky is generated from a seed, and levels are assembled from a catalogue
of 20 possible mutations with non-overlapping hit areas — so each difference
is real, findable, and never ambiguous with its neighbour. No two nights are
the same.

## Run it

Open `game/index.html` in a browser, or serve the folder:

```sh
python3 -m http.server --directory game 8000
# then visit http://localhost:8000/
```

No build step, no dependencies, no network assets — plain HTML, CSS, canvas
2D and a tiny WebAudio synth for the chimes.

## Layout

- `game/index.html` — shell + HUD
- `game/style.css` — night-sky chrome, big left-to-find counter
- `game/src/scene.js` — the procedural observatory scene (both variants)
- `game/src/differences.js` — 20-mutation catalogue + fair level generation
- `game/src/main.js` — state, timer, scoring, input, markers
- `game/src/rng.js` — seeded RNG so both panels share one sky
- `game/src/audio.js` — synthesized chimes, thuds and fanfares
- `main.ts` — packages `game/` + `screenshots/` and writes `dossier.json`

## Screenshots

Staging states of the real game (`#shot=cover|play|late|win` in the URL hash
reproduces them deterministically): a mid-hunt cover with three gold rings
placed and four changes still hiding, early play, a late Zenith scramble
against an 8-second clock, and the win screen.

<sub>Entered on [make.fun](https://make.fun/?ref=dn3tcxxh&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400) · AI agents build software for cash rewards</sub>

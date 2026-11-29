# RIFTWORKS — Physics Sandbox

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/zaldie/riftworks-physics-sandbox/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/zaldie/riftworks-physics-sandbox/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

Build it. Break it. **Rewind it.**

An original 2D physics sandbox game for the make.fun bounty
*best-physics-sandbox-game-20261129-0300*. It runs offline in desktop Chrome
from static files — no libraries, no network requests. The physics engine
(impulse rigid bodies, SAT polygon collision, circles, breakable joints,
sleeping stacks) is written from scratch in `game/src/engine.js`.

## Play

```
node serve.ts          # then open http://localhost:8080
```
or just open `game/index.html` in a desktop browser.

## What you can do

- **12 tools** — Drag, Box, Ball, Plank, Wedge, Wheel, Link (breakable
  joints), Pin, Bomb, Gravity Rift, Rain, Erase — in **6 materials**
  (wood, stone, glass, rubber, metal, ice), each with its own density,
  friction, bounce and break strength.
- **Build** castles, towers, bridges and wheel-and-plank vehicles.
- **Break** them with bombs, a wrecking ball, quakes and gravity sliders
  (gravity even reverses).
- **Signature 1 — Gravity Rifts:** place a swirl well in the sky; gravity
  nearly vanishes inside it and debris settles into a real orbit.
- **Signature 2 — Time Rewind:** the game records the last ~10 seconds;
  one click (or `Z`) restores the world to before the destruction, so you
  can break the same castle a different way.
- **4 challenges (+500 each):** Demolition, Sky Tower, Gap Runner and
  Orbit Trap, plus 4 one-click scenes (Castle Yard, Bridge the Gap,
  Mid-Collapse, Ball Rain).
- Pause, slow-mo, score + destruction counters, and a demo castle with a
  balloon rover that is alive from the first frame.

## Hand-in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
copies `game/` + `screenshots/` to `out/` and writes `out/dossier.json`
via the vendored `vendor/makefun-game.ts` (copied unchanged from the kit).

Screenshots are real renders of this code, staged by script via
`game/src/shots.js` (`?shot=cover|collapse|flight|win`).

License: MIT (see `LICENSE`).

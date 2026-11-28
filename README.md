[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/midorima66/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/midorima66/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

# Turkey Run — Escape the Farmer

A 2D canvas escape game for the make.fun bounty
[turkey-run-game-01](https://make.fun/bounty/turkey-run-game-01): you are a turkey
on Thanksgiving morning, and the farmer is coming for you. Run, jump, duck and
hide your way from the farmyard, through the barn and the kitchen, to the
forest — 2000 metres to freedom.

## How it plays

- **Space / ↑ / W** — jump over ovens and fences.
- **↓ / S (hold)** — duck under the carving knives, or dive into a hay bale
  to hide while the farmer searches. Hiding only works when he is not right
  on top of you: dive too late and you get spotted.
- **P / Esc** — pause. **Click / tap** — the upper half of the screen jumps,
  the lower half ducks.
- The farmer chases from behind. Every stumble (a hit obstacle) lets him
  close in; clean running pulls away; hiding in the hay lets him pass by.
  If he closes the gap, you are caught.
- Corn is worth 10 points, every obstacle cleanly dodged is 2, every metre
  run is 1. You have 3 lives. Reach 2000 m to escape — with a 500-point
  bonus for making it to the forest.

## Stages

The run gets harder as it goes: the **farmyard** (fences, hay, corn), the
**barn** (ovens join in), the **kitchen** (ovens and knives, thick and fast),
then the **forest** — a last breather before the finish line.

## What is in this repo

- `game/` — the whole game, plain static files: `index.html` plus the
  `src/` modules (`main.js` boots the loop, `world.js` is the simulation,
  `render.js` draws everything, `input.js`, `audio.js`, `random.js`,
  `shots.js` stages the screenshot scenes, `config.js` holds the tuning).
- `game/index.html` opens in desktop Chrome and plays with no network
  request; every sound is synthesized with WebAudio.
- `screenshots/` — 4 screenshots taken from the real game in a browser:
  the title screen, a farmyard run, the kitchen stage, and the caught
  end screen.
- `main.ts` — the entry program: it copies `game/` and `screenshots/` to
  the output directory and writes `dossier.json` with the vendored
  make.fun library (`vendor/makefun-game.ts`).
- `LICENSE` — the licence for this entry.

## Running it

Serve the game folder with any static server and open `index.html`:

```sh
python3 -m http.server 8080 --directory game
```

Or hand the entry in exactly as the grader does:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

`out/` then holds `game/`, `screenshots/` and `dossier.json`. The game needs
no network and no other input, so every run produces the same files.

## Screenshots

The four screenshots are deterministic: each is staged from the real rules
with a fixed seed, via `?shot=start|play|kitchen|caught&seed=1` on the
game's URL.

## Bounty

Entry for [turkey-run-game-01 on make.fun](https://make.fun/bounty/turkey-run-game-01).

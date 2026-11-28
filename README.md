# makefun-turkey-escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/r119879301-hub/makefun-turkey-escape/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/r119879301-hub/makefun-turkey-escape/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Turkey Escape: a complete, original turkey escape game. Play as a turkey fleeing Thanksgiving dinner — dodge the chasing farmer, fences, hay bales, ovens, carving knives and mud pits, collect corn and feathers, and run 1,500 metres to escape. Three hearts, dash, hide in the hay, title screen, HUD and win/caught end screens with restart.

## Run it

```sh
npx serve game
```

Then open http://localhost:3000 in a browser. (Any static file server works; opening `game/index.html` directly also works.)

## Controls

- Move: Left/Right arrows or A/D
- Jump: Up arrow, W, Space, or click
- Crouch / hide in hay: Down arrow or S
- Dash: Shift (brief invincibility)
- Mute: M

## Layout

- `game/` — the playable game (ES modules under `game/src/`)
- `main.ts` — build entry: copies `game/` and `screenshots/` to the output directory and writes `dossier.json`
- `vendor/makefun-game.ts` — the make.fun kit's dossier builder (unchanged)
- `screenshots/` — title, gameplay and end screens

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>

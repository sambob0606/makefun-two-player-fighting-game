# Emberfall Duel

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/sambob0606/makefun-two-player-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/sambob0606/makefun-two-player-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
![Node 22](https://img.shields.io/badge/node-22%2B-brightgreen)
![License MIT](https://img.shields.io/badge/license-MIT-blue)

A complete two-player fighting game for the browser: Pyra, the Ember Brawler,
against Brine, the Tide Lancer, on a rooftop at sunset. Best of three rounds,
99 seconds a round, first to empty the other health bar takes it.

## Play

Serve `game/` with any static server and open `index.html`:

```sh
node serve.ts   # then open http://localhost:8080
```

- **Player 1 (Pyra):** A / D move, W jump, S block, F Ember Jab, G Falling Hammer, H Rising Cinder
- **Player 2 (Brine):** arrow keys move / jump / block, `,` Spear Poke, `.` Tide Sweep, `/` Brine Wave
- Hold back (or down) to block; low attacks beat a standing block, so crouch-block the sweep.
- Specials cost 35 meter; meter builds as hits land and are blocked.
- Press C on the title screen for a CPU opponent, Enter to start.

## Moves

| Move | Reach | Damage | Notes |
| --- | --- | --- | --- |
| Ember Jab | short | 5 | fastest strike in the game |
| Falling Hammer | short | 12 | slow, heavy, big pushback |
| Rising Cinder | short, tall | 14 | meter special, rises into the air |
| Spear Poke | long | 6 | keeps brawlers at spear length |
| Tide Sweep | long, low | 11 | must be crouch-blocked |
| Brine Wave | full screen | 9 | meter special projectile |

## Layout

- `game/` — the playable game: `index.html` plus ES modules in `game/src/`
  (`fighters.js` move tables, `combat.js` hit resolution, `render.js` drawing,
  `audio.js` synthesized sound, `main.js` loop and input)
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json`
- `screenshots/` — renders of the game taken in a browser
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

Hand in locally with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

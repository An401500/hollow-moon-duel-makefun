# Hollow Moon Duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/An401500/hollow-moon-duel-makefun/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/An401500/hollow-moon-duel-makefun/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

An original three-lane card duel built for the
[make.fun "Make the best card game" competition](https://make.fun/c/best-card-game-20261218-0000).
Outwit Wren the Cartographer, Mother Vex and the Hollow Moon itself — one lane at a time.

![The duel table mid-game](screenshots/1-table.jpg)

## How to play

- **Energy** grows by 1 each round (max 8) and refills; the gold orb on a card is its cost.
- Click a card in your hand, then a **glowing lane** (Dawn, Tide or Thorn) to summon it.
  Spells ask for a glowing target; Moonfire can also scorch the enemy hero portrait.
- Press **End Turn**: each of your creatures strikes the creature across its lane — or the
  enemy hero if that lane is empty. Defenders strike back, so lane placement is the game.
- Keywords: **Swift** (+1 hero damage), **Thorn** (attackers take 1), **Drain** (heals your
  hero), **Shield** (ignores the first damage), **Blast** (hits across the lane on play),
  **Insight** and **Mend** on summon.
- Reduce the rival hero to 0 ♥ before they do the same to you, across **three stages**
  with rising life totals and stronger decks. Three difficulties: Story, Standard, Nightmare.
- Keyboard: `1`–`7` pick a card, `Q`/`W`/`E` choose a lane, `Space` ends the turn,
  `H` help, `M` mute, `R` restart.

## Run it

Static files, no build step, no network requests — all art is CSS and all
sound is synthesised with WebAudio:

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` through any static HTTP server.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`
with the vendored make.fun library in `vendor/makefun-game.ts`.

## Layout

- `game/index.html` — page, table scene and card styling
- `game/src/main.js` — card pool, rules, AI opponent, rendering, sound, screenshot states (`?shot=title|table|late|win|loss`)
- `screenshots/` — real renders of the game (first is the cover)
- `main.ts`, `serve.ts`, `shots.json` — hand-in, local server, screenshot manifest

MIT licensed — see [LICENSE](LICENSE).

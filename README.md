# Pipkin's Great Escape — a turkey escape game

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![Rank](https://make.fun/badge/turkey-run-game-01/ibrahimdiaz0x/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![Reward](https://make.fun/badge/turkey-run-game-01/ibrahimdiaz0x/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

Thanksgiving is coming — and **Pipkin the turkey** is on the menu. Run him
out of the farm, past the hay bales, the fences and the glowing oven, under
the carving knives Farmer Hank keeps throwing, and all the way to the forest
gate, 1,500 metres away. Hank is right behind you the whole way: every
stumble lets him close in, every corn cob pushes him back.

## The run

- **Farmer Hank chases you.** A danger meter shows how close he is. Hit
  something and he gains ground; grab corn (+10) or a pumpkin (+25) and he
  falls back. If he catches you, dinner is served.
- **Three hearts.** The oven burns, a knife hurts, a hay bale trips you.
  A golden feather gives you a 5-second shield.
- **Dash.** `Shift` / `X` bursts forward, smashes through hay and fences,
  and buys distance from Hank — on a short cooldown.
- **1,500 m to freedom.** The sky cools from Thanksgiving sunset to night
  as you near the forest gate. Speed and spawn rates rise every 300 m.
- **Win or get caught.** Reach the gate and Pipkin is free; get caught and
  Hank sharpens the knife. Either way, one key runs it again.

## Controls

- **Space / ↑ / W** — jump · **↓ / S** — slide under the knives
- **Shift / X** — dash (smashes hay and fences) · **P** — pause · **M** — mute
- **Mouse / touch** — tap left half to jump, right half to dash; click to start

The HUD shows score, level, hearts, the escape progress bar, Hank's danger
meter and dash readiness. Sounds are synthesised in the browser — no audio
files, no network requests.

## Play it

```sh
node serve.ts
# open http://localhost:8080 in a desktop browser
```

No build step, no network request: `game/` is plain static files.

## Hand it in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with `buildDossier` from
`vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are real renders of the game's own code, staged with
`?shot=title|play|caught|escaped&seed=7` (see `shots.json`).

## Layout

- `game/index.html` — the page; `game/src/main.js` boots the loop
- `game/src/tuning.js` — every number and colour in one place
- `game/src/chance.js` — seeded random source for repeatable runs
- `game/src/controls.js` — keyboard, mouse and touch verbs
- `game/src/farm.js` — the run: Pipkin, Hank, obstacles, pickups, the chase
- `game/src/painter.js` — everything drawn: sunset farm, turkey, farmer, HUD
- `game/src/sounds.js` — synthesised WebAudio effects, no audio files
- `game/src/staging.js` — the pilots behind the screenshots

Built for the [make.fun turkey escape game bounty](https://make.fun/bounty/turkey-run-game-01).
Original game: its own idea, art, sounds and names.

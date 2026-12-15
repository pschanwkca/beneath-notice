# AGENTS.md — BENEATH NOTICE (視線之下) browser prototype

Read `docs/HANDOFF.md` first: story, every design decision the owner has made, the world map, open work,
the UE5 plan. `docs/CODE_MAP.md` says what each file in `src/` does; `README.md` explains the gameplay in detail.

## What this repo is
- A Three.js browser game: tiny (~5 cm) characters explore a house and the neighbourhood in co-op (up to 10 online).
- It is the **design prototype** for the Unreal Engine 5 game (private repo `pschanwkca/beneath-notice-ue5`).
  Work here is gameplay, levels and story. Don't spend effort on web-only graphics or performance polish.
- Live: https://pschanwkca.github.io/beneath-notice/ — GitHub Pages serves `index.html` / `real.html` from `main`.

## Build, test, deploy
- Edit files in `src/` only, then run `bash build.sh` (needs Node, no install). It concatenates `src/` into
  `index.html` and `real.html`. **Commit `src/` and both built files together**; pushing `main` deploys.
- A new source file must be added to the file list on the `node tools/i18n_wrap.mjs` line in `build.sh` (order matters: later files use earlier ones).
- Tests: `npm install` (Playwright + three 0.170 for the test server), `npx playwright install chromium`, then
  `npm test` (boots the game, starts a chapter, fails on any page error). Any other check:
  `node test/run.mjs <name>` runs `test/steps_<name>.json` (eval / wait / key / click / shot steps).
  Set `CHROME_PATH` to use an installed Chrome. Screenshots and dumps in `test/` are not committed.
- Multiplayer tests: `test/mp_*.mjs` (several browsers in one script).
- Whole-world export for Unreal: `npm run export:ue` (see `tools/ue_export/README.md`).

## Rules
- In-game text: Traditional Chinese **written style (書面語), short**. Never Cantonese colloquial in the game.
- Every Chinese string shown to players needs its English entry in `src/i18n_en.js` (key = the Chinese text).
- One continuous world: no loading screens between places. New areas go into the same world coordinates
  (`src/e8_world.js` zones, `docs/design/01_地圖結構同路線.md`), joined by real passages.
- Everything visible should be solid; characters must not walk into objects.
- Keep the garden peaceful; creatures can only be avoided or distracted, never fought.
- Check desktop and phone (touch controls, small screens, low memory). The owner tests on an iPhone.
- Don't break online play: anything that changes game state must sync (`src/g_net.js`).

## Working with the owner (Jason)
- Reply in **Traditional Chinese**, plain and short. He is a graphic designer: visuals and UI must look good;
  point out anything ugly or buggy and fix it.
- Every update reply includes the live link: https://pschanwkca.github.io/beneath-notice/
- Each update, check the areas you touched (bugs every time) across: map range and detail, fun of controlling
  characters, level strategy, story, bugs/tech, art/visual/UI, future playability. About every 5 updates, do a
  full check of all seven.
- Ask before changing the game's direction; decide small details yourself and say what you decided.

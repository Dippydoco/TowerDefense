# Tower Defense

A co-op Pokémon tower defence game for friends, served by GitHub Pages at `https://dippydoco.github.io/TowerDefense/`.
It's one of the games on the hub (`https://dippydoco.github.io/`, repo `Dippydoco.github.io`) and is completely
separate from Megamon in code, mechanics and progression. It shares only the sign-in and the Firebase project.

## Rules

- Commit with NO "Co-Authored-By" line or any AI signature.
- Only push when asked.
- After adding the changelog entry, run `python3 tools/stamp.py` before committing: it puts the version on every
  script and stylesheet URL in `index.html` and writes `version.json` (so browsers never mix old and new files).
  Load images only through `G.Assets` (`js/core/assets.js`), which versions their URLs and retries failures.
- Every game change or fix gets a `js/data/changelog.js` entry, in English only, with an `at` UTC time from
  `date -u +%Y-%m-%dT%H:%MZ` and a `v` version number (raise the last number for fixes and small changes, the
  middle one for big updates). The newest entry is the version shown in the corner and on the hub.
  Server, database and cost changes don't go in it.
- No paid services. Never enable Firebase Identity Platform.
- Read `GDD.md` (the design) and `TODO.md` before starting work.

## Living next to Megamon

All the games are served from the same address (dippydoco.github.io) and use the same Firebase project
(`megamon-2164e`). That gives one sign-in for every game, and means:

- **Browser storage is shared.** Every localStorage / IndexedDB key of this game starts with `td_`; go through
  `G.Store` (js/core/store.js), never `localStorage` directly.
- **Firebase data is shared.** Every Firestore collection and Realtime Database path of this game starts with
  `td_`. Never read or write Megamon's data. The project's security rules live in the Megamon repo
  (`firestore.rules`, `database.rules.json`); new data needs rules there first.
- **Free-plan limits are shared** with Megamon: keep reads and writes low.
- Don't use a service worker with a scope above `/TowerDefense/`.

## How it's built

Plain JS, no build step: `index.html` loads the scripts in order, all under the global `G`. The game is laid out in
640x360 game pixels; the canvas has the screen's real resolution (a whole number of device pixels per game pixel).

**Sharp text:** the fonts are pixel fonts, sharp only at whole multiples of their grid: bold (m6x11) 16 / 32 / 48 /
64 px, regular (Pixeloid Sans) 18 / 27 px. In CSS use only those sizes; on the canvas always set fonts with
`G.Engine.font(size, weight)` and place text at `G.Engine.snap(x)`. `js/main.js` zooms the menus by round(dpr)/dpr
so display scaling (125%...) doesn't blur them. Menus are HTML (`#ui`) over the canvas; the canvas only shows while
a level is played.

- `js/data/` — everything that's content: `towers.js` (6 roles + Pokémon lines, tiers, branches), `enemies.js`,
  `levels.js` (regions, levels, waves, difficulties), `trainer.js` (skills, specialties, balls, research, looks),
  `types.js` (type chart), `species.js` + `sprites-meta.js` (generated), `changelog.js`.
- `js/core/` — `engine.js` (canvas, fixed 60 steps/s loop, input), `rng.js` (seeded random), `sprites.js`
  (Pokémon animations), `store.js` (td_ storage), `account.js` (shared sign-in, read only), `items.js` (Pokémon item
  icons: balls, Potion, Repel…, from `assets/items/`), `icons.js` (the 11x11 pixel stat icons: damage, range, health…,
  drawn in code; use them for any stat shown in a menu or the HUD).
- `js/ui/menu-fx.js` — the animated world map on the main menu (wind, trees, leaves, wandering Pokémon).
- **Tutorial (Professor Ryan):** every line he says is in `js/data/tutorial.js` (rewrite freely). `js/ui/dialogue.js`
  draws him visual-novel style (scenes, hint bubbles, pointer); `js/ui/tutorial.js` decides when each part plays
  (first launch, the Training Grounds the first time, back on the map, each menu's first visit). Progress is in
  the save's `tut`. His art is the Mad Professor pack by Ian Skelskey (`assets/professor/`, credit required; don't
  redistribute the files on their own).
- `js/game/sim.js` — **the level simulation.** Deterministic: driven only by commands (`sim.cmd`), seeded random,
  no clock, no `Math.random()`. Keep it that way: co-op will run it in lockstep on every computer from the same
  commands. Drawing and input never change its state directly.
- `js/game/render.js` (map art, units, effects), `trainer-art.js` (the paper-doll trainer), `play.js` (input →
  commands, HUD, ring menu, speed, pause, end of level), `save.js` (progress).
- `js/ui/ui.js` — all menus.

## Pokémon sprites

From PMD SpriteCollab via Megamon (CC BY-NC 4.0, credits in `CREDITS-sprites.md`). Only the Pokémon the data uses
are copied: after adding a Pokémon to `towers.js` or `enemies.js`, run `node tools/import_sprites.js ../Megamon`
(path to a Megamon checkout). It copies the sheets, writes `js/data/sprites-meta.js` and the credits. Then
regenerate `js/data/species.js` names if needed.

## Trainer and map art

- **Trainer:** the Gen 4 customisation kit (Coffee Cup / Poltergeist). `python3 tools/import_trainer_kit.py "<kit's
  'pokemon png' folder>"` copies the overworld walk and run sheets at half size (the kit draws every pixel as 2x2)
  into `assets/trainer/` and writes `js/data/trainer-kit.js`. `js/game/trainer-art.js` stacks a look's layers
  (body, bottom, top, bag, hair, hat) into one cached sheet; the save's look holds style and colour ids from the kit.
  Bike and battle (front/back) sprites aren't imported yet.
- **Map tiles:** `assets/tiles/redvoxel.png`, RedVoxel's Pokémon-inspired 16x16 tiles (CC BY-SA 3.0): grass, sand,
  flowers, bushes, fences, the plateau (cliffs and stairs), sand clearings. Pine trees and the base's house come
  from the Ninja Adventure pack (CC0, `ninja-nature.png`, `ninja-house.png`). Which pieces are used is listed at the
  top of the map section of `js/game/render.js`. Build spots are still drawn in code.
- **Levels are laid out by hand** in `js/data/levels.js` (`scene`: house, plateau, fences, flowers, bushes, trees,
  and `mons`, wild Pokémon that live on the map as scenery; their sprites come in through `tools/import_sprites.js`).
  A level without `scene` gets random scenery. A level can have several `paths` that merge (wave groups pick one with
  `path: n` or `'alt'`) and `zones` (e.g. Pollen Path's pollen beds, which slow enemies; see `js/game/sim.js`).
  **Run `node tools/check_levels.js` after laying out a level:** it reports anything overlapping a path, a build spot,
  the HUD or other scenery, so nothing clips.
- Credits for all of it: `CREDITS-sprites.md` and the Settings screen.

Fonts in `assets/fonts` are copies of Megamon's (m6x11 by Daniel Linssen, Pixeloid Sans by GGBotNet, OFL).

# TODO

The base game is in (2026-12-06): menus, one playable level, trainers, towers, catching, progression.
The full design is in the design doc (see GDD.md).

## Next

- **Levels:** design region 1 (8 levels + the gym boss). Load maps from Tiled (free map editor, JSON export):
  ground tiles, path, build spots, terrain spots, lanes. Then hand-polish each level's ground image.
- **Co-op:** lockstep over the Realtime Database (`td_rooms/{code}`): lobby code, commands stamped with a tick and
  applied 6 ticks later, checksums every few seconds, host hand-over, rejoin by replaying commands. `sim.js` is
  already command-driven and deterministic; `Math.sin`/`cos` are not used in it (keep it that way).
  Needs rules for `td_rooms` in the Megamon repo first. Then: lanes that open by team size, scaling table,
  personal gold, gifting, pings, ready check, the solo / co-op / both flags on the world map.
- **Trainer art:** the Gen 4 kit is in (walk and run). Still to use: its bike sheets (a speed skill?) and its front
  and back battle sprites (trainer card, results screen). Build and throw poses are still faked in code.
- **Map art:** Training Grounds is laid out by hand with RedVoxel's tiles and Ninja Adventure trees and house.
  Still to do: build spots in a matching style, water (Ninja Adventure has a water tileset), ledges, animated
  grass, weather and time-of-day tints. A level editor (or Tiled) once there are more levels.
  The Ninja Adventure pack (CC0, in the design session's uploads) has sound effects, music and effects to use later.
- **Balance:** tower costs and damage, enemy health, wave gaps (24 s), catch chance (45% base), rewards.
  The headless test in the design session won Normal with 8 towers and lost Veteran; tune with real play.
- **Sound and music.**
- **Cloud save:** Firestore `td_saves/{uid}` (rules first).
- **More:** challenge modes (Champion, Monotype), Safari levels, eggs, trainer talents, Impossible difficulty,
  endless mode, the region boss, story panels, terrain spots (water, big), more towers and enemies.
- When it's playable end to end: switch the hub card (`js/games.js` in the hub repo) from 'soon' to 'live'.

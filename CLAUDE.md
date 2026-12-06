# Tower Defense

A tower defence game for friends, served by GitHub Pages at `https://dippydoco.github.io/TowerDefense/`.
It's one of the games on the hub (`https://dippydoco.github.io/`, repo `Dippydoco.github.io`) and is completely
separate from Megamon in code and mechanics. It shares only the sign-in and the Firebase project.

## Rules

- Commit with NO "Co-Authored-By" line or any AI signature.
- Only push when asked.
- Every game change or fix gets a `js/data/changelog.js` entry, in English only, with an `at` UTC time from
  `date -u +%Y-%m-%dT%H:%MZ`. Server, database and cost changes don't go in it.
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

- Plain JS, no build step yet: `index.html` loads the scripts in order, all under the global `G`.
- `js/core/engine.js`: the canvas (G.W x G.H pixels, scaled up by whole steps), a fixed-step loop (60 steps a
  second) and input (`G.Input.mouse`, `G.Input.down(code)`, `G.Input.clicks`).
- `js/core/account.js`: who's signed in (read only for now).
- `js/core/store.js`: local saving with the `td_` prefix.
- `js/main.js`: the game (a title screen for now).
- Fonts in `assets/fonts` are copies of Megamon's (m6x11 by Daniel Linssen, Pixeloid Sans by GGBotNet, OFL).

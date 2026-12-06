# Tower Defense — design

The full design pitch lives in a Claude doc ("Pokémon Tower Defense — Design Pitch"). The decisions so far:

- **Inspiration:** Kingdom Rush (campaign, build spots, region bosses, difficulties) and Bloons (upgrade depth, co-op).
- **Players are trainers**, not Pokémon: customisable, with permanent levels, 2 skills, a type specialty and an
  aura (+10% attack speed to nearby towers, teammates' too; auras don't stack). Towers can only be built, upgraded
  or sold by a trainer standing at the spot, so players run around and split the map in co-op.
- **Towers:** a loadout of 5 tower Pokémon from your collection, each in one of six roles (Blocker, Splash, Single
  target, Special, Support, Economy). Roles are templates, so a new tower is mostly data. Upgrading evolves the
  tower (tiers 1–3), then it picks one of two branches (tier 4). +5% damage per role beyond 3 in the loadout.
- **Getting Pokémon:** 6 starters, level rewards, and catching: wild Pokémon appear in waves, towers weaken them
  (they can't be knocked out), then a trainer throws a ball. In co-op a catch goes to everyone. Duplicates give
  Candy (tower levels). Safari levels and eggs later.
- **Enemies:** wild Pokémon turned by the Shade, spread by an invented villain team. Types, Defence vs Sp. Def,
  flying, hidden, evolving partway, splitting, chasing trainers, mini-bosses.
- **Campaign:** regions framed as gyms, 8 levels + a boss each, 3 stars, Casual / Normal / Veteran (Impossible
  later), challenge modes. Playable solo or co-op; each level's flag shows how it was beaten.
- **Co-op:** 1–4 players, shared lives, personal gold, everyone gets credit and catches, lockstep networking.
- **Progression:** separate from Megamon. Stars → Research; Berries → balls and tower levels; trainer XP → levels.
- **Main menu:** the world map is the menu.
- **Art:** Pokémon from Megamon's SpriteCollab sprites; trainers from a Gen 4 paper-doll kit (drawn stand-in
  for now); maps from a Pokémon-like tileset built in Tiled and hand-polished.

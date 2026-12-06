/* ============ enemies.js — the enemies (wild Pokémon touched by the Shade) ============
 * hp            health at Normal difficulty
 * spd           speed along the path, in game pixels per second
 * def / spdef   share of physical / special damage blocked (0 to 0.7)
 * types         for the type chart (js/data/types.js)
 * gold          paid to the player whose tower lands the last hit (split in co-op later)
 * lives         lives lost if it reaches the exit (default 1)
 * hit / hitRate damage to blockers and how often (default 5 / 1 s)
 * Flags:
 *   fly          flying: blockers can't stop it, only towers with `air` can hit it
 *   hidden       can only be hit by towers that `detect`, or while a trainer is near it
 *   chase        knocks down a trainer standing on the path in front of it
 *   evolve { into, at }   evolves when it has covered `at` (0..1) of the path
 *   split { into, n }     breaks into n smaller enemies when beaten
 *   boss         mini-boss: a health bar at the top of the screen
 */
G.Enemies = {
  rattata:   { name: 'Rattata',   dex: 19,  hp: 34,   spd: 48, def: 0.1,  spdef: 0.1,  types: ['normal'], gold: 4 },
  raticate:  { name: 'Raticate',  dex: 20,  hp: 140,  spd: 42, def: 0.15, spdef: 0.1,  types: ['normal'], gold: 10, hit: 9 },
  caterpie:  { name: 'Caterpie',  dex: 10,  hp: 46,   spd: 26, def: 0.05, spdef: 0.05, types: ['bug'], gold: 4 },
  weedle:    { name: 'Weedle',    dex: 13,  hp: 42,   spd: 30, def: 0.05, spdef: 0.05, types: ['bug', 'poison'], gold: 4 },
  zubat:     { name: 'Zubat',     dex: 41,  hp: 40,   spd: 52, def: 0.05, spdef: 0.1,  types: ['poison', 'flying'], gold: 5, fly: true },
  spearow:   { name: 'Spearow',   dex: 21,  hp: 46,   spd: 58, def: 0.1,  spdef: 0.05, types: ['normal', 'flying'], gold: 6, fly: true },
  mankey:    { name: 'Mankey',    dex: 56,  hp: 80,   spd: 44, def: 0.15, spdef: 0.1,  types: ['fighting'], gold: 8, hit: 10, chase: true },
  ekans:     { name: 'Ekans',     dex: 23,  hp: 80,   spd: 34, def: 0.15, spdef: 0.15, types: ['poison'], gold: 7 },
  sandshrew: { name: 'Sandshrew', dex: 27,  hp: 100,  spd: 30, def: 0.55, spdef: 0.05, types: ['ground'], gold: 9 },
  oddish:    { name: 'Oddish',    dex: 43,  hp: 90,   spd: 28, def: 0.05, spdef: 0.55, types: ['grass', 'poison'], gold: 9 },
  magikarp:  { name: 'Magikarp',  dex: 129, hp: 70,   spd: 30, def: 0.1,  spdef: 0.1,  types: ['water'], gold: 6, evolve: { into: 'gyarados', at: 0.5 } },
  gyarados:  { name: 'Gyarados',  dex: 130, hp: 600,  spd: 30, def: 0.3,  spdef: 0.2,  types: ['water', 'flying'], gold: 40, lives: 3, hit: 18 },
  diglett:   { name: 'Diglett',   dex: 50,  hp: 50,   spd: 42, def: 0.1,  spdef: 0.1,  types: ['ground'], gold: 5, hidden: true },
  dugtrio:   { name: 'Dugtrio',   dex: 51,  hp: 220,  spd: 34, def: 0.2,  spdef: 0.1,  types: ['ground'], gold: 15, split: { into: 'diglett', n: 3 } },
  // Mossy Crossing and Pollen Path
  paras:      { name: 'Paras',      dex: 46,  hp: 74,   spd: 30, def: 0.2,  spdef: 0.3,  types: ['bug', 'grass'], gold: 6 },
  venonat:    { name: 'Venonat',    dex: 48,  hp: 96,   spd: 34, def: 0.1,  spdef: 0.35, types: ['bug', 'poison'], gold: 8 },
  venomoth:   { name: 'Venomoth',   dex: 49,  hp: 120,  spd: 46, def: 0.1,  spdef: 0.3,  types: ['bug', 'poison'], gold: 11, fly: true },
  bellsprout: { name: 'Bellsprout', dex: 69,  hp: 56,   spd: 50, def: 0.05, spdef: 0.2,  types: ['grass', 'poison'], gold: 5 },
  weepinbell: { name: 'Weepinbell', dex: 70,  hp: 170,  spd: 40, def: 0.1,  spdef: 0.3,  types: ['grass', 'poison'], gold: 12, hit: 8 },
  ledyba:     { name: 'Ledyba',     dex: 165, hp: 44,   spd: 50, def: 0.05, spdef: 0.15, types: ['bug', 'flying'], gold: 5, fly: true },
  sunkern:    { name: 'Sunkern',    dex: 191, hp: 30,   spd: 40, def: 0.05, spdef: 0.05, types: ['grass'], gold: 3 },
  pineco:     { name: 'Pineco',     dex: 204, hp: 170,  spd: 24, def: 0.6,  spdef: 0.1,  types: ['bug'], gold: 12, hit: 8 },
  heracross:  { name: 'Heracross',  dex: 214, hp: 1700, spd: 20, def: 0.45, spdef: 0.15, types: ['bug', 'fighting'], gold: 100, lives: 4, hit: 32, hitRate: 1.4, boss: true },
  snorlax:   { name: 'Snorlax',   dex: 143, hp: 2200, spd: 16, def: 0.3,  spdef: 0.3,  types: ['normal'], gold: 120, lives: 5, hit: 40, hitRate: 1.6, boss: true }
};

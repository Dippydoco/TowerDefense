/* ============ save.js — the player's progress (this game's own; nothing is shared with Megamon) ============
 * Kept in this browser under the key td_save (G.Store adds the td_ prefix). Cloud saves come later
 * (Firestore td_saves/{uid}, rules first — see CLAUDE.md).
 */
G.Save = (() => {
  const KEY = 'save', VERSION = 1;
  let data = null;

  function fresh() {
    const collection = {};
    for (const id of G.Towers.STARTERS) collection[id] = { lvl: 1, candy: 0 };
    const research = {};
    for (const id of Object.keys(G.TrainerData.RESEARCH)) research[id] = 0;
    return {
      v: VERSION, berries: 150, collection, seen: {}, enemies: {},
      trainer: { name: 'Trainer', level: 1, xp: 0, look: { ...G.TrainerArt.DEFAULT }, skills: ['potion', 'repel'], specialty: 'fire' },
      bag: { poke: 5, great: 0, ultra: 0 },
      loadout: G.Towers.STARTERS.slice(0, 5),
      research, levels: {}, settings: { speed2: false, motion: true },
      tut: { intro: false, level: false, steps: {}, menus: {}, after: false }   // Professor Ryan's tutorial (js/ui/tutorial.js)
    };
  }

  function load() {
    const d = G.Store.get(KEY);
    data = d && d.v === VERSION ? Object.assign(fresh(), d) : fresh();
    data.trainer.look = G.TrainerArt.valid(data.trainer.look);       // (looks from before the trainer kit become the default)
    return data;
  }
  function save() { G.Store.set(KEY, data); }
  function reset() { data = fresh(); save(); }

  // ---------------- stars and research ----------------
  const starsEarned = () => Object.values(data.levels).reduce((a, l) => a + (l.stars || 0), 0);
  function starsSpent() {
    let n = 0;
    for (const v of Object.values(data.research)) for (let i = 0; i < v; i++) n += G.TrainerData.RESEARCH_COST[i];
    return n;
  }
  const starsFree = () => starsEarned() - starsSpent();
  /** Research level of a branch (0..5): how many of its nodes are bought. */
  const research = id => data.research[id] || 0;

  // ---------------- trainer ----------------
  /** Adds trainer XP; returns how many levels were gained. */
  function addXp(xp) {
    const t = data.trainer;
    let ups = 0;
    t.xp += xp;
    while (t.level < G.TrainerData.MAX_LEVEL && t.xp >= G.TrainerData.xpFor(t.level)) { t.xp -= G.TrainerData.xpFor(t.level); t.level++; ups++; }
    return ups;
  }
  const bagSize = () => 5 + (research('trainer') >= 2 ? 1 : 0);

  // ---------------- collection ----------------
  const owns = line => !!data.collection[line];
  /** A Pokémon line was caught: new → added; already owned → Candy. Returns 'new' or 'candy'. */
  function caught(line) {
    data.seen[line] = true;
    if (!owns(line)) { data.collection[line] = { lvl: 1, candy: 0 }; return 'new'; }
    data.collection[line].candy += 3;
    return 'candy';
  }
  /** Cost to raise a tower line to its next level (1..10): Berries + Candy. */
  const levelCost = lvl => ({ berries: 40 * lvl, candy: Math.ceil(lvl / 2) });
  /** Small permanent bonus from a line's level: +2% damage and health per level above 1. */
  const lineBonus = line => 1 + 0.02 * ((data.collection[line] ? data.collection[line].lvl : 1) - 1);

  // ---------------- levels ----------------
  /** Records a win. diff: casual | normal | veteran. coop: played with friends. */
  function recordWin(levelId, stars, diff, coop) {
    const ORDER = ['casual', 'normal', 'veteran'];
    const l = data.levels[levelId] || (data.levels[levelId] = { stars: 0, best: null, solo: false, coop: false });
    l.stars = Math.max(l.stars, stars);
    if (!l.best || ORDER.indexOf(diff) > ORDER.indexOf(l.best)) l.best = diff;
    if (coop) l.coop = true; else l.solo = true;
  }
  /** Is this level open? The first is; each other opens when the one before is won. */
  function unlocked(levelId) {
    const ls = G.Levels.LEVELS, i = ls.findIndex(l => l.id === levelId);
    return i <= 0 || !!data.levels[ls[i - 1].id];
  }

  return { load, save, reset, get data() { return data; }, starsEarned, starsSpent, starsFree, research, addXp, bagSize,
           owns, caught, levelCost, lineBonus, recordWin, unlocked };
})();

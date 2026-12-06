/* ============ towers.js — tower roles and the Pokémon lines that fill them ============
 * Every tower is a Pokémon line in one of six ROLES. The role is a template (how the tower behaves); the line fills
 * it in with a type, small stat tweaks, its look (one Pokédex number per tier) and two tier-4 branches.
 *
 * In a level a tower goes tier 1 → 2 → 3 (each upgrade evolves it), then picks one of its two branches (tier 4).
 *
 * Effects a branch (or a role) can carry, read by js/game/sim.js:
 *   dmgK rateK rangeK radiusK   multipliers (rateK < 1 = attacks more often)
 *   air        can hit flying enemies          detect   can hit hidden enemies
 *   burn  { dps, t }                           slow  { k, t }      (k = speed multiplier)
 *   stun  { chance, t }                        sleep { chance, t } (broken by damage)
 *   chain n    jumps to n more enemies         multi n  shoots n enemies at once
 *   crit chance (×2)                           airK     damage multiplier against flyers
 *   back { chance, d }  sends the enemy d px back along the path
 *   gold       extra gold every wave           heal     healing per second for nearby soldiers
 *   soldiers / shpK / sdmgK                    blockers: how many, their health, their damage
 */
G.Towers = (() => {
  const ROLES = {
    single:  { name: 'Single target', icon: 'dmg', tag: 'ONE', colour: '#ff9d4d', desc: 'Fast hits on one enemy. Can hit flyers.',
               cost: 70, range: 80, dmg: 9, rate: 0.55, cat: 'phys', air: true, shot: 'dart' },
    splash:  { name: 'Splash', icon: 'blast', tag: 'SPL', colour: '#ff5f5f', desc: 'Slow attacks that hit a group. Ground only.',
               cost: 90, range: 72, dmg: 16, rate: 1.6, radius: 26, cat: 'phys', air: false, shot: 'lob' },
    special: { name: 'Special', icon: 'spdef', tag: 'SPC', colour: '#b98cff', desc: 'Special damage: strong against high Defence.',
               cost: 85, range: 76, dmg: 14, rate: 1.05, cat: 'spec', air: true, shot: 'orb' },
    support: { name: 'Support', icon: 'slow', tag: 'SUP', colour: '#5fd0a0', desc: 'Weak hits that slow enemies down.',
               cost: 80, range: 66, dmg: 4, rate: 1.1, cat: 'spec', air: true, shot: 'orb', slow: { k: 0.55, t: 1.6 } },
    blocker: { name: 'Blocker', icon: 'blockers', tag: 'BLK', colour: '#6fa8ff', desc: 'Pokémon that stand on the path and hold enemies.',
               cost: 75, range: 56, dmg: 0, rate: 1, cat: 'phys', air: false, soldiers: 2, shp: 70, sdmg: 6, srate: 0.9, respawn: 9 },
    econ:    { name: 'Economy', icon: 'gold', tag: 'ECO', colour: '#ffd23f', desc: 'Extra gold every wave, and a weak attack.',
               cost: 100, range: 62, dmg: 5, rate: 1.0, cat: 'phys', air: true, shot: 'dart', gold: 15 }
  };
  const ROLE_ORDER = ['blocker', 'splash', 'single', 'special', 'support', 'econ'];

  // Per tier: damage, range and attack speed grow; the cost of the upgrade TO that tier (× the role's cost).
  const TIER = [null,
    { dmg: 1,    range: 1,    rate: 1,    hp: 1,   cost: 1 },
    { dmg: 1.65, range: 1.08, rate: 0.93, hp: 1.6, cost: 1.3 },
    { dmg: 2.5,  range: 1.16, rate: 0.86, hp: 2.4, cost: 1.9 },
    { dmg: 2.5,  range: 1.16, rate: 0.86, hp: 2.4, cost: 3.2 }];   // tier 4 = tier 3 + the branch

  /**
   * id → line. dex: the Pokédex number shown at tiers 1, 2, 3 (tier 4 looks like tier 3, with an aura).
   * Optional tweaks: dmgK, rangeK, rateK, shpK, soldiers (applied at every tier).
   */
  const LINES = {
    charmander: { name: 'Charmander', role: 'splash', type: 'fire', dex: [4, 5, 6],
      branches: [
        { id: 'blastburn', name: 'Blast Burn', desc: 'A much bigger blast that leaves enemies burning.', fx: { radiusK: 1.5, dmgK: 1.3, burn: { dps: 7, t: 3 } } },
        { id: 'dragonclaw', name: 'Dragon Claw', desc: 'Takes to the air: hits flyers and attacks faster.', fx: { air: true, rateK: 0.65, radiusK: 0.8 } }] },
    squirtle: { name: 'Squirtle', role: 'single', type: 'water', dex: [7, 8, 9],
      branches: [
        { id: 'hydrocannon', name: 'Hydro Cannon', desc: 'Huge single shots: big damage, slower.', fx: { dmgK: 2.4, rateK: 1.6, rangeK: 1.15 } },
        { id: 'rapidspin', name: 'Rapid Spin', desc: 'Shoots two enemies at once.', fx: { multi: 2, rateK: 0.85 } }] },
    bulbasaur: { name: 'Bulbasaur', role: 'support', type: 'grass', dex: [1, 2, 3],
      branches: [
        { id: 'sleeppowder', name: 'Sleep Powder', desc: 'Sometimes puts enemies to sleep until they are hit.', fx: { sleep: { chance: 0.22, t: 2 } } },
        { id: 'leechseed', name: 'Leech Seed', desc: 'Seeds drain enemies over time and heal nearby blockers.', fx: { burn: { dps: 6, t: 4 }, heal: 4 } }] },
    machop: { name: 'Machop', role: 'blocker', type: 'fighting', dex: [66, 67, 68],
      branches: [
        { id: 'dynamicpunch', name: 'Dynamic Punch', desc: 'Harder punches that can stun.', fx: { sdmgK: 1.4, stun: { chance: 0.25, t: 1 } } },
        { id: 'bulkup', name: 'Bulk Up', desc: 'Three tougher Pokémon on the path.', fx: { soldiers: 3, shpK: 1.6 } }] },
    abra: { name: 'Abra', role: 'special', type: 'psychic', dex: [63, 64, 65], detect: true,
      branches: [
        { id: 'psychic', name: 'Psychic', desc: 'Much stronger psychic blasts.', fx: { dmgK: 1.8 } },
        { id: 'teleport', name: 'Teleport', desc: 'Sometimes sends an enemy back along the path.', fx: { back: { chance: 0.18, d: 90 } } }] },
    meowth: { name: 'Meowth', role: 'econ', type: 'normal', dex: [52, 53, 53],
      branches: [
        { id: 'payday', name: 'Pay Day', desc: 'Much more gold every wave.', fx: { gold: 30 } },
        { id: 'fakeout', name: 'Fake Out', desc: 'Stronger slashes that can stun.', fx: { dmgK: 1.8, stun: { chance: 0.3, t: 0.6 } } }] },
    pidgey: { name: 'Pidgey', role: 'single', type: 'flying', dex: [16, 17, 18], rangeK: 1.1,
      branches: [
        { id: 'hurricane', name: 'Hurricane', desc: 'Long range, double damage to flyers.', fx: { rangeK: 1.3, airK: 2 } },
        { id: 'quickattack', name: 'Quick Attack', desc: 'Attacks much faster.', fx: { rateK: 0.6 } }] },
    geodude: { name: 'Geodude', role: 'splash', type: 'rock', dex: [74, 75, 76], dmgK: 1.1,
      branches: [
        { id: 'rockslide', name: 'Rock Slide', desc: 'Falling rocks that can stun a group.', fx: { stun: { chance: 0.2, t: 0.8 }, radiusK: 1.2 } },
        { id: 'earthquake', name: 'Earthquake', desc: 'A huge quake around the tower.', fx: { radiusK: 1.8, dmgK: 1.25 } }] },
    gastly: { name: 'Gastly', role: 'special', type: 'ghost', dex: [92, 93, 94], detect: true,
      branches: [
        { id: 'shadowball', name: 'Shadow Ball', desc: 'Stronger shadow blasts.', fx: { dmgK: 1.6, rangeK: 1.1 } },
        { id: 'hypnosis', name: 'Hypnosis', desc: 'Sometimes puts enemies to sleep.', fx: { sleep: { chance: 0.25, t: 2 } } }] },
    mareep: { name: 'Mareep', role: 'support', type: 'electric', dex: [179, 180, 181],
      branches: [
        { id: 'thunderwave', name: 'Thunder Wave', desc: 'Paralysis: enemies freeze for a moment.', fx: { stun: { chance: 0.25, t: 0.8 } } },
        { id: 'discharge', name: 'Discharge', desc: 'Lightning that jumps to 3 more enemies.', fx: { chain: 3, dmgK: 2.2 } }] },
    onix: { name: 'Onix', role: 'blocker', type: 'rock', dex: [95, 95, 208], soldiers: 1, shpK: 3, sdmgK: 1.6,
      branches: [
        { id: 'irontail', name: 'Iron Tail', desc: 'Crushing tail swipes.', fx: { sdmgK: 1.6 } },
        { id: 'sandstorm', name: 'Sandstorm', desc: 'Even tougher, and slows enemies it holds.', fx: { shpK: 1.8, slow: { k: 0.6, t: 1.5 } } }] },
    chansey: { name: 'Chansey', role: 'econ', type: 'normal', dex: [440, 113, 242],
      branches: [
        { id: 'softboiled', name: 'Soft-Boiled', desc: 'Heals nearby blockers quickly.', fx: { heal: 10 } },
        { id: 'luckyegg', name: 'Lucky Egg', desc: 'Lots of extra gold every wave.', fx: { gold: 35 } }] }
  };

  /** The lines a new player owns. */
  const STARTERS = ['charmander', 'squirtle', 'bulbasaur', 'machop', 'abra', 'meowth'];

  const cost = (line, tier) => Math.round(ROLES[LINES[line].role].cost * TIER[tier].cost / 5) * 5;
  const dexAt = (line, tier) => LINES[line].dex[Math.min(tier, 3) - 1];

  /**
   * A tower's base numbers at a tier (and branch at tier 4), before research, line level and high ground, for the
   * menus. Mirrors the core of stats() in js/game/sim.js (which adds the player's bonuses on top).
   */
  function statsAt(id, tier, branch = null) {
    const line = LINES[id], role = ROLES[line.role], T = TIER[tier], br = branch != null ? line.branches[branch].fx : {};
    const k = key => (line[key] || 1) * (br[key] || 1);
    const st = {
      role: line.role, cost: cost(id, tier), air: br.air != null ? br.air : role.air, detect: !!line.detect,
      range: role.range * T.range * k('rangeK'), dmg: role.dmg * T.dmg * k('dmgK'), rate: role.rate * T.rate * k('rateK'),
      radius: (role.radius || 0) * k('radiusK'), gold: role.gold ? role.gold * tier + (br.gold || 0) : 0,
      slow: br.slow || role.slow, burn: br.burn, stun: br.stun, sleep: br.sleep, chain: br.chain || 0, multi: br.multi || 1,
      airK: br.airK || 1, back: br.back, heal: br.heal || 0
    };
    if (line.role === 'blocker') {
      st.soldiers = br.soldiers || line.soldiers || role.soldiers;
      st.shp = role.shp * T.hp * (line.shpK || 1) * (br.shpK || 1);
      st.sdmg = role.sdmg * T.dmg * (line.sdmgK || 1) * (br.sdmgK || 1);
    }
    return st;
  }

  return { ROLES, ROLE_ORDER, TIER, LINES, STARTERS, cost, dexAt, statsAt };
})();

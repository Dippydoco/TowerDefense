/* ============ types.js — the type chart ============
 * The chart from the games (gen 6 onwards), copied from Megamon, softened so no tower is ever useless:
 *   games ×2 → ×1.6 · ×0.5 → ×0.6 · ×0 (immune) → ×0.3. Two types multiply, capped at [×0.3, ×2.4].
 * Used for tower attacks against enemies (the tower's type against the enemy's types).
 */
G.Types = (() => {
  // attacker -> { defender: multiplier from the games } (×1 ones aren't listed)
  const CHART = {
    normal:   { rock: .5, ghost: 0, steel: .5 },
    fire:     { fire: .5, water: .5, grass: 2, ice: 2, bug: 2, rock: .5, dragon: .5, steel: 2 },
    water:    { fire: 2, water: .5, grass: .5, ground: 2, rock: 2, dragon: .5 },
    electric: { water: 2, electric: .5, grass: .5, ground: 0, flying: 2, dragon: .5 },
    grass:    { fire: .5, water: 2, grass: .5, poison: .5, ground: 2, flying: .5, bug: .5, rock: 2, dragon: .5, steel: .5 },
    ice:      { fire: .5, water: .5, grass: 2, ice: .5, ground: 2, flying: 2, dragon: 2, steel: .5 },
    fighting: { normal: 2, ice: 2, poison: .5, flying: .5, psychic: .5, bug: .5, rock: 2, ghost: 0, dark: 2, steel: 2, fairy: .5 },
    poison:   { grass: 2, poison: .5, ground: .5, rock: .5, ghost: .5, steel: 0, fairy: 2 },
    ground:   { fire: 2, electric: 2, grass: .5, poison: 2, flying: 0, bug: .5, rock: 2, steel: 2 },
    flying:   { electric: .5, grass: 2, fighting: 2, bug: 2, rock: .5, steel: .5 },
    psychic:  { fighting: 2, poison: 2, psychic: .5, dark: 0, steel: .5 },
    bug:      { fire: .5, grass: 2, fighting: .5, poison: .5, flying: .5, psychic: 2, ghost: .5, dark: 2, steel: .5, fairy: .5 },
    rock:     { fire: 2, ice: 2, fighting: .5, ground: .5, flying: 2, bug: 2, steel: .5 },
    ghost:    { normal: 0, psychic: 2, ghost: 2, dark: .5 },
    dragon:   { dragon: 2, steel: .5, fairy: 0 },
    dark:     { fighting: .5, psychic: 2, ghost: 2, dark: .5, fairy: .5 },
    steel:    { fire: .5, water: .5, electric: .5, ice: 2, rock: 2, steel: .5, fairy: 2 },
    fairy:    { fire: .5, fighting: 2, poison: .5, dragon: 2, dark: 2, steel: .5 }
  };
  const SOFT = { 2: 1.6, 0.5: 0.6, 0: 0.3 };
  const MIN = 0.3, MAX = 2.4;
  const LIST = ['normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison', 'ground', 'flying',
                'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy'];
  const COLOUR = { normal: '#a8a77a', fire: '#ee8130', water: '#6390f0', electric: '#e8c41f', grass: '#7ac74c',
    ice: '#96d9d6', fighting: '#c22e28', poison: '#a33ea1', ground: '#e2bf65', flying: '#a98ff3', psychic: '#f95587',
    bug: '#a6b91a', rock: '#b6a136', ghost: '#735797', dragon: '#6f35fc', dark: '#705746', steel: '#b7b7ce', fairy: '#d685ad' };

  /** Multiplier of an attack of type `atk` against types `def`. */
  function mult(atk, def) {
    const row = CHART[atk];
    if (!row || !def) return 1;
    let m = 1;
    for (const t of def) if (row[t] != null) m *= SOFT[row[t]];
    return Math.min(MAX, Math.max(MIN, m));
  }
  const name = t => t ? t[0].toUpperCase() + t.slice(1) : '';

  return { CHART, LIST, COLOUR, mult, name };
})();

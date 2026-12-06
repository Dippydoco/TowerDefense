/* ============ levels.js — the campaign: regions and their levels ============
 * Coordinates are game pixels on a G.W x G.H (640 x 360) map.
 *
 * A level:
 *   path       points the enemies walk through, from the entrance to the exit (off the edges of the map)
 *   spots      build spots { x, y, kind? }  kind: 'high' (+range) — more kinds (water, big) later
 *   waves      [ [ { e, n, gap, at, wild } ... ], ... ]  each group: enemy id, how many, seconds between them,
 *              when the group starts (seconds into the wave); wild: a catchable wild Pokémon line instead of an enemy
 *   gold       starting gold     lives  starting lives
 *   wild       tower lines that can turn up to be caught here (shown in the preview)
 *   decor      seed for the trees, flowers and rocks drawn around the map
 *
 * Only "Training Grounds" is playable for now; the others are placeholders on the world map.
 */
G.Levels = (() => {
  const REGIONS = [
    { id: 'verdant', name: 'Verdant Woods', type: 'grass', desc: 'A quiet forest where the Shade first appeared.' }
  ];

  const LEVELS = [
    {
      id: 'v1', region: 'verdant', name: 'Training Grounds', map: { x: 18, y: 72 },
      desc: 'A gentle path through the meadow. Learn to build, upgrade and catch.',
      gold: 260, lives: 20, decor: 11,
      path: [[-24, 96], [96, 96], [150, 120], [176, 196], [236, 236], [330, 232], [378, 190], [392, 120], [440, 84],
             [520, 92], [560, 140], [566, 226], [600, 262], [664, 270]],
      spots: [
        { x: 92, y: 140 }, { x: 128, y: 58 }, { x: 212, y: 168 }, { x: 222, y: 280 }, { x: 290, y: 192 },
        { x: 300, y: 282 }, { x: 350, y: 132, kind: 'high' }, { x: 430, y: 140 }, { x: 452, y: 40 },
        { x: 510, y: 150 }, { x: 600, y: 190 }, { x: 528, y: 240 }
      ],
      wild: ['pidgey', 'geodude', 'mareep', 'gastly'],
      waves: [
        [{ e: 'rattata', n: 6, gap: 1.1 }],
        [{ e: 'rattata', n: 6, gap: 0.9 }, { e: 'caterpie', n: 4, gap: 1.4, at: 3 }],
        [{ e: 'weedle', n: 6, gap: 1 }, { e: 'zubat', n: 4, gap: 1.3, at: 4 }, { wild: 'pidgey', at: 6 }],
        [{ e: 'sandshrew', n: 4, gap: 1.6 }, { e: 'rattata', n: 8, gap: 0.6, at: 2 }],
        [{ e: 'oddish', n: 5, gap: 1.5 }, { e: 'spearow', n: 4, gap: 1.2, at: 3 }, { wild: 'geodude', at: 5 }],
        [{ e: 'magikarp', n: 3, gap: 2.5 }, { e: 'ekans', n: 6, gap: 1, at: 1 }],
        [{ e: 'diglett', n: 6, gap: 0.9 }, { e: 'mankey', n: 3, gap: 2, at: 3 }, { wild: 'mareep', at: 6 }],
        [{ e: 'dugtrio', n: 3, gap: 3 }, { e: 'raticate', n: 3, gap: 2, at: 2 }, { e: 'zubat', n: 6, gap: 0.8, at: 5 }],
        [{ e: 'sandshrew', n: 5, gap: 1.2 }, { e: 'oddish', n: 5, gap: 1.2, at: 1 }, { e: 'spearow', n: 6, gap: 0.8, at: 4 }, { wild: 'gastly', at: 8 }],
        [{ e: 'snorlax', n: 1, gap: 1 }, { e: 'rattata', n: 10, gap: 0.7, at: 3 }, { e: 'magikarp', n: 2, gap: 3, at: 8 }]
      ]
    },
    { id: 'v2', region: 'verdant', name: 'Mossy Crossing', map: { x: 34, y: 60 }, soon: true },
    { id: 'v3', region: 'verdant', name: 'Pollen Path', map: { x: 50, y: 74 }, soon: true },
    { id: 'v4', region: 'verdant', name: 'Old Mill Bridge', map: { x: 64, y: 56 }, soon: true },
    { id: 'v5', region: 'verdant', name: 'Berry Orchard', map: { x: 80, y: 40 }, soon: true },
    { id: 'vboss', region: 'verdant', name: 'The Shaded Grove', map: { x: 86, y: 18 }, soon: true, boss: true }
  ];

  const DIFFICULTY = {
    casual:  { name: 'Casual',  hp: 0.7, reward: 0.7, colour: '#d08b4a' },
    normal:  { name: 'Normal',  hp: 1,   reward: 1,   colour: '#c9d3e6' },
    veteran: { name: 'Veteran', hp: 1.35, reward: 1.3, colour: '#ffd23f' }
  };

  const byId = id => LEVELS.find(l => l.id === id);
  return { REGIONS, LEVELS, DIFFICULTY, byId };
})();

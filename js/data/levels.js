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
      // The path: from the Shade's mist on the left to the base (the house at the end).
      path: [[-24, 208], [104, 208], [140, 184], [150, 112], [184, 80], [330, 80], [372, 104], [380, 200], [404, 254],
             [480, 262], [516, 232], [524, 168], [556, 148], [600, 148], [606, 130]],
      spots: [
        { x: 72, y: 250 }, { x: 104, y: 150 }, { x: 196, y: 126 }, { x: 236, y: 40 }, { x: 304, y: 40 },
        { x: 250, y: 140, kind: 'high' }, { x: 302, y: 140, kind: 'high' },
        { x: 334, y: 232 }, { x: 430, y: 206 }, { x: 446, y: 306 }, { x: 476, y: 170 }, { x: 564, y: 198 }
      ],
      // Everything drawn on the map, placed by hand (js/game/render.js draws it). Tile coordinates are 16 px.
      scene: {
        house: { x: 574, y: 82 },                                        // the base: the path ends at its door
        plateau: { tx: 14, ty: 7, w: 7, h: 5, stairs: 3 },               // high ground (tiles), stairs in column 3
        fences: [
          { kind: 'wood', tx: 0, ty: 9, w: 4 },                          // a fence line (w tiles)
          { kind: 'wood', tx: 31, ty: 19, w: 3 },
          { kind: 'white', tx: 34, ty: 16, w: 5, h: 3 }                  // the base's garden (a box w x h)
        ],
        flowers: [[2, 5, 3], [8, 18, 2], [17, 19, 3], [27, 8, 2], [31, 2, 3], [35, 13, 2], [22, 13, 2], [12, 15, 2], [36, 19, 2]],
        bushes: [[4, 3], [5, 3], [26, 18], [10, 21], [30, 14], [38, 9], [19, 16]],
        // Pine forest around the edges: x, y (feet), 'pine' or 'cluster' (three pines).
        trees: [
          [10, 30, 'cluster'], [46, 18, 'pine'], [70, 40, 'pine'], [114, 30, 'cluster'], [24, 112, 'pine'], [40, 150, 'cluster'],
          [8, 300, 'cluster'], [28, 350, 'pine'], [140, 338, 'cluster'], [190, 300, 'pine'], [214, 352, 'pine'], [262, 330, 'cluster'],
          [372, 344, 'cluster'], [520, 340, 'cluster'], [600, 330, 'pine'], [630, 224, 'cluster'], [626, 50, 'pine'], [420, 30, 'cluster'],
          [470, 52, 'pine'], [500, 24, 'pine'], [440, 120, 'pine'], [212, 230, 'pine'], [276, 274, 'pine']
        ],
        // Wild Pokémon living here (just scenery): Pokédex no., position, animation, direction (0 down ... 6 left).
        mons: [
          { dex: 25, x: 570, y: 286, anim: 'Idle', dir: 7 }, { dex: 133, x: 598, y: 282, anim: 'Idle', dir: 1 },
          { dex: 43, x: 290, y: 312, anim: 'Sleep', dir: 0 }, { dex: 79, x: 30, y: 262, anim: 'Sleep', dir: 0 },
          { dex: 12, x: 138, y: 296, anim: 'Idle', dir: 1 }, { dex: 16, x: 486, y: 92, anim: 'Idle', dir: 6 },
          { dex: 187, x: 412, y: 140, anim: 'Idle', dir: 0 }, { dex: 183, x: 230, y: 214, anim: 'Idle', dir: 2 }
        ]
      },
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

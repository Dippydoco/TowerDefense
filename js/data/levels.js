/* ============ levels.js — the campaign: regions and their levels ============
 * Coordinates are game pixels on a G.W x G.H (640 x 360) map.
 *
 * A level:
 *   path       points the enemies walk through, from the entrance to the exit (off the edges of the map)
 *   paths      instead of path: several paths (they may meet); a wave group picks one with path: n, or 'alt' to take turns
 *   zones      patches that do something, e.g. { kind: 'pollen', x, y, r, bed, every, t, k, phase } (see js/game/sim.js)
 *   spots      build spots { x, y, kind? }  kind: 'high' (+range) — more kinds (water, big) later
 *   waves      [ [ { e, n, gap, at, wild } ... ], ... ]  each group: enemy id, how many, seconds between them,
 *              when the group starts (seconds into the wave); wild: a catchable wild Pokémon line instead of an enemy
 *   gold       starting gold     lives  starting lives
 *   wild       tower lines that can turn up to be caught here (shown in the preview)
 *   decor      seed for the trees, flowers and rocks drawn around the map
 *
 * Levels without waves (soon: true) are placeholders on the world map. Check hand-made scenes with
 * node tools/check_levels.js (it finds anything overlapping the paths, the spots or each other).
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
          [10, 30, 'cluster'], [46, 18, 'pine'], [70, 40, 'pine'], [114, 30, 'cluster'], [24, 112, 'pine'], [40, 128, 'cluster'],
          [8, 300, 'cluster'], [28, 350, 'pine'], [140, 338, 'cluster'], [190, 300, 'pine'], [214, 352, 'pine'], [262, 330, 'cluster'],
          [372, 344, 'cluster'], [520, 350, 'pine'], [600, 340, 'pine'], [630, 224, 'cluster'], [626, 50, 'pine'], [420, 30, 'cluster'],
          [470, 52, 'pine'], [500, 24, 'pine'], [440, 120, 'pine'], [212, 230, 'pine'], [276, 274, 'pine']
        ],
        // Wild Pokémon living here (just scenery): Pokédex no., position, animation, direction (0 down ... 6 left).
        mons: [
          { dex: 25, x: 570, y: 286, anim: 'Idle', dir: 7 }, { dex: 133, x: 598, y: 286, anim: 'Idle', dir: 1 },
          { dex: 43, x: 310, y: 300, anim: 'Sleep', dir: 0 }, { dex: 79, x: 54, y: 288, anim: 'Sleep', dir: 0 },
          { dex: 12, x: 150, y: 280, anim: 'Idle', dir: 1 }, { dex: 16, x: 486, y: 92, anim: 'Idle', dir: 6 },
          { dex: 187, x: 412, y: 140, anim: 'Idle', dir: 0 }, { dex: 183, x: 236, y: 236, anim: 'Idle', dir: 2 }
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
    {
      id: 'v2', region: 'verdant', name: 'Mossy Crossing', map: { x: 34, y: 60 },
      desc: 'Two trails through the old standing stones meet in the middle. Watch both!',
      gold: 330, lives: 20, decor: 23,
      // Two paths: one from the north-west, one from the south-west. They join and leave to the east together.
      paths: [
        [[-24, 76], [80, 76], [132, 96], [176, 136], [228, 176], [300, 186], [388, 186], [428, 210], [442, 262], [492, 298], [560, 292], [598, 246], [610, 180], [664, 176]],
        [[-24, 292], [92, 292], [150, 268], [200, 226], [250, 196], [300, 186], [388, 186], [428, 210], [442, 262], [492, 298], [560, 292], [598, 246], [610, 180], [664, 176]]
      ],
      spots: [
        { x: 132, y: 184 }, { x: 64, y: 44 }, { x: 196, y: 86 }, { x: 170, y: 340 }, { x: 204, y: 300 },
        { x: 300, y: 140 }, { x: 300, y: 232 }, { x: 386, y: 140 }, { x: 384, y: 238 },
        { x: 518, y: 248 }, { x: 500, y: 340 }, { x: 560, y: 196 }, { x: 46, y: 184 }
      ],
      scene: {
        rings: [[5, 10]],
        smallRings: [[31, 4], [17, 17]],
        ledges: [[24, 1]],
        hedges: [[26, 8], [27, 8], [36, 21]],
        stumps: [[31, 7], [2, 21]],
        flowers: [[4, 7, 2], [6, 13, 2], [18, 15, 2], [30, 21, 2], [37, 18, 2], [21, 8, 3], [26, 5, 2]],
        bushes: [[3, 4], [10, 16], [19, 22], [33, 13], [38, 7]],
        trees: [
          [16, 30, 'pine'], [110, 34, 'cluster'], [356, 30, 'pine'], [352, 72, 'pine'], [470, 40, 'cluster'],
          [540, 90, 'pine'], [622, 60, 'pine'], [628, 130, 'pine'], [478, 160, 'pine'], [440, 120, 'pine'],
          [10, 250, 'pine'], [130, 350, 'pine'], [350, 300, 'pine'], [410, 340, 'pine'],
          [614, 352, 'pine'], [628, 300, 'pine'], [250, 270, 'pine']
        ],
        mons: [
          { dex: 74, x: 250, y: 120, anim: 'Sleep', dir: 0 }, { dex: 46, x: 330, y: 100, anim: 'Idle', dir: 1 },
          { dex: 183, x: 104, y: 238, anim: 'Idle', dir: 2 }, { dex: 191, x: 520, y: 36, anim: 'Idle', dir: 0 },
          { dex: 16, x: 440, y: 330, anim: 'Idle', dir: 6 }, { dex: 79, x: 40, y: 118, anim: 'Sleep', dir: 0 }
        ]
      },
      wild: ['onix', 'gastly', 'pidgey'],
      waves: [
        [{ e: 'rattata', n: 6, gap: 1.0, path: 'alt' }],
        [{ e: 'paras', n: 5, gap: 1.6, path: 0 }, { e: 'rattata', n: 6, gap: 0.9, at: 2, path: 1 }],
        [{ e: 'weedle', n: 8, gap: 0.8, path: 'alt' }, { e: 'ledyba', n: 4, gap: 1.3, at: 4, path: 0 }, { wild: 'onix', at: 6, path: 1 }],
        [{ e: 'sandshrew', n: 4, gap: 1.6, path: 1 }, { e: 'venonat', n: 4, gap: 1.5, at: 1, path: 0 }],
        [{ e: 'bellsprout', n: 8, gap: 0.7, path: 'alt' }, { e: 'zubat', n: 5, gap: 1.1, at: 4, path: 0 }],
        [{ e: 'pineco', n: 3, gap: 3, path: 0 }, { e: 'paras', n: 6, gap: 1.2, at: 1, path: 1 }, { wild: 'gastly', at: 8, path: 0 }],
        [{ e: 'diglett', n: 6, gap: 0.9, path: 'alt' }, { e: 'mankey', n: 3, gap: 2, at: 3, path: 1 }],
        [{ e: 'venonat', n: 5, gap: 1.1, path: 'alt' }, { e: 'spearow', n: 5, gap: 0.8, at: 4, path: 1 }, { e: 'weepinbell', n: 1, gap: 1, at: 6, path: 0 }],
        [{ e: 'dugtrio', n: 1, gap: 4, path: 0 }, { e: 'pineco', n: 2, gap: 3, at: 1, path: 1 }, { e: 'ledyba', n: 6, gap: 0.6, at: 5, path: 'alt' }, { wild: 'pidgey', at: 9, path: 1 }],
        [{ e: 'weepinbell', n: 2, gap: 3, path: 'alt' }, { e: 'raticate', n: 3, gap: 2, at: 2, path: 'alt' }, { e: 'venomoth', n: 3, gap: 2, at: 6, path: 0 }, { e: 'magikarp', n: 1, gap: 3, at: 8, path: 0 }]
      ]
    },
    {
      id: 'v3', region: 'verdant', name: 'Pollen Path', map: { x: 50, y: 74 },
      desc: 'A winding trail through the flower meadows. The flowers here puff sleepy pollen...',
      gold: 300, lives: 20, decor: 37,
      path: [[-24, 60], [120, 60], [170, 84], [190, 140], [150, 196], [110, 240], [130, 296], [220, 316], [320, 300], [360, 250],
             [350, 180], [380, 120], [460, 96], [540, 120], [566, 190], [540, 250], [580, 300], [664, 300]],
      // Pollen beds: every few seconds they puff, and enemies close by (not flyers, not Grass types) slow right down.
      zones: [
        { kind: 'pollen', x: 220, y: 92, r: 54, bed: 16, every: 6, t: 2.5, k: 0.35, phase: 2 },
        { kind: 'pollen', x: 176, y: 262, r: 54, bed: 16, every: 6, t: 2.5, k: 0.35, phase: 4 },
        { kind: 'pollen', x: 396, y: 206, r: 54, bed: 16, every: 6, t: 2.5, k: 0.35, phase: 0 },
        { kind: 'pollen', x: 500, y: 62, r: 54, bed: 16, every: 6, t: 2.5, k: 0.35, phase: 3 }
      ],
      spots: [
        { x: 60, y: 104 }, { x: 232, y: 40 }, { x: 236, y: 150 }, { x: 98, y: 182 }, { x: 64, y: 292 }, { x: 180, y: 348 },
        { x: 258, y: 262 }, { x: 304, y: 200 }, { x: 302, y: 344 }, { x: 420, y: 150 }, { x: 604, y: 168 }, { x: 486, y: 200 },
        { x: 520, y: 320 }
      ],
      scene: {
        flowers: [[0, 8, 3], [1, 16, 2], [7, 13, 2], [12, 2, 3], [17, 12, 2], [19, 6, 2], [24, 4, 3], [26, 12, 2], [22, 21, 3],
                  [28, 22, 2], [33, 15, 2], [36, 10, 3], [37, 2, 2], [31, 0, 3], [3, 21, 2], [13, 22, 2], [9, 8, 2], [27, 18, 2]],
        bushes: [[5, 4], [16, 0], [23, 15], [34, 4], [38, 13], [30, 10], [2, 13]],
        hedges: [[25, 0], [26, 0], [27, 0], [0, 10], [0, 11], [19, 9], [11, 13]],
        fences: [{ kind: 'wood', tx: 36, ty: 8, w: 3 }, { kind: 'wood', tx: 0, ty: 18, w: 3 }],
        trees: [
          [20, 30, 'pine'], [92, 20, 'pine'], [300, 34, 'cluster'], [340, 50, 'pine'], [600, 40, 'cluster'], [632, 100, 'pine'],
          [630, 230, 'pine'], [20, 230, 'pine'], [22, 356, 'cluster'], [90, 350, 'pine'], [400, 352, 'cluster'], [610, 352, 'pine'],
          [460, 290, 'pine'], [290, 120, 'pine']
        ],
        mons: [
          { dex: 12, x: 300, y: 82, anim: 'Idle', dir: 1 }, { dex: 187, x: 444, y: 258, anim: 'Idle', dir: 0 },
          { dex: 191, x: 38, y: 154, anim: 'Idle', dir: 0 }, { dex: 43, x: 362, y: 336, anim: 'Sleep', dir: 0 },
          { dex: 25, x: 506, y: 170, anim: 'Idle', dir: 7 }, { dex: 165, x: 200, y: 214, anim: 'Idle', dir: 2 }
        ]
      },
      wild: ['chansey', 'mareep', 'geodude'],
      waves: [
        [{ e: 'caterpie', n: 6, gap: 1.2 }, { e: 'sunkern', n: 4, gap: 1.0, at: 4 }],
        [{ e: 'weedle', n: 6, gap: 0.9 }, { e: 'paras', n: 4, gap: 1.5, at: 3 }],
        [{ e: 'venonat', n: 4, gap: 1.5 }, { e: 'ledyba', n: 5, gap: 1.1, at: 3 }, { wild: 'chansey', at: 6 }],
        [{ e: 'bellsprout', n: 8, gap: 0.7 }, { e: 'rattata', n: 6, gap: 0.6, at: 2 }],
        [{ e: 'pineco', n: 3, gap: 3 }, { e: 'oddish', n: 5, gap: 1.3, at: 2 }, { wild: 'mareep', at: 6 }],
        [{ e: 'venomoth', n: 3, gap: 2.4 }, { e: 'sunkern', n: 10, gap: 0.5, at: 1 }],
        [{ e: 'weepinbell', n: 2, gap: 4 }, { e: 'raticate', n: 3, gap: 2.2, at: 2 }, { e: 'mankey', n: 3, gap: 2, at: 6 }],
        [{ e: 'venonat', n: 8, gap: 0.9 }, { e: 'spearow', n: 6, gap: 0.8, at: 4 }, { wild: 'geodude', at: 8 }],
        [{ e: 'pineco', n: 4, gap: 2.5 }, { e: 'paras', n: 8, gap: 0.9, at: 1 }, { e: 'venomoth', n: 3, gap: 2, at: 7 }],
        [{ e: 'heracross', n: 1, gap: 1 }, { e: 'bellsprout', n: 10, gap: 0.6, at: 3 }, { e: 'ledyba', n: 8, gap: 0.7, at: 6 }]
      ]
    },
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

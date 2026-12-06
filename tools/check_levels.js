/* ============ check_levels.js — finds clipping in the hand-made levels ============
 * Usage:  node tools/check_levels.js [levelId]
 * For every level with a scene, checks that nothing overlaps what it shouldn't:
 *   · build spots: clear of the paths (30 px from the centre line) and of each other (40 px)
 *   · trees, the house, rock rings, ledges, standing stones, hedges, stumps, sand pits, pollen beds, scenery
 *     Pokémon: clear of the paths (their box at least 21 px from the centre line), of the spots, and of each other
 *   · everything inside the map
 * Prints each problem; exits with 1 if there are any.
 */
const path = require('path');
global.G = { W: 640, H: 360 };
require(path.join(__dirname, '../js/data/levels.js'));

const only = process.argv[2];
let problems = 0;
const say = (L, msg) => { problems++; console.log(`${L.id} ${L.name}: ${msg}`); };

function segDist(px, py, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
  let k = ((px - a[0]) * dx + (py - a[1]) * dy) / l2; k = Math.max(0, Math.min(1, k));
  return Math.hypot(a[0] + dx * k - px, a[1] + dy * k - py);
}
const pathDist = (paths, x, y) => Math.min(...paths.flatMap(P => P.slice(1).map((b, i) => segDist(x, y, P[i], b))));
/** Distance from a box [x0, y0, x1, y1] to the nearest path centre line (sampled). */
function boxPathDist(paths, b) {
  let best = 1e9;
  for (let x = b[0]; x <= b[2]; x += 2) for (const y of [b[1], b[3]]) best = Math.min(best, pathDist(paths, x, y));
  for (let y = b[1]; y <= b[3]; y += 2) for (const x of [b[0], b[2]]) best = Math.min(best, pathDist(paths, x, y));
  // inside the box?
  for (const P of paths) for (const p of P) if (p[0] > b[0] && p[0] < b[2] && p[1] > b[1] && p[1] < b[3]) best = 0;
  return best;
}
const boxPointDist = (b, x, y) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - y, 0, y - b[3]));
const overlap = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

for (const L of G.Levels.LEVELS) {
  if (!L.scene || (only && L.id !== only)) continue;
  const paths = L.paths || [L.path], sc = L.scene;
  // Spots
  L.spots.forEach((s, i) => {
    const d = pathDist(paths, s.x, s.y);
    if (d < 30) say(L, `spot ${i} (${s.x},${s.y}) is ${d.toFixed(0)} px from the path`);
    L.spots.forEach((t, j) => { if (j > i && Math.hypot(s.x - t.x, s.y - t.y) < 40) say(L, `spots ${i} and ${j} are too close`); });
    if (s.x < 16 || s.x > G.W - 16 || s.y < 20 || s.y > G.H - 12) say(L, `spot ${i} is at the edge`);
    // the HUD: lives/gold panel (top-left), wave button (top-centre), speed/pause (top-right), skills (bottom-left)
    for (const [x0, y0, x1, y1, n] of [[0, 0, 196, 36, 'lives panel'], [252, 0, 388, 32, 'wave button'], [G.W - 56, 0, G.W, 34, 'speed buttons'], [0, G.H - 40, 140, G.H, 'skill buttons']])
      if (s.x + 14 > x0 && s.x - 14 < x1 && s.y + 6 > y0 && s.y - 8 < y1) say(L, `spot ${i} is under the ${n}`);
  });
  // Things with a box: [name, box, solid (can't overlap other solid things)]
  const things = [];
  const T = (name, b, solid = true) => things.push({ name, b, solid });
  const tileBox = (tx, ty, w, h) => [tx * 16, ty * 16, tx * 16 + w, ty * 16 + h];
  for (const [x, y, k] of sc.trees || []) {
    const [w, h] = k === 'cluster' ? [64, 48] : [32, 32];
    // the trunk/feet need to be clear; the top of a canopy may hang over grass but not the path
    T(`${k} (${x},${y})`, [x - w / 2 + 4, y - h + 2, x + w / 2 - 4, y]);
  }
  if (sc.house) T('house', [sc.house.x, sc.house.y, sc.house.x + 64, sc.house.y + 48]);
  for (const [tx, ty] of sc.rings || []) T(`ring (${tx},${ty})`, tileBox(tx, ty, 32, 32));
  for (const [tx, ty] of sc.smallRings || []) T(`small ring (${tx},${ty})`, tileBox(tx, ty, 32, 32));
  for (const [tx, ty] of sc.ledges || []) T(`ledge (${tx},${ty})`, tileBox(tx, ty, 48, 32));
  for (const [tx, ty] of sc.hedges || []) T(`hedge (${tx},${ty})`, tileBox(tx, ty, 16, 16));
  for (const [tx, ty] of sc.stumps || []) T(`stump (${tx},${ty})`, tileBox(tx, ty, 16, 16));
  for (const f of sc.fences || []) {
    if (!f.h) { T(`fence (${f.tx},${f.ty})`, tileBox(f.tx, f.ty, f.w * 16, 16)); continue; }
    // a fenced box: only its four sides count (things may stand inside it)
    T(`fence (${f.tx},${f.ty}) top`, tileBox(f.tx, f.ty, f.w * 16, 16));
    T(`fence (${f.tx},${f.ty}) bottom`, tileBox(f.tx, f.ty + f.h - 1, f.w * 16, 16));
    T(`fence (${f.tx},${f.ty}) left`, tileBox(f.tx, f.ty + 1, 16, (f.h - 2) * 16));
    T(`fence (${f.tx},${f.ty}) right`, tileBox(f.tx + f.w - 1, f.ty + 1, 16, (f.h - 2) * 16));
  }
  if (sc.plateau) T('plateau', tileBox(sc.plateau.tx, sc.plateau.ty, sc.plateau.w * 16, sc.plateau.h * 16), false);
  for (const z of L.zones || []) { const r = z.bed || 20; T(`pollen bed (${z.x},${z.y})`, [z.x - r, z.y - r * 0.6, z.x + r, z.y + r * 0.6], false); }
  for (const m of sc.mons || []) T(`Pokémon ${m.dex} (${m.x},${m.y})`, [m.x - 8, m.y - 14, m.x + 8, m.y]);
  for (const t of things) {
    const b = t.b;
    if (b[0] < -40 || b[2] > G.W + 40 || b[1] < -40 || b[3] > G.H + 20) say(L, `${t.name} is off the map`);
    if (t.name === 'plateau') continue;
    const d = boxPathDist(paths, b);
    const need = t.name === 'house' ? 0 : t.name.startsWith('pollen') ? 20 : 21;   // the path ends at the house door
    if (d < need) say(L, `${t.name} touches the path (${d.toFixed(0)} px from its centre)`);
    L.spots.forEach((s, i) => {
      if (sc.plateau && s.kind === 'high') return;
      const dd = boxPointDist(b, s.x, s.y);
      if (dd < 16) say(L, `${t.name} covers spot ${i}`);
    });
  }
  for (let i = 0; i < things.length; i++) for (let j = i + 1; j < things.length; j++) {
    const a = things[i], c = things[j];
    if (!a.solid || !c.solid) continue;
    if (overlap(a.b, c.b)) {
      // trees may overlap each other a little (a forest), as long as their feet don't
      const trees = /^(pine|cluster)/.test(a.name) && /^(pine|cluster)/.test(c.name);
      if (trees) { if (Math.abs(a.b[3] - c.b[3]) < 6 && overlap([a.b[0] + 6, a.b[3] - 8, a.b[2] - 6, a.b[3]], [c.b[0] + 6, c.b[3] - 8, c.b[2] - 6, c.b[3]])) say(L, `${a.name} and ${c.name} stand on each other`); continue; }
      // a Pokémon in front of a tree's canopy is fine; behind its trunk (or a fence) is clipping
      const mon = [a, c].find(t => t.name.startsWith('Pokémon')), tree = [a, c].find(t => /^(pine|cluster)/.test(t.name));
      if (mon && tree && mon.b[3] > tree.b[3] + 2) continue;
      say(L, `${a.name} overlaps ${c.name}`);
    }
  }
}
console.log(problems ? `${problems} problem(s)` : 'no clipping found');
process.exit(problems ? 1 : 0);

/* ============ render.js — draws a level (reads the simulation, never changes it) ============
 * - The map (grass, path, trees, build spots) is drawn once into an offscreen canvas per level.
 * - Every frame: the Shade mist at the entrance, then everything with a position, sorted by y (things lower on
 *   the screen are in front), then shots, effects and particles.
 * Effects come from the simulation's events (sim.events), read and cleared by G.Play each frame.
 * Particles and wobbles use Math.random(): they're only for show and never affect the game.
 */
G.Render = (() => {
  let ground = null, groundFor = null;
  const anims = new WeakMap();          // entity → Animator
  let parts = [], rings = [], texts = [], lines = [];
  const typeCol = t => G.Types.COLOUR[t] || '#ffffff';

  // ---------------- the map ----------------
  // Tiles: "Pokémon-inspired 16x16 tiles" by RedVoxel (CC BY-SA 3.0), assets/tiles/redvoxel.png. [col, row] of 16 px.
  const TILES = G.Assets.img('assets/tiles/redvoxel.png');
  let tilesReady = false;
  TILES.addEventListener('load', () => { tilesReady = true; });
  const T = { grass: [[5, 5], [6, 5], [4, 8], [6, 8]], sand: [4, 5],
              flowers: [[7, 0], [7, 1], [7, 3], [7, 4]], bushes: [[0, 5], [1, 5]], hedge: [1, 6],
              fence: [1, 9], post: [0, 9] };
  const tile = (x, t, dx, dy) => x.drawImage(TILES, t[0] * 16, t[1] * 16, 16, 16, Math.round(dx), Math.round(dy), 16, 16);
  // From the Ninja Adventure asset pack by Pixel-boy and AAA (CC0): pine trees and the base's house.
  const NATURE = G.Assets.img('assets/tiles/ninja-nature.png'), HOUSE = G.Assets.img('assets/tiles/ninja-house.png');
  const SPR = { pine: [NATURE, 32, 0, 32, 32], cluster: [NATURE, 0, 32, 64, 48], house: [HOUSE, 192, 0, 64, 48] };
  /** Draws a sprite [img, sx, sy, w, h] with its feet (bottom centre) at (fx, fy). */
  const sprite = (x, sp, fx, fy) => x.drawImage(sp[0], sp[1], sp[2], sp[3], sp[4], Math.round(fx - sp[3] / 2), Math.round(fy - sp[4]), sp[3], sp[4]);
  // Plateau (high ground) tiles: corners, edges, cliff face, stairs. Sand clearing under build spots (a pixel rect).
  const PLAT = { tl: [4, 0], t: [5, 0], tr: [6, 0], l: [4, 1], r: [6, 1], bl: [4, 2], b: [5, 2], br: [6, 2], stairs: [5, 1] };
  const FENCE = { wood: { line: [1, 9], tl: [0, 9], t: [1, 9], tr: [2, 9], l: [0, 10], r: [2, 10], bl: [0, 11], b: [1, 11], br: [2, 11] },
                  white: { line: [4, 9], tl: [3, 9], t: [4, 9], tr: [5, 9], l: [3, 10], r: [5, 10], bl: [3, 11], b: [4, 11], br: [5, 11] } };
  const loaded = i => i.complete && i.naturalWidth > 0;
  /** Resolves once the map art has loaded (a level waits for it before starting). */
  const ready = () => new Promise(res => { (function c() { loaded(TILES) && loaded(NATURE) && loaded(HOUSE) ? (tilesReady = true, res()) : setTimeout(c, 30); })(); });

  /** A hand-placed scene (level.scene): plateau, clearings, flowers, bushes, fences. Trees and the house come later. */
  function drawScene(x, S, sc, rnd) {
    if (sc.plateau) {
      const { tx, ty, w, h, stairs } = sc.plateau;
      x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect((tx + 0.3) * 16, (ty + h) * 16, (w - 0.3) * 16, 5);    // shadow below the cliff
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const top = j === 0, bot = j === h - 1, left = i === 0, right = i === w - 1;
        let t = bot ? (left ? PLAT.bl : right ? PLAT.br : PLAT.b) : top ? (left ? PLAT.tl : right ? PLAT.tr : PLAT.t) : left ? PLAT.l : right ? PLAT.r : T.grass[Math.floor(rnd() * 4)];
        if (j === h - 2 && i === stairs) t = PLAT.stairs;
        tile(x, t, (tx + i) * 16, (ty + j) * 16);
      }
    }
    // Flower and bush tiles carry their own grass, so one too close to the path or a spot would cover it: skip those.
    const clear = (tx, ty) => { const cx = tx * 16 + 8, cy = ty * 16 + 8;
      return S.nearestAny(cx, cy).dist > 32 && !S.spots.some(s => Math.hypot(s.x - cx, s.y - cy) < 28) && !(sc.keepClear || []).some(([x0, y0, x1, y1]) => cx > x0 && cx < x1 && cy > y0 && cy < y1); };
    // Big tile pieces from the RedVoxel sheet, placed by tile position: [tx, ty].
    const piece = (sx, sy, w, h, tx, ty) => x.drawImage(TILES, sx, sy, w, h, tx * 16, ty * 16, w, h);
    for (const [tx, ty] of sc.rings || []) piece(0, 0, 32, 32, tx, ty);              // a mossy rock ring
    for (const [tx, ty] of sc.smallRings || []) piece(32, 32, 32, 32, tx, ty);
    for (const [tx, ty] of sc.ledges || []) piece(64, 48, 48, 16, tx, ty), piece(64, 64, 48, 16, tx, ty + 1);   // a low rock ledge
    for (const [tx, ty] of sc.hedges || []) piece(16, 96, 16, 16, tx, ty);
    for (const [tx, ty] of sc.stumps || []) piece(0, 96, 16, 16, tx, ty);
    // Pollen beds (level.zones): a round bed of pink and white flowers around each zone.
    for (const z of S.zones || []) {
      x.fillStyle = 'rgba(40,90,50,.35)'; x.beginPath(); x.ellipse(z.x, z.y + 2, z.bed || 20, (z.bed || 20) * 0.6, 0, 0, 6.2832); x.fill();
      x.fillStyle = 'rgba(120,200,120,.5)'; x.beginPath(); x.ellipse(z.x, z.y, (z.bed || 20) - 3, ((z.bed || 20) - 3) * 0.6, 0, 0, 6.2832); x.fill();
      const n = 14;
      for (let i = 0; i < n; i++) {
        const a = i / n * 6.2832 + rnd() * 0.3, rr = (z.bed || 20) * (0.25 + rnd() * 0.6);
        const fx = Math.round(z.x + Math.cos(a) * rr), fy = Math.round(z.y + Math.sin(a) * rr * 0.6);
        x.fillStyle = '#2f7a3a'; x.fillRect(fx, fy + 1, 1, 2);
        x.fillStyle = rnd() < 0.6 ? '#ff8ac8' : '#fff0f8'; x.fillRect(fx - 1, fy - 1, 3, 3);
        x.fillStyle = '#ffe14a'; x.fillRect(fx, fy, 1, 1);
      }
    }
    for (const [tx, ty, n] of sc.flowers || []) { const f = T.flowers[Math.floor(rnd() * T.flowers.length)]; for (let i = 0; i < n; i++) if (clear(tx + i, ty)) tile(x, f, (tx + i) * 16, ty * 16); }
    for (const [tx, ty] of sc.bushes || []) if (clear(tx, ty)) tile(x, T.bushes[Math.floor(rnd() * 2)], tx * 16, ty * 16);
    for (const f of sc.fences || []) {
      const F = FENCE[f.kind];
      if (!f.h) { for (let i = 0; i < f.w; i++) tile(x, F.line, (f.tx + i) * 16, f.ty * 16); continue; }
      for (let j = 0; j < f.h; j++) for (let i = 0; i < f.w; i++) {
        const top = j === 0, bot = j === f.h - 1, left = i === 0, right = i === f.w - 1;
        const t = top ? (left ? F.tl : right ? F.tr : F.t) : bot ? (left ? F.bl : right ? F.br : F.b) : left ? F.l : right ? F.r : null;
        if (t) tile(x, t, (f.tx + i) * 16, (f.ty + j) * 16);
      }
    }
  }

  function buildGround(S) {
    const L = S.level, c = document.createElement('canvas');
    c.width = G.W; c.height = G.H;
    const x = c.getContext('2d');
    let seed = L.decor || 1;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    // Grass: the tileset's grass tiles, mixed at random.
    for (let ty = 0; ty < G.H; ty += 16) for (let tx = 0; tx < G.W; tx += 16) tile(x, T.grass[Math.floor(rnd() * T.grass.length)], tx, ty);
    const nearPath = (px, py, r) => S.nearestAny(px, py).dist < r;
    const nearSpot = (px, py, r) => S.spots.some(s => Math.hypot(s.x - px, s.y - py) < r);
    // Path: the tileset's soft light-green edge, then sand (its sand tile as a texture), then pebbles.
    const stroke = (w, col) => {
      x.strokeStyle = col; x.lineWidth = w; x.lineJoin = 'round'; x.lineCap = 'round';
      x.beginPath(); for (const P of S.paths) P.pts.forEach(([px, py], i) => i ? x.lineTo(px, py) : x.moveTo(px, py)); x.stroke();
    };
    // Sand clearings under the build spots (scene levels, not on high ground): drawn before the path, so a spot close
    // to the path never covers its edge.
    if (L.scene) for (const s of S.spots) if (s.kind !== 'high') x.drawImage(TILES, 68, 110, 40, 32, Math.round(s.x - 20), Math.round(s.y - 8), 40, 32);
    const sandC = document.createElement('canvas'); sandC.width = sandC.height = 16; tile(sandC.getContext('2d'), T.sand, 0, 0);
    stroke(38, '#70c0a0'); stroke(32, '#a0d0c0'); stroke(29, '#c4a078'); stroke(27, x.createPattern(sandC, 'repeat'));
    for (const P of S.paths) for (let d = 0; d < P.total; d += 3) {
      if (rnd() < 0.55) continue;
      const p = P.posAt(d), n = Math.hypot(p.dx, p.dy) || 1, off = (rnd() - 0.5) * 24;
      x.fillStyle = rnd() < 0.5 ? '#b08460' : '#e8dca0';
      x.fillRect(Math.round(p.x - p.dy / n * off), Math.round(p.y + p.dx / n * off), rnd() < 0.2 ? 2 : 1, 1);
    }
    if (L.scene) {
      drawScene(x, S, L.scene, rnd);
    } else {
    // Flowers: the tileset's flower tiles, in small patches.
    for (let i = 0; i < 26; i++) {
      const px = Math.floor(rnd() * (G.W - 16)), py = Math.floor(rnd() * (G.H - 16));
      if (nearPath(px + 8, py + 8, 30) || nearSpot(px + 8, py + 8, 24)) continue;
      const f = T.flowers[Math.floor(rnd() * T.flowers.length)];
      tile(x, f, px, py);
      if (rnd() < 0.5 && !nearPath(px + 24, py + 8, 30)) tile(x, f, px + 16, py);
    }
    // Rocks and bushes, then trees (sorted by y).
    const things = [];
    for (let i = 0; i < 200; i++) {
      const px = rnd() * G.W, py = rnd() * G.H;
      if (nearPath(px, py, 30) || nearSpot(px, py, 30)) continue;
      const edge = Math.min(px, G.W - px, py * 1.6, (G.H - py) * 1.6);
      const kind = edge < 50 ? 'tree' : rnd() < 0.12 ? 'tree' : rnd() < 0.5 ? 'bush' : 'rock';
      if (kind !== 'tree' && rnd() < 0.6) continue;
      if (things.some(t => Math.hypot(t.x - px, t.y - py) < (kind === 'tree' ? 16 : 10))) continue;
      things.push({ kind, x: px, y: py, r: 8 + rnd() * 5, v: rnd() });
    }
    things.sort((a, b) => a.y - b.y);
    for (const t of things) {
      if (t.kind === 'rock') {
        x.fillStyle = 'rgba(0,0,0,.2)'; x.beginPath(); x.ellipse(t.x, t.y + 2, 5, 2, 0, 0, 6.2832); x.fill();
        x.fillStyle = '#8c8c9a'; x.beginPath(); x.ellipse(t.x, t.y, 5, 3.5, 0, 0, 6.2832); x.fill();
        x.fillStyle = '#b0b0be'; x.fillRect(Math.round(t.x - 2), Math.round(t.y - 2), 2, 1);
      } else if (t.kind === 'bush') {
        tile(x, t.v < 0.35 ? T.bushes[0] : T.bushes[1], t.x - 8, t.y - 10);
      } else {
        const r = t.r;
        x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.ellipse(t.x + 2, t.y + 3, r, r * 0.4, 0, 0, 6.2832); x.fill();
        x.fillStyle = '#7a4e38'; x.fillRect(Math.round(t.x - 2), Math.round(t.y - 4), 4, 7);
        x.fillStyle = t.v < 0.5 ? '#14704a' : '#187a50';
        x.beginPath(); x.arc(t.x, t.y - r * 0.7, r, 0, 6.2832); x.fill();
        x.fillStyle = t.v < 0.5 ? '#1f9060' : '#24986a';
        x.beginPath(); x.arc(t.x - r * 0.25, t.y - r * 0.95, r * 0.65, 0, 6.2832); x.fill();
        x.fillStyle = 'rgba(255,255,255,.1)';
        x.beginPath(); x.arc(t.x - r * 0.4, t.y - r * 1.2, r * 0.3, 0, 6.2832); x.fill();
      }
    }
    }
    // Build spots: stone plates (raised and lighter on high ground).
    for (const s of S.spots) {
      const hi = s.kind === 'high';
      x.fillStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.ellipse(s.x, s.y + 3, 15, 7, 0, 0, 6.2832); x.fill();
      if (hi) { x.fillStyle = '#7d7a8c'; x.beginPath(); x.ellipse(s.x, s.y + 2, 15, 7, 0, 0, 6.2832); x.fill(); }
      x.fillStyle = hi ? '#c9c4d6' : '#a8a3b4'; x.beginPath(); x.ellipse(s.x, s.y - (hi ? 1 : 0), 14, 6.5, 0, 0, 6.2832); x.fill();
      x.fillStyle = hi ? '#ddd8e8' : '#bdb8c8'; x.beginPath(); x.ellipse(s.x, s.y - (hi ? 2 : 1), 11, 4.5, 0, 0, 6.2832); x.fill();
      x.fillStyle = '#8f8a9c';
      for (const [ox, oy] of [[-9, 0], [9, 0], [0, -4], [0, 4]]) x.fillRect(Math.round(s.x + ox), Math.round(s.y + oy - (hi ? 1 : 0)), 1, 1);
    }
    // A scene's base (the house) and trees, back to front.
    if (L.scene) {
      const tall = (L.scene.trees || []).map(([tx, ty, k]) => ({ y: ty, f: () => sprite(x, SPR[k], tx, ty) }));
      if (L.scene.house) tall.push({ y: L.scene.house.y + 48, f: () => x.drawImage(HOUSE, 192, 0, 64, 48, L.scene.house.x, L.scene.house.y, 64, 48) });
      tall.sort((a, b) => a.y - b.y).forEach(t => t.f());
      return c;
    }
    // The base at the exit: a little red-roofed hut.
    const end = L.path[L.path.length - 2];
    const bx = Math.min(G.W - 26, end[0] + 6), by = end[1] - 26;
    x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(bx - 13, by + 14, 28, 4);
    x.fillStyle = '#f2ece0'; x.fillRect(bx - 12, by, 24, 16);
    x.fillStyle = '#d8463a'; x.beginPath(); x.moveTo(bx - 15, by + 1); x.lineTo(bx, by - 10); x.lineTo(bx + 15, by + 1); x.fill();
    x.fillStyle = '#5a7fd0'; x.fillRect(bx - 4, by + 6, 8, 10);
    x.fillStyle = '#ffffff'; x.fillRect(bx - 9, by + 4, 3, 3); x.fillRect(bx + 6, by + 4, 3, 3);
    // A wooden fence beside it (tiles).
    for (let i = 0; i < 3; i++) tile(x, T.fence, bx - 64 + i * 16, by + 2);
    return c;
  }

  // ---------------- effects from the simulation's events ----------------
  function burst(x, y, col, n, sp = 40, life = 0.5) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.2832, v = sp * (0.4 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 10, life, t: 0, col, g: 60 }); }
  }
  function text(x, y, s, col, big = false) { texts.push({ x, y, s, col, t: 0, life: big ? 1.6 : 0.9, big }); }

  function onEvents(S, local) {
    for (const e of S.events) {
      switch (e.k) {
        case 'hit': burst(e.x, e.y, typeCol(e.type), e.crit ? 7 : 3, e.crit ? 60 : 35, 0.3); if (e.crit) text(e.x, e.y - 6, 'Crit!', '#ffd23f'); break;
        case 'blast': rings.push({ x: e.x, y: e.y, r0: 4, r1: e.r, t: 0, life: 0.35, col: typeCol(e.type) }); burst(e.x, e.y, typeCol(e.type), 10, 60, 0.4); break;
        case 'chain': lines.push({ ...e, t: 0, life: 0.18 }); break;
        case 'die': burst(e.e.x, e.e.y - 8, '#ffffff', 8, 50, 0.5); burst(e.e.x, e.e.y - 8, '#b07cff', 6, 30, 0.6);
          ghosts.push({ dex: e.e.E.dex, x: e.e.x, y: e.e.y, t: 0, dir: e.e.dx >= 0 ? 6 : 2 });
          if (e.gold) text(e.e.x, e.e.y - 18, '+' + e.gold, '#ffd23f'); break;
        case 'leak': text(e.e.x - 30, e.e.y - 10, '-' + e.lives + ' ♥', '#ff5f5f', true); break;
        case 'build': rings.push({ x: e.x, y: e.y, r0: 4, r1: 22, t: 0, life: 0.4, col: '#ffffff' }); burst(e.x, e.y, '#d8c8a0', 12, 40, 0.5); break;
        case 'evolve': case 'branch':
          rings.push({ x: e.x, y: e.y - 12, r0: 2, r1: 30, t: 0, life: 0.6, col: '#ffffff' }); burst(e.x, e.y - 12, '#ffffff', 18, 70, 0.7);
          text(e.x, e.y - 34, e.k === 'branch' ? G.Towers.LINES[e.t.line].branches[e.t.branch].name + '!' : 'Evolved!', '#ffffff', true); break;
        case 'sell': burst(e.x, e.y, '#ffd23f', 10, 50, 0.5); break;
        case 'pay': text(e.x, e.y - 30, '+' + e.gold, '#ffd23f'); break;
        case 'stun': text(e.e.x, e.e.y - 24, 'Stunned', '#fff27a'); break;
        case 'sleep': text(e.e.x, e.e.y - 24, 'Asleep', '#9fb4ff'); break;
        case 'pollen': {   // a pollen bed puffs: a pink cloud over its area
          const z = e.z;
          rings.push({ x: z.x, y: z.y, r0: 6, r1: z.r, t: 0, life: 0.7, col: '#ffb8e0' });
          for (let i = 0; i < 40; i++) { const a = Math.random() * 6.2832, rr = Math.random() * z.r; parts.push({ x: z.x + Math.cos(a) * rr * 0.4, y: z.y + Math.sin(a) * rr * 0.25, vx: Math.cos(a) * rr * 1.1, vy: Math.sin(a) * rr * 0.6 - 6, life: 1.1, t: 0, col: Math.random() < 0.7 ? '#ffc8e8' : '#fff6a0', g: -4 }); }
          break;
        }
        case 'teleport': burst(e.e.x, e.e.y - 8, '#f95587', 8, 40, 0.4); break;
        case 'enemyEvolve': rings.push({ x: e.e.x, y: e.e.y - 10, r0: 2, r1: 36, t: 0, life: 0.6, col: '#b07cff' }); text(e.e.x, e.e.y - 40, e.e.E.name + '!', '#ff8fb0', true); break;
        case 'skill': rings.push({ x: e.x, y: e.y - 6, r0: 6, r1: e.r, t: 0, life: 0.5, col: { potion: '#7cf0a0', repel: '#ff9d4d', xattack: '#ffd23f', lure: '#ff8fb0' }[e.id] }); break;
        case 'weak': text(e.e.x, e.e.y - 30, 'Weakened! Throw a ball', '#ffd23f', true); break;
        case 'wild': toast = { s: 'A wild ' + e.e.E.name + ' appeared! Weaken it, then throw a ball.', t: 4 }; break;
        case 'gift': text(e.x, e.y - 30, '+' + e.n + ' ' + G.TrainerData.BALLS[e.kind].name, '#ffe27a', true); burst(e.x, e.y - 18, '#ffd23f', 18, 60, 0.8); break;
        case 'caught': rings.push({ x: e.x, y: e.y - 6, r0: 2, r1: 40, t: 0, life: 0.8, col: '#ffd23f' }); burst(e.x, e.y - 6, '#ffd23f', 24, 80, 0.9);
          text(e.x, e.y - 30, G.Towers.LINES[e.line].name + ' was caught!', '#ffd23f', true); break;
        case 'breakout': text(e.e.x, e.e.y - 30, 'It broke free!', '#ffffff', true); break;
        case 'fled': text(Math.min(e.e.x, G.W - 60), e.e.y - 20, e.e.E.name + ' got away', '#cfd8e8'); break;
        case 'down': if (e.p === local) toast = { s: 'Knocked down! Stay off the path when Mankey come by.', t: 3 }; break;
        case 'nogold': if (e.p === local) toast = { s: 'Not enough gold.', t: 1.5 }; break;
        case 'noballs': if (e.p === local) toast = { s: 'No balls left in your bag.', t: 2 }; break;
        case 'early': toast = { s: 'Wave called early: +' + e.gold + ' gold', t: 2 }; break;
        case 'wave': banner = { s: 'Wave ' + (e.n + 1), t: 1.6 }; break;
        case 'faint': burst(e.s.x, e.s.y - 6, '#ffffff', 6, 30, 0.4); break;
      }
    }
  }
  let ghosts = [], toast = null, banner = null;

  // ---------------- one frame ----------------
  function anim(ent, dex) {
    let a = anims.get(ent);
    if (!a) { a = new G.Sprites.Animator(dex); anims.set(ent, a); }
    a.setDex(dex);
    return a;
  }

  function draw(ctx, S, dt, local) {
    if (!tilesReady) return;
    if (groundFor !== S) { ground = buildGround(S); groundFor = S; parts = []; rings = []; texts = []; lines = []; ghosts = []; toast = null; banner = null; }
    ctx.drawImage(ground, 0, 0);
    const now = performance.now() / 1000;
    // The Shade's mist at the entrance.
    for (const P of S.paths) {
      const st = P.pts[0], nx = P.pts[1];
      if (P !== S.paths[0] && S.paths.some(Q => Q !== P && Q.pts[0][0] === st[0] && Q.pts[0][1] === st[1])) continue;
      // Mist sits just inside the map where the path comes in (from the left, top or bottom edge).
      const mx = Math.max(4, Math.min(G.W - 4, st[0] < 0 ? st[0] + 44 : st[0] > G.W ? st[0] - 44 : nx[0]));
      const my = Math.max(4, Math.min(G.H - 4, st[1] < 0 ? st[1] + 40 : st[1] > G.H ? st[1] - 40 : nx[1]));
      for (let i = 0; i < 6; i++) {
        const k = (now * 0.3 + i / 6) % 1;
        ctx.fillStyle = `rgba(70, 30, 110, ${0.22 * (1 - k)})`;
        ctx.beginPath(); ctx.arc(mx + Math.sin(now + i) * 6, my + Math.cos(now * 0.7 + i * 2) * 10, 16 + k * 24, 0, 6.2832); ctx.fill();
      }
    }
    // Pollen beds: a soft glow that builds up before each puff.
    for (const z of S.zones || []) {
      const charge = 1 - Math.max(0, z.cd) / z.every;
      ctx.fillStyle = `rgba(255, 170, 220, ${0.06 + 0.18 * charge * charge})`;
      ctx.beginPath(); ctx.ellipse(z.x, z.y, z.r * (0.4 + 0.15 * charge), z.r * 0.3 * (0.4 + 0.15 * charge), 0, 0, 6.2832); ctx.fill();
      if (charge > 0.75 && Math.random() < 0.3) parts.push({ x: z.x + (Math.random() - 0.5) * 30, y: z.y + (Math.random() - 0.5) * 14, vx: 0, vy: -8, t: 0, life: 0.8, col: '#ffd0ec', g: 0 });
    }

    const me = S.players[local];
    const at = me && S.nearSpot(me);
    // Range of the tower at the spot you're standing on.
    if (at && at.tower) {
      const t = at.tower;
      ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(t.spot.x, t.spot.y, t.st.range, 0, 6.2832); ctx.fill(); ctx.stroke();
    }
    // Aura of your trainer.
    if (me && !me.downT) { ctx.strokeStyle = 'rgba(255,230,120,.16)'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.ellipse(me.x, me.y, G.Sim.AURA_R, G.Sim.AURA_R * 0.9, 0, 0, 6.2832); ctx.stroke(); ctx.setLineDash([]); }
    // Spot you're standing on glows.
    if (at) { ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(at.x, at.y, 15, 7, 0, 0, 6.2832); ctx.stroke(); }

    // Everything with a position, back to front.
    const items = [];
    for (const t of S.towers) items.push({ y: t.spot.y, f: () => drawTower(ctx, t, dt) });
    for (const s of S.soldiersAll()) if (s.deadT <= 0) items.push({ y: s.y, f: () => drawSoldier(ctx, s, dt) });
    for (const e of S.enemies) if (!e.dead && !e.inBall) items.push({ y: e.y, f: () => drawEnemy(ctx, e, dt, now) });
    // Wild Pokémon living on the map (scenery only).
    for (const m of (S.level.scene && S.level.scene.mons) || []) items.push({ y: m.y, f: () => {
      const an = anim(m, m.dex); an.loop(m.anim || 'Idle', m.anim === 'Sleep' ? 0.6 : 1); an.dir = m.dir || 0; an.update(dt);
      G.Sprites.drawShadow(ctx, m.dex, m.x, m.y); an.draw(ctx, m.x, m.y);
    } });
    for (const p of S.players) items.push({ y: p.y, f: () => drawTrainer(ctx, p, now, p.i === local, p.i === local && !!S.nearSpot(p)) });
    items.sort((a, b) => a.y - b.y).forEach(i => i.f());

    // Purified enemies running off, fading.
    for (const g of ghosts) {
      g.t += dt;
      const a = anim(g, g.dex); a.loop('Walk'); a.dir = g.dir; a.update(dt);
      a.draw(ctx, g.x + (g.dir === 6 ? -1 : 1) * g.t * 40, g.y - g.t * 6, { alpha: Math.max(0, 0.7 - g.t) });
    }
    ghosts = ghosts.filter(g => g.t < 0.7);

    // Shots.
    for (const sh of S.shots) {
      const col = typeCol(sh.t.st.type);
      if (sh.kind === 'lob') {
        const k = sh.life / sh.fly, x = sh.x + (sh.tx - sh.x) * k, y = sh.y + (sh.ty - sh.y) * k - Math.sin(k * Math.PI) * 30;
        ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(sh.x + (sh.tx - sh.x) * k, sh.ty + 6 - (1 - k) * 6, 3, 1.5, 0, 0, 6.2832); ctx.fill();
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 6.2832); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x - 1), Math.round(y - 2), 1, 1);
      } else if (sh.kind === 'orb') {
        ctx.fillStyle = col; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(sh.x, sh.y, 5, 0, 6.2832); ctx.fill();
        ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(sh.x, sh.y, 2.5, 0, 6.2832); ctx.fill();
      } else {
        const d = Math.hypot(sh.tx - sh.x, sh.ty - sh.y) || 1;
        ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.lineTo(sh.x - (sh.tx - sh.x) / d * 6, sh.y - (sh.ty - sh.y) / d * 6); ctx.stroke();
      }
    }
    // Balls: an arc to the Pokémon, then shakes.
    for (const b of S.balls) {
      const e = b.e, col = G.TrainerData.BALLS[b.kind].colour;
      let x, y;
      if (b.t < b.fly) { const k = b.t / b.fly; x = b.x0 + (e.x - b.x0) * k; y = b.y0 + (e.y - 8 - b.y0) * k - Math.sin(k * Math.PI) * 26; }
      else { x = e.x; y = e.y - 4; }
      const shake = b.t > b.fly && b.t < b.fly + b.shake ? Math.sin((b.t - b.fly) * 14) * (Math.floor((b.t - b.fly) * 2) % 2 ? 0 : 3) : 0;
      if (b.done && !b.ok) continue;
      ctx.save(); ctx.translate(x, y); ctx.rotate(shake * 0.12);
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 4, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#f4f4f4'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI); ctx.fill();
      ctx.fillStyle = '#222'; ctx.fillRect(-4, -0.5, 8, 1); ctx.fillStyle = '#fff'; ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
    // Rings, lines, particles, texts.
    for (const r of rings) { r.t += dt; const k = r.t / r.life; ctx.strokeStyle = r.col; ctx.globalAlpha = Math.max(0, 1 - k); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r0 + (r.r1 - r.r0) * k, (r.r0 + (r.r1 - r.r0) * k) * 0.7, 0, 0, 6.2832); ctx.stroke(); }
    rings = rings.filter(r => r.t < r.life);
    for (const l of lines) { l.t += dt; ctx.globalAlpha = Math.max(0, 1 - l.t / l.life); ctx.strokeStyle = '#fff27a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo((l.x1 + l.x2) / 2 + (Math.random() - 0.5) * 8, (l.y1 + l.y2) / 2 + (Math.random() - 0.5) * 8); ctx.lineTo(l.x2, l.y2); ctx.stroke(); }
    lines = lines.filter(l => l.t < l.life);
    ctx.globalAlpha = 1;
    for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; ctx.globalAlpha = Math.max(0, 1 - p.t / p.life); ctx.fillStyle = p.col; ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); }
    parts = parts.filter(p => p.t < p.life);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const t of texts) {
      t.t += dt;
      const a = Math.min(1, (t.life - t.t) / 0.3);
      ctx.globalAlpha = Math.max(0, a);
      ctx.font = G.Engine.font(t.big ? 10 : 8);
      const X = G.Engine.snap(t.x), Y = G.Engine.snap(t.y - t.t * 14);
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillText(t.s, X, Y + 1);
      ctx.fillStyle = t.col; ctx.fillText(t.s, X, Y);
    }
    texts = texts.filter(t => t.t < t.life);
    ctx.globalAlpha = 1;
  }

  function hpBar(ctx, x, y, w, k, col = '#5fe07a') {
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(Math.round(x - w / 2) - 1, Math.round(y) - 1, w + 2, 4);
    ctx.fillStyle = '#3a2030'; ctx.fillRect(Math.round(x - w / 2), Math.round(y), w, 2);
    ctx.fillStyle = k > 0.5 ? col : k > 0.25 ? '#ffd23f' : '#ff5f5f'; ctx.fillRect(Math.round(x - w / 2), Math.round(y), Math.max(0, Math.round(w * k)), 2);
  }

  function drawTower(ctx, t, dt) {
    const dex = G.Towers.dexAt(t.line, t.tier);
    const a = anim(t, dex);
    if (t.shotT > 0.2 && a.cur !== 'Shoot' && a.cur !== 'Attack') a.play(G.Towers.LINES[t.line].role === 'splash' ? 'Attack' : 'Shoot', 1.5);
    a.loop('Idle');
    if (t.face != null) a.dir = G.Sprites.dirFromAngle(t.face);
    a.update(dt);
    const x = t.spot.x, y = t.spot.y - (t.spot.kind === 'high' ? 2 : 0);
    if (t.tier === 4) {                                  // a glow in the type's colour for the final branch
      ctx.fillStyle = typeCol(t.st.type); ctx.globalAlpha = 0.25 + Math.sin(performance.now() / 300) * 0.08;
      ctx.beginPath(); ctx.ellipse(x, y, 16, 7, 0, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1;
    }
    if (t.aura) { ctx.fillStyle = 'rgba(255,226,122,.22)'; ctx.beginPath(); ctx.ellipse(x, y, 13, 5.5, 0, 0, 6.2832); ctx.fill(); }
    G.Sprites.drawShadow(ctx, dex, x, y);
    a.draw(ctx, x, y);
    // Tier pips.
    for (let i = 0; i < t.tier; i++) { ctx.fillStyle = i === 3 ? typeCol(t.st.type) : '#ffe27a'; ctx.fillRect(Math.round(x - 7 + i * 4), Math.round(y + 7), 3, 2); }
    if (t.boostT > 0) { ctx.fillStyle = '#ffd23f'; ctx.fillRect(Math.round(x + 8), Math.round(y - 22), 2, 5); ctx.fillRect(Math.round(x + 8), Math.round(y - 15), 2, 2); }
  }

  function drawSoldier(ctx, s, dt) {
    const dex = G.Towers.dexAt(s.tower.line, s.tower.tier);
    const a = anim(s, dex);
    if (s.foe && Math.random() < 0.02) a.play('Attack', 1.5);
    a.loop(s.moving ? 'Walk' : 'Idle');
    if (s.face != null) a.dir = G.Sprites.dirFromAngle(s.face);
    a.update(dt);
    G.Sprites.drawShadow(ctx, dex, s.x, s.y, 0.8);
    a.draw(ctx, s.x, s.y, { scale: 0.8 });
    if (s.hp < s.max) hpBar(ctx, s.x, s.y + 3, 12, s.hp / s.max, '#6fa8ff');
  }

  function drawEnemy(ctx, e, dt, now) {
    const a = anim(e, e.E.dex);
    a.loop(e.stunT > 0 || e.sleepT > 0 ? 'Idle' : 'Walk', e.slowT > 0 ? e.slowK : 1);
    a.dir = G.Sprites.dirFromAngle(Math.atan2(e.dy, e.dx));
    if (!(e.stunT > 0 || e.sleepT > 0)) a.update(dt);
    const fly = e.E.fly ? 10 + Math.sin(now * 4 + e.id) * 2 : 0;
    let alpha = e.E.hidden ? 0.45 : 1;
    if (e.wild) {                                       // wild: golden ring, "!" above
      ctx.strokeStyle = e.weak ? '#ffd23f' : 'rgba(255,226,122,.7)'; ctx.lineWidth = e.weak ? 2 : 1;
      ctx.beginPath(); ctx.ellipse(e.x, e.y, 11 + Math.sin(now * 6) * 1.5, 5, 0, 0, 6.2832); ctx.stroke();
    }
    G.Sprites.drawShadow(ctx, e.E.dex, e.x, e.y, e.E.boss ? 1.4 : 1);
    a.draw(ctx, e.x, e.y - fly, { shade: !e.wild, flash: e.flashT > 0, alpha, scale: e.E.boss ? 1.3 : 1 });
    const h = a.height() * (e.E.boss ? 1.3 : 1) + fly;
    if (e.wild) {
      ctx.font = G.Engine.font(10); ctx.textAlign = 'center'; ctx.fillStyle = '#000'; ctx.fillText('!', G.Engine.snap(e.x), G.Engine.snap(e.y - h - 7));
      ctx.fillStyle = '#ffd23f'; ctx.fillText('!', G.Engine.snap(e.x), G.Engine.snap(e.y - h - 8));
      if (e.weak && Math.random() < 0.3) parts.push({ x: e.x + (Math.random() - 0.5) * 16, y: e.y - Math.random() * h, vx: 0, vy: -20, life: 0.5, t: 0, col: '#fff6a0', g: 0 });
    }
    if (e.hp < e.max && !e.E.boss) hpBar(ctx, e.x, e.y - h - 3, 14, e.hp / e.max, e.wild ? '#ffd23f' : '#5fe07a');
    if (e.sleepT > 0) { ctx.font = G.Engine.font(8); ctx.fillStyle = '#dfe5ff'; ctx.fillText('z', G.Engine.snap(e.x + 6), G.Engine.snap(e.y - h - 2 - (now * 8 % 6))); }
    if (e.stunT > 0) { ctx.fillStyle = '#fff27a'; ctx.fillRect(Math.round(e.x - 5 + Math.sin(now * 10) * 4), Math.round(e.y - h - 2), 2, 2); }
    if (e.burn) { if (Math.random() < 0.2) parts.push({ x: e.x + (Math.random() - 0.5) * 10, y: e.y - Math.random() * h, vx: 0, vy: -18, life: 0.4, t: 0, col: '#ff9d4d', g: 0 }); }
  }

  function drawTrainer(ctx, p, now, mine, ringOpen) {
    const frame = p.moving ? Math.floor(now * 8) % 4 : 0;
    G.TrainerArt.draw(ctx, p.x, p.y, p.look, { face: p.face, frame, moving: p.moving, down: p.downT > 0 });
    ctx.font = G.Engine.font(8); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const label = p.downT > 0 ? 'Knocked down ' + Math.ceil(p.downT) : ringOpen ? '' : p.name;
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillText(label, G.Engine.snap(p.x), G.Engine.snap(p.y - 27));
    ctx.fillStyle = mine ? '#ffffff' : '#bfe0ff'; ctx.fillText(label, G.Engine.snap(p.x), G.Engine.snap(p.y - 28));
    if (p.downT > 0) for (let i = 0; i < 3; i++) { const a = now * 4 + i * 2.1; ctx.fillStyle = '#ffd23f'; ctx.fillRect(Math.round(p.x + Math.cos(a) * 7), Math.round(p.y - 12 + Math.sin(a) * 2), 2, 2); }
    if (p.tx != null && mine) { ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(p.tx, p.ty, 4, 2, 0, 0, 6.2832); ctx.stroke(); }
  }

  return { draw, onEvents, ready, hpBar, get toast() { return toast; }, set toast(v) { toast = v; }, get banner() { return banner; }, set banner(v) { banner = v; } };
})();

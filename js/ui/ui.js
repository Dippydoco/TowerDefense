/* ============ ui.js — the menus (HTML over the game canvas) ============
 * Screens: title → world map (the main menu) → level preview → loadout → the level (canvas) → results.
 * From the world map: Trainer, Towers, Research, Shop, Field Guide, Co-op, Settings.
 * Every screen is built fresh from the save each time it opens (G.Save.data), so it always shows what's current.
 */
G.UI = (() => {
  const root = () => document.getElementById('ui');
  const D = () => G.Save.data;

  /** h('div.class', { attrs / on* handlers }, ...children) — a small element builder. */
  function h(sel, attrs, ...kids) {
    const [tag, ...cls] = sel.split('.');
    const el = document.createElement(tag || 'div');
    if (cls.length) el.className = cls.join(' ');
    if (attrs && (attrs.nodeType || typeof attrs !== 'object' || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'style') el.style.cssText = v;
      else if (v === true) el.setAttribute(k, '');
      else if (v !== false && v != null) el.setAttribute(k, v);
    }
    for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
    return el;
  }
  const show = (...els) => { for (const e of els) if (e.classList && e.classList.contains('page')) grass(e); root().replaceChildren(...els); };
  const modal = (...kids) => { const m = h('div.modal-bg', h('div.modal.box', ...kids)); m.addEventListener('pointerdown', e => { if (e.target === m) m.remove(); }); root().append(m); return m; };
  const closeModals = () => root().querySelectorAll('.modal-bg').forEach(m => m.remove());
  const star = (on) => h('span.star' + (on ? '.on' : ''), '★');
  const typeChip = t => h('span.type', { style: `background:${G.Types.COLOUR[t]}` }, G.Types.name(t));
  const roleChip = r => h('span.role', { style: `border-color:${G.Towers.ROLES[r].colour};color:${G.Towers.ROLES[r].colour}` }, G.Icons.el(G.Towers.ROLES[r].icon, 1), G.Towers.ROLES[r].name);
  const berries = n => h('span.berries', G.Items.el('oran-berry', 1, 'sm'), String(n));
  /** A stat with its icon: value in bold, the name as a tooltip (and as a label when `label` is true). */
  const stat = (icon, value, name, label) => h('span.stat', { title: name }, G.Icons.el(icon, 2), h('b', String(value)), label ? h('small', name) : null);
  const pct = k => Math.round(k * 100) + '%';
  /** A tower's numbers as icon chips (the main ones, then its extra effects). */
  function towerChips(st, { flags = true } = {}) {
    const out = [];
    if (st.role === 'blocker') {
      out.push(stat('blockers', '×' + st.soldiers, 'Blockers on the path'), stat('hp', Math.round(st.shp), 'Blocker health'), stat('dmg', Math.round(st.sdmg), 'Blocker damage'));
    } else {
      out.push(stat('dmg', Math.round(st.dmg), 'Damage per hit'), stat('rate', (1 / st.rate).toFixed(1) + '/s', 'Attacks per second'), stat('range', Math.round(st.range), 'Range'));
      if (st.radius) out.push(stat('blast', Math.round(st.radius), 'Blast size'));
    }
    if (st.gold) out.push(stat('gold', '+' + st.gold, 'Gold every wave'));
    if (st.slow) out.push(stat('slow', '-' + pct(1 - st.slow.k), 'Slows enemies'));
    if (st.burn) out.push(stat('burn', st.burn.dps + '/s', 'Burns for ' + st.burn.t + 's'));
    if (st.stun) out.push(stat('stun', pct(st.stun.chance), 'Stun chance'));
    if (st.sleep) out.push(stat('sleep', pct(st.sleep.chance), 'Sleep chance'));
    if (st.chain) out.push(stat('chain', '+' + st.chain, 'Jumps to more enemies'));
    if (st.multi > 1) out.push(stat('multi', '×' + st.multi, 'Enemies hit at once'));
    if (st.back) out.push(stat('back', pct(st.back.chance), 'Chance to send an enemy back'));
    if (st.heal) out.push(stat('heal', st.heal + '/s', 'Heals nearby blockers'));
    if (st.airK > 1) out.push(stat('air', '×' + st.airK, 'Damage to flyers'));
    if (flags && st.role !== 'blocker') out.push(st.air ? stat('air', 'Air', 'Hits flying enemies') : stat('ground', 'Ground', 'Ground enemies only'));
    if (flags && st.detect) out.push(stat('detect', 'Detect', 'Hits hidden enemies'));
    return h('div.stats', out);
  }
  /** An enemy's numbers as icon chips. */
  function enemyChips(e) {
    const out = [stat('hp', e.hp, 'Health'), stat('speed', e.spd, 'Speed'), stat('def', pct(e.def), 'Defence (blocks physical damage)'), stat('spdef', pct(e.spdef), 'Sp. Def (blocks special damage)'), stat('gold', e.gold, 'Gold when beaten')];
    if (e.lives > 1) out.push(stat('lives', e.lives, 'Lives lost if it gets through'));
    if (e.fly) out.push(stat('air', 'Flying', 'Only towers that hit flyers can hit it; blockers can\'t stop it'));
    if (e.hidden) out.push(stat('hidden', 'Hidden', 'Only detecting towers (or a trainer nearby) can hit it'));
    if (e.chase) out.push(stat('chase', 'Chases', 'Knocks down trainers on the path'));
    if (e.evolve) out.push(stat('evolve', G.Enemies[e.evolve.into].name, 'Evolves ' + pct(e.evolve.at) + ' of the way along the path'));
    if (e.split) out.push(stat('multi', e.split.n + ' ' + G.Enemies[e.split.into].name, 'Splits when beaten'));
    if (e.boss) out.push(stat('boss', 'Boss', 'Mini-boss'));
    return h('div.stats', out);
  }

  /** While a level is played the menus hide, and the margins around the game show darkened grass. */
  function setPlaying(on) {
    document.body.classList.toggle('playing', on);
    if (on) grass(document.body);
    else { document.body.style.backgroundImage = ''; }
  }

  // ---------------- grass background (from the map tiles) ----------------
  let grassURL = null;
  /** Sets el's background to tiled grass from the map tileset (once it has loaded). */
  function grass(el) {
    const apply = () => { el.style.backgroundImage = `url(${grassURL})`; el.style.backgroundSize = '256px 256px'; };
    if (grassURL) { apply(); return el; }
    G.Assets.load('assets/tiles/redvoxel.png').then(img => {
      if (!img || grassURL) { if (grassURL) apply(); return; }
      // 8x8 tiles of mixed grass with a few scattered flowers, so the repeat isn't obvious.
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const x = c.getContext('2d');
      const tiles = [[5, 5], [6, 5], [4, 8], [6, 8]], flowers = [[7, 0], [7, 3], [7, 6], [7, 1]];
      let seed = 3; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let ty = 0; ty < 8; ty++) for (let tx = 0; tx < 8; tx++) { const t = tiles[Math.floor(r() * 4)]; x.drawImage(img, t[0] * 16, t[1] * 16, 16, 16, tx * 16, ty * 16, 16, 16); }
      for (const [fx, fy] of [[1, 1], [5, 2], [2, 5], [6, 6]]) { const f = flowers[Math.floor(r() * 4)]; x.drawImage(img, f[0] * 16, f[1] * 16, 16, 16, fx * 16, fy * 16, 16, 16); }
      grassURL = c.toDataURL();
      apply();
    });
    return el;
  }

  // ---------------- title ----------------
  function title() {
    setPlaying(false);
    const who = h('div.pill.who', 'Checking sign-in…');
    G.Account.onChange(u => { who.textContent = u ? 'Signed in as ' + u.name : 'Not signed in · progress saves on this device'; });
    const parade = h('div.parade', [4, 7, 1, 66, 63, 52].map(d => G.Sprites.portrait(d, 2)));
    const s = grass(h('div.screen.title', { onpointerdown: e => { if (!e.target.closest('a')) { worldMap(); G.Tutorial.intro(); } } },
      h('a.pill.hub-link', { href: '/' }, '< All games'),
      h('div.logo.box', h('div.logo-main', 'Tower Defense'), h('div.logo-sub', 'Pokémon co-op defence · working title')),
      parade,
      h('div.tap', 'Tap to start'),
      who));
    show(s);
  }

  // ---------------- world map (main menu) ----------------
  // ---------------- the world map's art (same tiles and style as the levels) ----------------
  let mapArt = null, mapArtWaiting = [];
  const loadImg = src => G.Assets.load(src);
  /** Calls done(url) with the world map picture (640 x 360, drawn once). */
  function drawMapArt(done) {
    if (mapArt) return done(mapArt);
    mapArtWaiting.push(done);
    if (mapArtWaiting.length > 1) return;
    Promise.all(['assets/tiles/redvoxel.png', 'assets/tiles/ninja-nature.png', 'assets/tiles/ninja-house.png'].map(loadImg)).then(([TS, NAT, HOUSE]) => {
      const W = 640, H = 360, c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d');
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const tile = (t, dx, dy) => TS && x.drawImage(TS, t[0] * 16, t[1] * 16, 16, 16, Math.round(dx), Math.round(dy), 16, 16);
      const spr = (img, sx, sy, w, h, fx, fy) => img && x.drawImage(img, sx, sy, w, h, Math.round(fx - w / 2), Math.round(fy - h), w, h);
      const pts = G.Levels.LEVELS.map(l => ({ x: l.map.x / 100 * W, y: l.map.y / 100 * H }));
      const river = [[-20, 92], [150, 118], [262, 70], [372, 150], [462, 250], [522, 330], [560, 380]];
      const distTo = (line, px, py) => { let best = 1e9; for (let i = 0; i < line.length - 1; i++) { const [ax, ay] = line[i], [bx, by] = line[i + 1];
        const l2 = (bx - ax) ** 2 + (by - ay) ** 2, k = Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / l2));
        best = Math.min(best, Math.hypot(ax + (bx - ax) * k - px, ay + (by - ay) * k - py)); } return best; };
      const road = pts.map(p => [p.x, p.y]);
      const stroke = (line, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.lineJoin = x.lineCap = 'round'; x.beginPath(); line.forEach(([px, py], i) => i ? x.lineTo(px, py) : x.moveTo(px, py)); x.stroke(); };
      // Grass.
      const grassT = [[5, 5], [6, 5], [4, 8], [6, 8]];
      for (let ty = 0; ty < H; ty += 16) for (let tx = 0; tx < W; tx += 16) tile(grassT[Math.floor(rnd() * 4)], tx, ty);
      // The river: a soft green bank, a light edge, deep and shallow water, sparkles.
      stroke(river, 34, '#70c0a0'); stroke(river, 28, '#e4f2ee'); stroke(river, 24, '#3a78c8'); stroke(river, 14, '#5a9ae0');
      for (let i = 0; i < 70; i++) { const t = rnd(), seg = Math.floor(t * (river.length - 1)), k = t * (river.length - 1) - seg, [ax, ay] = river[seg], [bx, by] = river[seg + 1];
        x.fillStyle = '#d6ecff'; x.fillRect(Math.round(ax + (bx - ax) * k + (rnd() - 0.5) * 12), Math.round(ay + (by - ay) * k + (rnd() - 0.5) * 12), 2, 1); }
      // The road between the levels (the same sand as the paths in levels).
      const sand = document.createElement('canvas'); sand.width = sand.height = 16; if (TS) sand.getContext('2d').drawImage(TS, 64, 80, 16, 16, 0, 0, 16, 16);
      stroke(road, 18, '#70c0a0'); stroke(road, 14, '#a0d0c0'); stroke(road, 12, '#c4a078'); stroke(road, 10, x.createPattern(sand, 'repeat'));
      // A wooden bridge where the road crosses the river.
      for (let i = 0; i < road.length - 1; i++) for (let k = 0; k <= 1; k += 0.01) {
        const px = road[i][0] + (road[i + 1][0] - road[i][0]) * k, py = road[i][1] + (road[i + 1][1] - road[i][1]) * k;
        if (distTo(river, px, py) < 2) {
          const a = Math.atan2(road[i + 1][1] - road[i][1], road[i + 1][0] - road[i][0]);
          x.save(); x.translate(px, py); x.rotate(a);
          x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(-18, -6, 36, 14);
          x.fillStyle = '#9a6438'; x.fillRect(-18, -8, 36, 16);
          x.fillStyle = '#c08048'; for (let j = -18; j < 18; j += 4) x.fillRect(j, -7, 3, 14);
          x.fillStyle = '#6a4024'; x.fillRect(-18, -9, 36, 2); x.fillRect(-18, 7, 36, 2);
          x.restore(); k = 2; i = road.length;
        }
      }
      const P = pts;
      // Landmarks: home (the house) by Training Grounds, rocks at Mossy Crossing, flowers along Pollen Path,
      // a fenced orchard at Berry Orchard, dead trees in the Shaded Grove.
      if (HOUSE) x.drawImage(HOUSE, 192, 0, 64, 48, Math.round(P[0].x - 92), Math.round(P[0].y - 56), 64, 48);
      // The rock ring: cut out of its grass (so it sits flush on the map's grass), placed clear of the road.
      let ring = null;
      if (TS) {
        const rc = document.createElement('canvas'); rc.width = rc.height = 32;
        const rx = rc.getContext('2d'); rx.drawImage(TS, 0, 0, 32, 32, 0, 0, 32, 32);
        const id = rx.getImageData(0, 0, 32, 32), px = id.data, at = (i, j) => (j * 32 + i) * 4;
        const isGrass = o => (px[o] === 64 && px[o + 1] === 176 && px[o + 2] === 128) || (px[o] === 24 && px[o + 1] === 160 && px[o + 2] === 104);
        const isMint = o => px[o] === 112 && px[o + 1] === 192 && px[o + 2] === 160;
        const rock = (i, j) => { if (i < 0 || j < 0 || i > 31 || j > 31) return false; const o = at(i, j); return px[o + 3] && !isGrass(o) && !isMint(o); };
        const clear = [];
        for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) {
          const o = at(i, j);
          if (isGrass(o) || (isMint(o) && !rock(i - 1, j) && !rock(i + 1, j) && !rock(i, j - 1) && !rock(i, j + 1))) clear.push(o);
        }
        for (const o of clear) px[o + 3] = 0;
        rx.putImageData(id, 0, 0);
        let best = null;
        for (let dy = -40; dy <= 50; dy += 2) for (let dx = -60; dx <= 70; dx += 2) {
          const cx = P[1].x + dx, cy = P[1].y + dy;
          if (distTo(road, cx, cy) < 30 || distTo(river, cx, cy) < 36 || Math.abs(dx) < 34 && dy < 6) continue;
          const sc = Math.hypot(dx - 34, dy - 30);
          if (!best || sc < best.sc) best = { x: cx, y: cy, sc };
        }
        ring = best;
        if (ring) x.drawImage(rc, Math.round(ring.x - 16), Math.round(ring.y - 16));
      }
      for (const [dx, dy] of [[-56, 16], [-40, 16], [24, 18], [40, 18], [56, 2], [-24, 34]]) tile([7, [0, 1, 3, 4][Math.floor(rnd() * 4)]], P[2].x + dx, P[2].y + dy);
      const ox = P[4].x + 26, oy = P[4].y - 8;
      const box = { tl: [0, 9], t: [1, 9], tr: [2, 9], l: [0, 10], r: [2, 10], bl: [0, 11], b: [1, 11], br: [2, 11] };
      for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
        const t = j === 0 ? (i === 0 ? box.tl : i === 3 ? box.tr : box.t) : j === 2 ? (i === 0 ? box.bl : i === 3 ? box.br : box.b) : i === 0 ? box.l : i === 3 ? box.r : null;
        if (t) tile(t, ox + i * 16, oy + j * 16);
      }
      tile([0, 5], ox + 16, oy + 16); tile([0, 5], ox + 32, oy + 16);
      // Forest: pines and clusters, away from the road, the river and the levels.
      const trees = [];
      for (let i = 0; i < 420 && trees.length < 95; i++) {
        const tx = rnd() * W, ty = 12 + rnd() * (H - 4), big = rnd() < 0.35;
        if (distTo(road, tx, ty) < (big ? 34 : 26) || distTo(river, tx, ty) < (big ? 34 : 26)) continue;
        if (P.some(p => Math.hypot(p.x - tx, p.y - ty) < 58)) continue;
        if (Math.hypot(P[0].x - 60 - tx, P[0].y - 30 - ty) < 46 || Math.hypot(ox + 32 - tx, oy + 24 - ty) < 46 || (ring && Math.hypot(ring.x - tx, ring.y + 8 - ty) < 30)) continue;
        if (trees.some(t => Math.hypot(t.x - tx, t.y - ty) < (big || t.big ? 34 : 20))) continue;
        trees.push({ x: tx, y: ty, big, dead: Math.hypot(P[5].x - tx, P[5].y - ty) < 120 });
      }
      trees.sort((a, b) => a.y - b.y);
      // Trees, the Shade and everything that moves are drawn live by G.MenuFX (so they can sway in the wind).
      for (const t of trees) {
        t.r = t.dead ? (t.big ? [0, 80, 64, 48] : [64, 0, 32, 32]) : t.big ? [0, 32, 64, 48] : [32, 0, 32, 32];
        t.ph = rnd() * 6.28;
      }
      mapArt = { url: c.toDataURL(), trees, river, road, P, NAT, home: { x: P[0].x - 60, y: P[0].y - 9 }, flowers: { x: P[2].x, y: P[2].y + 20 },
        free: (px, py) => distTo(river, px, py) > 22 };
      for (const f of mapArtWaiting) f(mapArt);
      mapArtWaiting = [];
    });
  }

  function topBar() {
    const d = D(), t = d.trainer, need = G.TrainerData.xpFor(t.level);
    const balls = d.bag.poke + d.bag.great + d.bag.ultra;
    return h('div.topbar',
      h('button.pill.trainer-badge', { onclick: trainerScreen, title: 'Trainer' }, G.TrainerArt.preview(t.look, 1.5),
        h('span.tb-text', h('span', t.name), h('small', 'Lv ' + t.level), h('span.xp-mini', h('i', { style: `width:${Math.min(100, t.xp / need * 100)}%` })))),
      h('div.wallet',
        h('span.pill', { title: 'Stars to spend / earned' }, h('span.ico-star', '★'), `${G.Save.starsFree()}/${G.Save.starsEarned()}`),
        h('span.pill', { title: 'Berries' }, G.Items.el('oran-berry'), String(d.berries)),
        h('span.pill', { title: 'Balls in your bag' }, G.Items.el('poke-ball'), String(balls))),
      h('div.grow'),
      h('button.round', { onclick: settingsScreen, title: 'Settings' }, h('span.gear', '⚙\uFE0E')),
      h('a.pill', { href: '/' }, '< All games'));
  }

  // ---------------- level markers: a waystone with a floating crystal ----------------
  // Blue while the level is open, purple once it's beaten (it spins over the first time you see it beaten),
  // grey while locked, Shade-pink for a region's boss.
  const GEM = ['....w....', '...wlc...', '..wllcc..', '.wlllccc.', 'wllllcccc', 'LLLLLDDDD', '.LLLLDDD.', '..LLLDD..', '...LDD...', '....D....'];
  const STONE = ['....sssssss....', '...swwwgwwws...', '...sssssssss...', '....sksssks....', '....sksssks....', '...sssssssss...', '..swwwwwwwwws..', '..kkkkkkkkkkk..'];
  const GEM_PAL = {
    open:   { w: '#ffffff', l: '#a8e8ff', c: '#4fb4ff', L: '#2a7fe0', D: '#1a4aa0' },
    done:   { w: '#ffffff', l: '#e6c4ff', c: '#b77cff', L: '#8a4ad8', D: '#5a2a9a' },
    locked: { w: '#e4e8f0', l: '#c8ccd8', c: '#9aa0b0', L: '#747a8a', D: '#4a5060' },
    boss:   { w: '#ffffff', l: '#ffa8dc', c: '#d04aa0', L: '#8a2a7a', D: '#4a1450' }
  };
  const gemURL = st => G.Icons.paint('gem-' + st, GEM, GEM_PAL[st]);
  const stoneURL = st => G.Icons.paint('stone-' + st, STONE, { s: '#a8b0c0', w: '#dfe4ee', k: '#6a7286', g: GEM_PAL[st].c });
  function marker(state, spinIn) {
    const gem = h('img.gem', { src: gemURL(spinIn ? 'open' : state), alt: '', draggable: false });
    const el = h('span.stop.' + state, { style: `--g:${GEM_PAL[state].c}` },
      h('span.glow'), h('img.stone', { src: stoneURL(spinIn ? 'open' : state), alt: '', draggable: false }), h('span.float', gem));
    if (spinIn) {   // just beaten: a hard spin, and it turns purple halfway through
      el.classList.add('spin-in');
      setTimeout(() => { gem.src = gemURL('done'); el.querySelector('.stone').src = stoneURL('done'); el.classList.add('burst'); }, 650);
      setTimeout(() => el.classList.remove('spin-in', 'burst'), 1700);
    }
    return el;
  }

  function worldMap() {
    setPlaying(false);
    G.Play.stop();
    const region = G.Levels.REGIONS[0];
    // The map keeps its 16:9 shape (so the flags stay on their spots), centred on grass.
    const map = h('div.map-art');
    const fx = h('canvas.map-fx');
    map.append(fx);
    drawMapArt(art => { map.style.backgroundImage = `url(${art.url})`; G.MenuFX.start(fx, art); });
    const holder = grass(h('div.worldmap', map));
    let next = null;
    for (const L of G.Levels.LEVELS) {
      const rec = D().levels[L.id], open = !L.soon && G.Save.unlocked(L.id);
      if (open && !rec && !next) next = L;
      const num = G.Levels.LEVELS.indexOf(L) + 1;
      const flag = h('button.flag' + (L.boss ? '.boss' : '') + (open ? '' : '.locked') + (next === L ? '.next' : ''),
        { style: `left:${L.map.x}%;top:${L.map.y}%`, onclick: () => L.soon ? soonModal(L) : open ? preview(L) : null },
        marker(!open ? 'locked' : rec ? 'done' : L.boss ? 'boss' : 'open', rec && !rec.spun && (rec.spun = true, G.Save.save(), true)),
        h('span.label', h('span.num', L.boss ? '★' : num), L.name),
        rec ? h('span.stars', [1, 2, 3].map(i => star(i <= rec.stars))) : null,
        rec ? h('span.modes', rec.solo && rec.coop ? h('i.mode.both', { title: 'Beaten solo and in co-op' }, '1+2') : rec.coop ? h('i.mode', { title: 'Beaten in co-op' }, '2P') : h('i.mode', { title: 'Beaten solo' }, '1P')) : null);
      map.append(flag);
    }
    // The dock: the next level to play, then every other screen, each with a live line.
    const d = D(), lines = Object.keys(G.Towers.LINES), owned = lines.filter(G.Save.owns).length;
    const enemiesSeen = Object.keys(G.Enemies).filter(k => d.enemies[k]).length;
    const balls = d.bag.poke + d.bag.great + d.bag.ultra, free = G.Save.starsFree();
    const target = next || G.Levels.LEVELS.filter(L => !L.soon && G.Save.unlocked(L.id)).pop();
    // Kingdom Rush / Bloons style: round medallions bottom-left, a big Play button bottom-right, all floating on the map.
    const medal = (onclick, icon, name, count, opts = {}) => h('button.medal' + (opts.cls || ''), { onclick, title: opts.title || name, style: `--i:${opts.i || 0}` },
      h('span.disc', icon), h('span.plate', name), count != null ? h('span.count' + (opts.gold ? '.gold' : ''), count) : null);
    const coopIcon = h('span.duo', G.TrainerArt.preview(d.trainer.look, 1), G.TrainerArt.preview({ ...G.TrainerArt.DEFAULT, g: 'f', hair: 'girl-1', hairC: 'blonde', top: 'hoodie', topC: 'blue', hat: null }, 1));
    const coop = () => modal(h('h2', 'Co-op'), h('p', 'Play the campaign with up to 3 friends: shared lives, your own gold, everyone keeps their rewards and catches.'), h('p.muted', 'Coming soon.'), h('div.actions', h('button.btn.gold', { onclick: closeModals }, 'OK')));
    const medals = h('nav.medals',
      medal(trainerScreen, G.TrainerArt.preview(d.trainer.look, 2), 'Trainer', 'Lv ' + d.trainer.level, { i: 0 }),
      medal(towersScreen, G.Items.el('poke-ball', 2), 'Towers', `${owned}/${lines.length}`, { i: 1, title: 'Towers: your caught Pokémon' }),
      medal(researchScreen, G.Items.el('tm-normal', 2), 'Research', free ? free + ' ★' : null, { i: 2, gold: true, cls: free ? '.alert' : '' }),
      medal(shopScreen, G.Items.el('great-ball', 2), 'Shop', String(balls), { i: 3, title: 'Shop: balls in your bag' }),
      medal(guideScreen, G.Items.el('town-map', 2), 'Field Guide', `${enemiesSeen}/${Object.keys(G.Enemies).length}`, { i: 4, title: 'Field Guide: enemies seen' }));
    const play = h('div.play-zone',
      medal(coop, coopIcon, 'Co-op', 'Soon', { i: 5, cls: '.small.soon' }),
      h('div.play-wrap', { style: '--i:6' }, h('button.play-btn', { onclick: () => target && preview(target) },
        h('span.pb-mon', G.Sprites.portrait(4, 2)),
        h('span.pb-text', h('b', next ? 'PLAY' : 'PLAY AGAIN'), h('small', target ? target.name : '')))));
    show(h('div.screen.main', holder, topBar(), h('div.region-banner', h('h2', region.name), h('small', region.desc)), h('div.bottom-bar', medals, play)));
    G.Tutorial.onMap();
  }

  function soonModal(L) { modal(h('h2', L.name), h('p', L.boss ? 'The Shade gathers here. This region\'s boss level is coming soon.' : 'This level is coming soon.'), h('div.actions', h('button.btn.gold', { onclick: closeModals }, 'OK'))); }

  // ---------------- level preview ----------------
  function threats(L) {
    const es = [...new Set(L.waves.flat().filter(g => g.e).map(g => g.e))].map(k => G.Enemies[k]);
    const out = [];
    if (es.some(e => e.fly)) out.push({ k: 'fly', s: 'Flyers: bring towers that hit flyers (Single target, Special, Support).' });
    if (es.some(e => e.hidden)) out.push({ k: 'hidden', s: 'Hidden enemies: bring a tower that detects (Abra, Gastly), or stand near them.' });
    if (es.some(e => e.def >= 0.5)) out.push({ k: 'def', s: 'High Defence: Special towers hurt them most.' });
    if (es.some(e => e.spdef >= 0.5)) out.push({ k: 'spdef', s: 'High Sp. Def: physical towers hurt them most.' });
    if (es.some(e => e.chase)) out.push({ k: 'chase', s: 'Mankey knock down trainers standing on the path.' });
    return { es, out };
  }

  function preview(L, diffSel) {
    closeModals();
    G.Sprites.preload(G.Play.dexesFor(L, D().loadout));
    const rec = D().levels[L.id];
    let diff = diffSel || (rec && rec.best) || 'normal';
    const { es } = threats(L);
    const diffs = h('div.diffs', Object.entries(G.Levels.DIFFICULTY).map(([k, d]) =>
      h('button.diff' + (k === diff ? '.on' : ''), { style: `--c:${d.colour}`, onclick: () => preview(L, k) }, d.name,
        h('div.stats', stat('hp', Math.round(d.hp * 100) + '%', 'Enemy health'), h('span.stat', { title: 'Rewards' }, G.Items.el('oran-berry', 1, 'sm'), h('b', Math.round(d.reward * 100) + '%'))))));
    modal(
      h('h2', L.name),
      h('p', L.desc),
      h('div.row', rec ? [h('span', [1, 2, 3].map(i => star(i <= rec.stars))), ' Best: ' + G.Levels.DIFFICULTY[rec.best].name] : h('span.muted', 'Not beaten yet')),
      h('h3', 'Difficulty'), diffs,
      h('h3', 'Enemies here'),
      h('div.mons', es.map(e => h('div.mon-card', { title: e.name }, G.Sprites.portrait(e.dex, 1), h('small', e.name)))),
      h('h3', 'Wild Pokémon seen here'),
      h('div.mons', L.wild.map(l => { const own = G.Save.owns(l), seen = own || D().seen[l]; const p = G.Sprites.portrait(G.Towers.LINES[l].dex[0], 1); if (!seen) p.classList.add('sil'); return h('div.mon-card', p, h('small', seen ? G.Towers.LINES[l].name : '???'), own ? h('small.owned', 'Caught') : null); })),
      h('div.actions', h('button.btn', { onclick: closeModals }, 'Back'), h('button.btn.gold', { onclick: () => loadout(L, diff) }, 'Choose loadout >')));
  }

  // ---------------- loadout ----------------
  function loadout(L, diff) {
    closeModals();
    const d = D();
    d.loadout = d.loadout.filter(l => G.Save.owns(l)).slice(0, 5);
    const { out } = threats(L);
    const bagSize = G.Save.bagSize();
    let carry = { poke: Math.min(d.bag.poke, bagSize), great: 0, ultra: 0 };
    const total = () => carry.poke + carry.great + carry.ultra;

    const slots = h('div.slots'), owned = h('div.grid'), cover = h('div.cover'), warn = h('div.warn'), bag = h('div.bag');
    function render() {
      slots.replaceChildren(...[0, 1, 2, 3, 4].map(i => {
        const l = d.loadout[i];
        if (!l) return h('div.slot.empty', 'Empty');
        const Ln = G.Towers.LINES[l];
        return h('button.slot', { onclick: () => { d.loadout.splice(i, 1); render(); }, title: 'Tap to remove' }, G.Sprites.portrait(Ln.dex[0], 1), h('div', h('b', Ln.name), roleChip(Ln.role)), h('span.x', '×'));
      }));
      owned.replaceChildren(...Object.keys(G.Towers.LINES).filter(G.Save.owns).map(l => {
        const Ln = G.Towers.LINES[l], inL = d.loadout.includes(l);
        return h('button.card' + (inL ? '.in' : ''), { onclick: () => { if (inL) d.loadout.splice(d.loadout.indexOf(l), 1); else if (d.loadout.length < 5) d.loadout.push(l); render(); } },
          G.Sprites.portrait(Ln.dex[0], 1), h('b', Ln.name), h('div.row.center', roleChip(Ln.role)), h('small', G.Types.name(Ln.type) + ' · Lv ' + d.collection[l].lvl));
      }));
      const roles = new Set(d.loadout.map(l => G.Towers.LINES[l].role));
      const bonus = Math.min(10, Math.max(0, roles.size - 3) * 5);
      cover.replaceChildren(h('b', 'Roles: '), ...G.Towers.ROLE_ORDER.map(r => h('span.rolepip' + (roles.has(r) ? '.on' : ''), { style: `--c:${G.Towers.ROLES[r].colour}`, title: G.Towers.ROLES[r].name }, G.Towers.ROLES[r].tag)),
        h('span.muted', bonus ? `  Coverage bonus: +${bonus}% damage` : '  Bring 4+ roles for a damage bonus'));
      const air = d.loadout.some(l => G.Towers.ROLES[G.Towers.LINES[l].role].air), detect = d.loadout.some(l => G.Towers.LINES[l].detect),
            spec = d.loadout.some(l => G.Towers.ROLES[G.Towers.LINES[l].role].cat === 'spec');
      warn.replaceChildren(...out.map(o => {
        const ok = o.k === 'fly' ? air : o.k === 'hidden' ? detect : o.k === 'def' ? spec : true;
        return h('div' + (ok ? '.ok' : '.bad'), h('b', ok ? '✓' : '!'), G.Icons.el({ fly: 'air', hidden: 'hidden', def: 'def', spdef: 'spdef', chase: 'chase' }[o.k], 2), h('span', o.s));
      }));
      bag.replaceChildren(h('b', `Bag ${total()}/${bagSize}`), ...Object.entries(G.TrainerData.BALLS).map(([k, b]) => h('span.ballctl',
        h('button.mini', { onclick: () => { if (carry[k] > 0) carry[k]--; render(); } }, '−'),
        G.Items.el(G.Items.BALL[k]), ` ${carry[k]} `, h('small.muted', `(${d.bag[k]})`),
        h('button.mini', { onclick: () => { if (carry[k] < d.bag[k] && total() < bagSize) carry[k]++; render(); } }, '+'))));
    }
    const t = d.trainer;
    const unlockedSkills = Object.entries(G.TrainerData.SKILLS).filter(([, s]) => s.unlock <= t.level).map(([k]) => k);
    const skillsRow = h('div.form-row', h('b', 'Skills'), ...[0, 1].map(i => {
      const ic = h('span.skico', G.Items.el(G.Items.SKILL[t.skills[i]]));
      return [ic, h('select', { onchange: e => { t.skills[i] = e.target.value; ic.replaceChildren(G.Items.el(G.Items.SKILL[e.target.value])); } },
        unlockedSkills.map(k => h('option', { value: k, selected: t.skills[i] === k }, G.TrainerData.SKILLS[k].name)))];
    }));
    const specs = Object.entries(G.TrainerData.SPECIALTIES).filter(([, s]) => s.unlock <= t.level).map(([k]) => k);
    const specRow = h('div.form-row', h('b', 'Specialty'), h('select', { onchange: e => { t.specialty = e.target.value; } },
      specs.map(k => h('option', { value: k, selected: t.specialty === k }, G.Types.name(k)))), h('small.muted', ' +10% damage for towers of this type near you'));

    render();
    show(h('div.screen.page',
      h('div.page-head', h('button.btn.small', { onclick: worldMap }, '< Map'), h('h1', 'Loadout'), h('span.pill', L.name), h('span.pill', { style: `color:${G.Levels.DIFFICULTY[diff].colour}` }, G.Levels.DIFFICULTY[diff].name)),
      h('div.page-body.loadout',
        h('div.panel', h('h3', 'Your 5 towers'), slots, cover, warn),
        h('div.panel', h('h3', 'Your collection · tap to add or remove'), owned),
        h('div.panel', h('h3', 'Trainer'), skillsRow, specRow, h('div.form-row', bag))),
      h('div.page-foot', h('button.btn.gold.big', { onclick: () => {
        if (!d.loadout.length) return;
        G.Save.save();
        startLevel(L, diff, { ...carry });
      } }, 'Start!'))));
    G.Tutorial.menu('loadout');
  }

  async function startLevel(L, diff, carry) {
    const d = D();
    // Wait for everything the level draws (your trainer, the map, every Pokémon in it) behind a loading screen,
    // so nothing pops in as a grey blob. Gives up waiting after a few seconds on a very slow connection.
    const loading = h('div.loading', G.Items.el('poke-ball', 2, 'spin'), h('b', 'Loading ' + L.name + '…'));
    root().append(loading);
    await Promise.all([G.TrainerArt.ready(d.trainer.look), G.Render.ready(), G.Sprites.preload(G.Play.dexesFor(L, d.loadout))]);
    loading.remove();
    // Balls you carry come out of your stock; what's left comes back at the end (G.Play.finish writes the bag).
    const stock = { ...d.bag };
    for (const k of Object.keys(carry)) d.bag[k] -= carry[k];
    G.Save.save();
    for (const e of L.waves.flat()) if (e.e) d.enemies[e.e] = true;
    root().replaceChildren();
    setPlaying(true);
    G.Play.start(L, { diff, player: {
      name: d.trainer.name, look: d.trainer.look, loadout: d.loadout.slice(), skills: d.trainer.skills.slice(), specialty: d.trainer.specialty,
      research: { ...d.research }, bag: carry, lineBonus: G.Save.lineBonus } });
    // When the level ends, add the leftover stock back (finish() set d.bag to what was left of `carry`).
    G.UI._stock = stock; G.UI._carry = carry;
  }

  // ---------------- pause and results ----------------
  let pauseEl = null;
  function pause(on) {
    if (!G.Play.active()) return;
    G.Play.setPaused(on);
    if (pauseEl) { pauseEl.remove(); pauseEl = null; }
    if (!on) return;
    pauseEl = h('div.modal-bg', h('div.modal.box',
      h('h2', 'Paused'),
      h('p.muted', 'Move: WASD / arrows or tap · Build: stand on a spot · Skills: 1, 2 · Throw: Space · Next wave: N · Speed: F'),
      h('div.actions.col',
        h('button.btn.gold', { onclick: () => pause(false) }, 'Resume'),
        h('button.btn', { onclick: () => { const S = G.Play.sim; pause(false); restoreBag(true); preview(S.level, S.diff); worldMapBehind(); } }, 'Restart'),
        h('button.btn', { onclick: () => { pause(false); restoreBag(true); worldMap(); } }, 'Quit to map'))));
    root().append(pauseEl);
  }
  function worldMapBehind() { const m = root().querySelector('.modal-bg'); worldMap(); if (m) root().append(m); }
  /** Puts the carried balls back. quit: the level was abandoned (all carried balls return). */
  function restoreBag(quit) {
    const d = D(), carry = G.UI._carry;
    if (!carry) return;
    if (quit) for (const k of Object.keys(carry)) d.bag[k] += carry[k];
    G.UI._carry = null;
    G.Play.stop();
    G.Save.save();
  }

  function results(r) {
    // finish() wrote the balls left over into d.bag: add them to what stayed at home.
    const d = D(), stock = G.UI._stock, carry = G.UI._carry;
    if (stock && carry) { const left = { ...d.bag }; for (const k of Object.keys(stock)) d.bag[k] = stock[k] - carry[k] + (left[k] || 0); G.UI._carry = null; G.Save.save(); }
    const caughtList = r.catches.length ? h('div.mons', r.catches.map(c => h('div.mon-card', G.Sprites.portrait(G.Towers.LINES[c.line].dex[0], 1), h('small', G.Towers.LINES[c.line].name), h('small.owned', c.result === 'new' ? 'New tower!' : '+3 Candy')))) : null;
    const m = modal(
      h('h2' + (r.won ? '.win' : '.lose'), r.won ? 'Victory!' : 'Defeated'),
      r.won ? h('div.bigstars', [1, 2, 3].map(i => star(i <= r.stars))) : h('p', `You held out until wave ${r.wave} of ${r.waves}.`),
      h('div.row.center', berries('+' + r.berries), h('span.chip', '+' + r.xp + ' XP'), r.first ? h('span.chip.gold', 'First clear!') : null),
      r.ups ? h('p.gold', 'Trainer level up! You are now level ' + D().trainer.level + '.') : null,
      caughtList ? [h('h3', 'Caught'), caughtList] : null,
      h('div.actions',
        h('button.btn', { onclick: () => { closeModals(); preview(r.level, r.diff); worldMapBehind(); } }, 'Play again'),
        h('button.btn.gold', { onclick: () => { closeModals(); worldMap(); } }, 'World map')));
    m.addEventListener('pointerdown', e => e.stopPropagation(), true);
    G.Play.stop();
    setPlaying(false);
    worldMapBehindKeep(m);
  }
  function worldMapBehindKeep(m) { m.remove(); worldMap(); root().append(m); }

  // ---------------- trainer ----------------
  function trainerScreen() {
    const t = D().trainer, KIT = G.TRAINER_KIT, CSS = G.TrainerArt.CSS;
    let face = 0;
    t.look = G.TrainerArt.valid(t.look);
    const prevBox = h('div.preview-box.box');
    const redraw = () => prevBox.replaceChildren(grass(h('div.preview-stage', G.TrainerArt.preview(t.look, 6, face))),
      h('div.row.center', ...['Front', 'Back', 'Left', 'Right'].map((n, i) => h('button.mini' + (face === i ? '.on' : ''), { onclick: () => { face = i; redraw(); } }, n))));
    const set = (changes) => { Object.assign(t.look, changes); t.look = G.TrainerArt.valid(t.look); G.Save.save(); redraw(); body.replaceChildren(...rows()); };
    const label = id => id.replace(/-/g, ' ').replace(/^./, c => c.toUpperCase());
    /** Colour buttons: a swatch when the name is a colour, words otherwise ("Schoolgirl skirt dark"). */
    const colours = (part, key) => {
      const style = t.look[part] && KIT.parts[part][t.look[part]];
      if (!style) return null;
      const ids = Object.keys(style.colours);
      if (ids.length < 2) return null;
      return h('div.choices', ids.map(id => CSS[id]
        ? h('button.swatch' + (t.look[key] === id ? '.on' : ''), { title: label(id), style: `background:${CSS[id]}`, onclick: () => set({ [key]: id }) })
        : h('button.mini' + (t.look[key] === id ? '.on' : ''), { onclick: () => set({ [key]: id }) }, label(id))));
    };
    /** Style buttons for a part: only the styles for this gender (and None for hats and bags). */
    const styles = (title, part, canNone) => {
      const list = Object.entries(KIT.parts[part]).filter(([, s]) => !s.g || s.g === t.look.g);
      return h('div.opt', h('b', title), h('div.choices',
        canNone ? h('button.mini' + (!t.look[part] ? '.on' : ''), { onclick: () => set({ [part]: null }) }, 'None') : null,
        list.map(([id, s]) => h('button.mini' + (t.look[part] === id ? '.on' : ''), { onclick: () => set({ [part]: id }) }, s.name))),
        colours(part, part + 'C'));
    };
    const rows = () => [
      h('div.opt', h('b', 'Name'), h('input', { value: t.name, maxlength: 12, oninput: e => { t.name = e.target.value.trim() || 'Trainer'; G.Save.save(); } })),
      h('div.opt', h('b', 'Body'), h('div.choices', [['m', 'Boy'], ['f', 'Girl']].map(([g, n]) => h('button.mini' + (t.look.g === g ? '.on' : ''), { onclick: () => set({ g }) }, n)))),
      h('div.opt', h('b', 'Skin'), h('div.choices', ['pale', 'light', 'medium', 'dark'].filter(id => KIT.bases[t.look.g][id]).map(id =>
        h('button.swatch' + (t.look.skin === id ? '.on' : ''), { title: label(id), style: `background:${CSS[id] || '#ccc'}`, onclick: () => set({ skin: id }) })))),
      styles('Hair', 'hair'), styles('Top', 'top'), styles('Bottom', 'bottom'), styles('Hat', 'hat', true), styles('Bag', 'bag', true)];
    const body = h('div.custom', ...rows());
    redraw();
    const need = G.TrainerData.xpFor(t.level);
    const skills = Object.entries(G.TrainerData.SKILLS).map(([k, s]) => h('div.line' + (s.unlock <= t.level ? '' : '.locked'), G.Items.el(G.Items.SKILL[k], 1, 'inl'), h('b', s.name), ' ', h('small.muted', s.unlock <= t.level ? s.desc : 'Unlocks at level ' + s.unlock)));
    const specs = Object.entries(G.TrainerData.SPECIALTIES).map(([k, s]) => s.unlock <= t.level ? typeChip(k) : h('span.type.locked', G.Types.name(k) + ' · Lv ' + s.unlock));
    show(h('div.screen.page',
      h('div.page-head', h('button.btn.small', { onclick: worldMap }, '< Map'), h('h1', 'Trainer')),
      h('div.page-body.two',
        h('div', prevBox,
          h('div.panel', { style: 'margin-top:14px' }, h('div.level-line', h('b', 'Level ' + t.level), h('div.xpbar', h('i', { style: `width:${Math.min(100, t.xp / need * 100)}%` })), h('small.muted', `${t.xp} / ${need} XP to level ${t.level + 1}`)),
            h('h3', 'Skills'), skills, h('h3', 'Specialties'), h('div.row.wrap', specs))),
        h('div.panel', h('h3', 'Customise'), body))));
    G.Tutorial.menu('trainer');
  }

  // ---------------- towers (collection) ----------------
  function towersScreen(sel) {
    const d = D(), ids = Object.keys(G.Towers.LINES);
    sel = typeof sel === 'string' ? sel : ids.find(G.Save.owns);
    const grid = h('div.grid.tgrid', ids.map(l => {
      const L = G.Towers.LINES[l], own = G.Save.owns(l), seen = own || d.seen[l];
      const p = G.Sprites.portrait(L.dex[0], 1); if (!seen) p.classList.add('sil');
      return h('button.card' + (l === sel ? '.in' : '') + (own ? '' : '.locked'), { onclick: () => towersScreen(l) }, p, h('b', seen ? L.name : '???'),
        own ? h('small', G.Icons.el(G.Towers.ROLES[L.role].icon, 1), ' Lv ' + d.collection[l].lvl) : h('small.muted', seen ? 'Seen' : 'Unknown'));
    }));
    const L = G.Towers.LINES[sel], R = G.Towers.ROLES[L.role], own = G.Save.owns(sel), c = d.collection[sel];
    let detail;
    if (!own && !d.seen[sel]) detail = h('div.detail.box', h('h2', '???'), h('p.muted', 'Catch this Pokémon in a level to unlock it as a tower.'));
    else {
      const cost = own ? G.Save.levelCost(c.lvl) : null;
      const tiers = [1, 2, 3].map(t => G.Towers.statsAt(sel, t));
      // A compact table: one column per evolution, one row per stat.
      const rows = L.role === 'blocker'
        ? [['blockers', 'Blockers', s => '×' + s.soldiers], ['hp', 'Health', s => Math.round(s.shp)], ['dmg', 'Damage', s => Math.round(s.sdmg)]]
        : [['dmg', 'Damage', s => Math.round(s.dmg)], ['rate', 'Attacks / s', s => (1 / s.rate).toFixed(1)], ['range', 'Range', s => Math.round(s.range)]];
      if (tiers[0].radius) rows.push(['blast', 'Blast', s => Math.round(s.radius)]);
      if (tiers[0].gold) rows.push(['gold', 'Gold / wave', s => '+' + s.gold]);
      if (tiers[0].slow) rows.push(['slow', 'Slow', s => '-' + pct(1 - s.slow.k)]);
      rows.unshift(['gold', 'Cost', s => s.cost]);
      const table = h('table.stat-table',
        h('tr', h('th'), L.dex.map((dex, i) => h('th', G.Sprites.portrait(dex, 1), h('small', G.SPECIES_NAME(dex))))),
        rows.map(([ic, name, f]) => h('tr', h('td.lbl', G.Icons.el(ic, 2), name), tiers.map(t => h('td', f(t))))));
      detail = h('div.detail.box',
        h('div.detail-head', G.Sprites.portrait(L.dex[0], 2),
          h('div', h('h2', L.name), h('div.row.wrap', roleChip(L.role), typeChip(L.type),
            tiers[0].role === 'blocker' ? null : tiers[0].air ? stat('air', 'Hits flyers', 'Hits flying enemies') : stat('ground', 'Ground only', 'Ground enemies only'),
            L.detect ? stat('detect', 'Detects', 'Hits hidden enemies') : null))),
        h('p.desc', R.desc),
        table,
        h('h3', 'Final tier · pick one in a level'),
        h('div.branches', L.branches.map((b, i) => h('div.branch', h('div.branch-head', h('span.key', i ? 'B' : 'A'), h('b', b.name)), h('p', b.desc), towerChips(G.Towers.statsAt(sel, 4, i), { flags: false })))),
        own ? h('div.lvl-row',
          h('div', h('b', 'Level ' + c.lvl + ' / 10'), h('div.xpbar', h('i', { style: `width:${c.lvl * 10}%` })), h('small.muted', `+${(c.lvl - 1) * 2}% damage and health · ${c.candy} Candy`)),
          c.lvl < 10 ? h('button.btn.gold', { disabled: d.berries < cost.berries || c.candy < cost.candy, onclick: () => { d.berries -= cost.berries; c.candy -= cost.candy; c.lvl++; G.Save.save(); towersScreen(sel); } },
            'Level up ', berries(cost.berries), G.Items.el('rare-candy', 1, 'sm'), cost.candy) : h('b.gold', 'Max level'))
          : h('p.muted', 'Seen, not caught yet. Catch it in a level where it appears.'));
    }
    show(h('div.screen.page', h('div.page-head', h('button.btn.small', { onclick: worldMap }, '< Map'), h('h1', 'Towers'), h('span.pill', `${ids.filter(G.Save.owns).length}/${ids.length} caught`), h('div.grow'), h('span.pill', berries(d.berries))),
      h('div.page-body.two.towers-page', h('div.panel', grid), detail)));
    G.Tutorial.menu('towers');
  }

  // ---------------- research ----------------
  function researchScreen() {
    const d = D(), RS = G.TrainerData.RESEARCH, COST = G.TrainerData.RESEARCH_COST;
    const icon = { blocker: 'blockers', splash: 'blast', single: 'dmg', special: 'spdef', support: 'slow', trainer: 'speed' };
    const cols = Object.entries(RS).map(([id, b]) => {
      const lv = G.Save.research(id), R = G.Towers.ROLES[id];
      return h('div.rtrack', { style: `--c:${R ? R.colour : '#ffd23f'}` },
        h('div.rtrack-head', G.Icons.el(icon[id] || 'star', 2), h('b', b.name), h('small', lv + '/' + b.nodes.length)),
        b.nodes.map((n, i) => {
          const owned = i < lv, nextUp = i === lv, can = nextUp && G.Save.starsFree() >= COST[i];
          return h('button.rnode' + (owned ? '.owned' : can ? '.can' : nextUp ? '.next' : ''), { disabled: !can, onclick: () => { if (can) { d.research[id]++; G.Save.save(); researchScreen(); } } },
            h('span.pip', owned ? '✓' : ''), h('span.rtext', n), h('span.rcost', owned ? '' : [COST[i], G.Icons.el('star', 1)]));
        }));
    });
    show(h('div.screen.page', h('div.page-head', h('button.btn.small', { onclick: worldMap }, '< Map'), h('h1', 'Research'), h('div.grow'),
        h('span.pill', G.Icons.el('star', 2), ` ${G.Save.starsFree()} to spend`),
        h('button.btn.small', { onclick: () => { for (const k of Object.keys(d.research)) d.research[k] = 0; G.Save.save(); researchScreen(); } }, 'Refund all')),
      h('div.page-body', h('p.muted.lede', 'Spend stars from levels on permanent upgrades, in order down each track. Refunds are free, so experiment.'),
        h('div.rgrid', cols))));
    G.Tutorial.menu('research');
  }

  // ---------------- shop ----------------
  function shopScreen() {
    const d = D();
    show(h('div.screen.page', h('div.page-head', h('button.btn.small', { onclick: worldMap }, '< Map'), h('h1', 'Shop'), h('div.grow'), h('span.pill', berries(d.berries))),
      h('div.page-body.narrow', h('p.muted.lede', `Balls for catching wild Pokémon. You carry up to ${G.Save.bagSize()} into a level.`),
        h('div.shop', Object.entries(G.TrainerData.BALLS).map(([k, b]) => h('div.shopitem.box',
          G.Items.el(G.Items.BALL[k], 2), h('b', b.name), h('div.stats', stat('crit', Math.round(b.k * 100) + '%', 'Catch power'), h('span.stat', { title: 'In your bag' }, G.Items.el(G.Items.BALL[k], 1, 'sm'), h('b', '×' + d.bag[k]))),
          h('div.row.center', [1, 5].map(n => h('button.btn' + (d.berries >= b.price * n ? '.gold' : ''), { disabled: d.berries < b.price * n, onclick: () => { d.berries -= b.price * n; d.bag[k] += n; G.Save.save(); shopScreen(); } },
            `Buy ${n} · `, berries(b.price * n))))))))));
    G.Tutorial.menu('shop');
  }

  // ---------------- field guide ----------------
  function guideScreen() {
    const d = D(), all = Object.entries(G.Enemies), seenN = all.filter(([k]) => d.enemies[k]).length;
    const cards = all.map(([k, e]) => {
      const seen = d.enemies[k];
      const p = G.Sprites.portrait(e.dex, 2); if (!seen) p.classList.add('sil');
      return h('div.gcard' + (seen ? '' : '.locked') + (e.boss ? '.boss' : ''), h('div.gpic', p),
        h('div.gbody', h('div.ghead', h('b', seen ? e.name : '???'), seen ? e.types.map(typeChip) : null),
          seen ? enemyChips(e) : h('small.muted', 'Not met yet')));
    });
    show(h('div.screen.page', h('div.page-head', h('button.btn.small', { onclick: worldMap }, '< Map'), h('h1', 'Field Guide'), h('span.pill', `${seenN}/${all.length} seen`)),
      h('div.page-body', h('div.ggrid', cards))));
    G.Tutorial.menu('guide');
  }

  // ---------------- settings ----------------
  function settingsScreen() {
    const keys = [['WASD / arrows', 'Move (or click / tap where to go)'], ['Z X C V B', 'Build on the spot you stand on'], ['U', 'Upgrade (evolve)'], ['J / K', 'Pick the final branch'],
      ['T', 'Change target'], ['Del', 'Sell'], ['1 / 2', 'Use your skills'], ['Space', 'Throw a ball'], ['Tab', 'Switch ball'], ['N', 'Next wave'], ['F', 'Speed'], ['P / Esc', 'Pause']];
    show(h('div.screen.page', h('div.page-head', h('button.btn.small', { onclick: worldMap }, '< Map'), h('h1', 'Settings')),
      h('div.page-body.narrow',
        h('div.panel', h('h3', 'Controls'), h('div.keys', keys.map(([k, a]) => [h('kbd', k), h('span', a)]))),
        h('div.panel', h('h3', 'Tutorial'), h('div.row', h('span.muted', 'Meet Professor Ryan again: the intro, the Training Grounds lessons and the menu tips.'), h('div.grow'),
          h('button.btn', { onclick: () => { G.Tutorial.reset(); worldMap(); G.Tutorial.intro(); } }, 'Replay tutorial'))),
        h('div.panel', h('h3', 'Progress'), h('div.row', h('span.muted', 'Delete everything saved on this device.'), h('div.grow'),
          h('button.btn.danger', { onclick: () => modal(h('h2', 'Reset progress?'), h('p', 'This deletes your towers, trainer, stars and Berries on this device. It can\'t be undone.'),
            h('div.actions', h('button.btn', { onclick: closeModals }, 'Cancel'), h('button.btn.danger', { onclick: () => { G.Save.reset(); closeModals(); worldMap(); } }, 'Reset'))) }, 'Reset progress'))),
        h('div.panel.credits', h('h3', 'Credits'),
          h('p', h('b', 'Pokémon sprites '), 'PMD SpriteCollab artists (CC BY-NC 4.0), listed in CREDITS-sprites.md.'),
          h('p', h('b', 'Trainer sprites '), 'Character Customization Resources (Gen 4) by Coffee Cup / Poltergeist.'),
          h('p', h('b', 'Map '), 'Pokémon-inspired 16x16 tiles by RedVoxel (CC BY-SA 3.0); trees and the house from the Ninja Adventure pack by Pixel-boy and AAA (CC0).'),
          h('p', h('b', 'Professor Ryan '), 'Mad Professor by Ian Skelskey.'),
          h('p', h('b', 'Item icons '), 'Pokémon item sprites via the PokéAPI sprites repository.'),
          h('p', h('b', 'Fonts '), 'm6x11 by Daniel Linssen, Pixeloid Sans by GGBotNet (OFL).'),
          h('p.muted', 'Pokémon is © Nintendo, Creatures Inc. and GAME FREAK. This is a free, non-profit fan project. ' + (G.CHANGELOG[0] ? 'Version v' + G.CHANGELOG[0].v + '.' : ''))))));
  }

  return { h, title, worldMap, preview, pause, results, setPlaying };
})();

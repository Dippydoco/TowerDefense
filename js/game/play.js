/* ============ play.js — playing a level: input, HUD, ring menu, speed, pause, the end ============
 * Turns the player's input into simulation commands (always through sim.cmd, never by changing the state, so co-op
 * can send the same commands over the network later), runs the simulation at 1x or 2x, and draws the HUD on top.
 *
 * Controls
 *   Move          WASD / arrow keys, or click / tap where to go (tap a build spot to walk onto it)
 *   Build         stand on a spot: the ring menu opens (click an option, or Z X C V B for loadout slots 1–5)
 *   Upgrade       U · branches J / K · sell Delete
 *   Skills        1 and 2 (used where you stand)
 *   Throw a ball  Space or E (at a Weakened wild Pokémon in reach) · switch ball: Tab
 *   Next wave     N · speed F · pause P or Escape
 */
G.Play = (() => {
  let S = null, local = 0, speed = 1, paused = false, endT = 0, info = null, lastAxis = [0, 0], opts = null;
  let lastDraw = 0;
  const FONT = 'm6x11, sans-serif';

  function start(level, o) {
    opts = o;
    S = G.Sim.create(level, { diff: o.diff, seed: (Date.now() & 0xffff) + 1, players: [o.player] });
    local = 0; speed = G.Save.data.settings.speed2 ? 2 : 1; paused = false; endT = 0; info = null; lastAxis = [0, 0];
    G.Tutorial.levelStart(S);
    G.Sprites.preload(dexesFor(level, o.player.loadout));
  }
  /** Every Pokémon a level can show: your towers (all evolutions), its enemies (and what they evolve or split into), wild ones, scenery. */
  function dexesFor(level, loadout) {
    const es = level.waves.flat().filter(g => g.e).map(g => G.Enemies[g.e]);
    for (const e of es.slice()) { if (e.evolve) es.push(G.Enemies[e.evolve.into]); if (e.split) es.push(G.Enemies[e.split.into]); }
    return [...new Set([...loadout.flatMap(l => G.Towers.LINES[l].dex), ...es.map(e => e.dex),
      ...level.wild.map(l => G.Towers.LINES[l].dex[0]), ...((level.scene && level.scene.mons) || []).map(m => m.dex)])];
  }
  const active = () => !!S;
  function stop() { if (S) G.Tutorial.levelEnd(false); S = null; }
  function setPaused(p) { paused = p; }

  // ---------------- HUD layout (game pixels) ----------------
  const BTN = {
    wave:  { x: 250, y: 4, w: 140, h: 20 },
    speed: { x: G.W - 50, y: 4, w: 22, h: 20 },
    pause: { x: G.W - 26, y: 4, w: 22, h: 20 },
    sk0:   { x: 6, y: G.H - 36, w: 30, h: 30 },
    sk1:   { x: 40, y: G.H - 36, w: 30, h: 30 },
    ball:  { x: 78, y: G.H - 36, w: 30, h: 30 },
    throw: { x: 112, y: G.H - 30, w: 62, h: 22 }
  };
  const inside = (b, p) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

  /** The ring menu's options for the spot you stand on. */
  function ringOptions() {
    const me = S.players[local], spot = S.nearSpot(me);
    if (!spot || me.downT > 0) return null;
    const opts = [];
    const t = spot.tower;
    if (!t) {
      me.loadout.forEach((line, i) => opts.push({ kind: 'build', line, price: S.price(local, line, 1), key: 'ZXCVB'[i] }));
    } else {
      const L = G.Towers.LINES[t.line];
      if (t.tier < 3) opts.push({ kind: 'upgrade', line: t.line, tier: t.tier + 1, price: S.price(local, t.line, t.tier + 1), key: 'U' });
      if (t.tier === 3) L.branches.forEach((b, i) => opts.push({ kind: 'branch', b: i, br: b, line: t.line, price: S.price(local, t.line, 4), key: 'JK'[i] }));
      opts.push({ kind: 'target', mode: t.mode, key: 'T' });
      opts.push({ kind: 'sell', price: S.refund(t), key: 'Del' });
    }
    // Spread around the spot (an arc above it), kept on screen.
    const n = opts.length, R = 40;
    opts.forEach((o, i) => {
      const a = n === 1 ? -Math.PI / 2 : Math.PI + (i / (n - 1)) * Math.PI;
      o.x = Math.max(16, Math.min(G.W - 16, spot.x + Math.cos(a) * R * 1.15));
      o.y = Math.max(40, Math.min(G.H - 60, spot.y - 6 + Math.sin(a) * R));
    });
    return { spot, opts };
  }

  function doOption(o, spot) {
    const c = { p: local, spot: spot.i };
    if (o.kind === 'build') S.cmd({ ...c, type: 'build', line: o.line });
    else if (o.kind === 'upgrade') S.cmd({ ...c, type: 'upgrade' });
    else if (o.kind === 'branch') S.cmd({ ...c, type: 'branch', b: o.b });
    else if (o.kind === 'sell') S.cmd({ ...c, type: 'sell' });
    else if (o.kind === 'target') { const m = ['first', 'last', 'strong']; S.cmd({ ...c, type: 'target', mode: m[(m.indexOf(o.mode) + 1) % 3] }); }
  }

  const pressed = code => G.Input.hit(code);

  function update() {
    if (!S) return;
    // Professor Ryan is talking: the level waits (and ignores clicks and keys meant for him).
    if (G.Dialogue.blocking()) { G.Input.clicks.length = 0; return; }
    if (!paused) G.Tutorial.update(speed / 60);
    const me = S.players[local];
    // Keyboard movement → an 'axis' command whenever it changes.
    const ax = (G.Input.down('KeyD') || G.Input.down('ArrowRight') ? 1 : 0) - (G.Input.down('KeyA') || G.Input.down('ArrowLeft') ? 1 : 0);
    const ay = (G.Input.down('KeyS') || G.Input.down('ArrowDown') ? 1 : 0) - (G.Input.down('KeyW') || G.Input.down('ArrowUp') ? 1 : 0);
    if (ax !== lastAxis[0] || ay !== lastAxis[1]) { S.cmd({ p: local, type: 'axis', x: ax, y: ay }); lastAxis = [ax, ay]; }
    if (pressed('KeyP') || pressed('Escape')) G.UI.pause(!paused);
    if (pressed('KeyF')) toggleSpeed();
    if (!paused) {
      if (pressed('Digit1')) S.cmd({ p: local, type: 'skill', slot: 0 });
      if (pressed('Digit2')) S.cmd({ p: local, type: 'skill', slot: 1 });
      if (pressed('Space') || pressed('KeyE')) S.cmd({ p: local, type: 'throw' });
      if (pressed('Tab')) cycleBall();
      if (pressed('KeyN') && G.Tutorial.allowWave()) S.cmd({ p: local, type: 'wave' });
      const ring = ringOptions();
      if (ring) for (const o of ring.opts) {
        const code = o.key === 'Del' ? 'Delete' : 'Key' + o.key;
        if (pressed(code)) doOption(o, ring.spot);
      }
      // Clicks / taps.
      for (const c of G.Input.clicks) click(c);
    }
    if (paused) return;
    for (let i = 0; i < speed; i++) S.step();
    if (S.over) {
      endT += 1 / 60;
      if (endT > 1.4 && !S.ended) { S.ended = true; finish(); }
    }
  }

  function cycleBall() {
    const me = S.players[local], ks = ['poke', 'great', 'ultra'].filter(k => me.bag[k] > 0);
    if (!ks.length) return;
    S.cmd({ p: local, type: 'ball', kind: ks[(ks.indexOf(me.ball) + 1) % ks.length] });
  }
  function toggleSpeed() { speed = speed === 1 ? 2 : 1; G.Save.data.settings.speed2 = speed === 2; G.Save.save(); }

  function click(c) {
    if (inside(BTN.pause, c)) return G.UI.pause(true);
    if (inside(BTN.speed, c)) return toggleSpeed();
    if (inside(BTN.wave, c)) return G.Tutorial.allowWave() ? S.cmd({ p: local, type: 'wave' }) : null;
    if (inside(BTN.sk0, c)) return S.cmd({ p: local, type: 'skill', slot: 0 });
    if (inside(BTN.sk1, c)) return S.cmd({ p: local, type: 'skill', slot: 1 });
    if (inside(BTN.ball, c)) return cycleBall();
    if (inside(BTN.throw, c)) return S.cmd({ p: local, type: 'throw' });
    const ring = ringOptions();
    if (ring) for (const o of ring.opts) if (Math.hypot(o.x - c.x, o.y - c.y) <= 12) return doOption(o, ring.spot);
    // A weakened wild Pokémon in reach: throw. Otherwise walk there (onto a spot if one was tapped).
    const me = S.players[local];
    const wild = S.enemies.find(e => e.wild && e.weak && !e.inBall && Math.hypot(e.x - c.x, e.y - 8 - c.y) < 14);
    if (wild && Math.hypot(wild.x - me.x, wild.y - me.y) <= G.Sim.THROW_R) return S.cmd({ p: local, type: 'throw' });
    const spot = S.spots.find(s => Math.hypot(s.x - c.x, (s.y - c.y) * 1.6) < 18);
    if (spot) S.cmd({ p: local, type: 'moveTo', x: spot.x, y: spot.y });
    else S.cmd({ p: local, type: 'moveTo', x: c.x, y: c.y });
  }

  function finish() {
    const me = S.players[local], won = S.over === 'won', diff = G.Levels.DIFFICULTY[S.diff];
    const save = G.Save.data;
    const first = won && !save.levels[S.level.id];
    const stars = won ? S.stars() : 0;
    const berries = Math.round((won ? 60 + stars * 15 + (first ? 40 : 0) : 10 + 5 * Math.max(0, S.wave)) * diff.reward);
    const xp = Math.round((won ? 90 : 30 + 4 * Math.max(0, S.wave)) * diff.reward);
    const catches = S.caught.map(line => ({ line, result: G.Save.caught(line) }));
    G.Tutorial.levelEnd(won);
    if (won) G.Save.recordWin(S.level.id, stars, S.diff, false);
    save.berries += berries;
    save.bag = { ...me.bag };
    const ups = G.Save.addXp(xp);
    G.Save.save();
    G.UI.results({ won, stars, berries, xp, ups, catches, level: S.level, diff: S.diff, first, lives: S.lives, wave: S.wave + 1, waves: S.level.waves.length });
  }

  // ---------------- drawing ----------------
  function text(ctx, s, x, y, col = '#fff', size = 10, align = 'left', weight = 700) {
    ctx.font = G.Engine.font(size, weight); ctx.textAlign = align; ctx.textBaseline = 'middle';
    const X = G.Engine.snap(x), Y = G.Engine.snap(y);
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillText(s, X, Y + 1);
    ctx.fillStyle = col; ctx.fillText(s, X, Y);
  }
  /** A rounded rectangle path. */
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }
  // Box colours (as Megamon's menus): blue, and green / gold for buttons that want attention.
  const TINT = { blue: ['#2c519f', '#1a3170'], green: ['#3fa86a', '#1d6a40'], gold: ['#e8a828', '#9a6410'], dim: ['#243458', '#151f3c'] };
  /** A HUD box: dark outer ring, gradient, white edge, light inner line (gold edge when hovered). */
  function panel(ctx, x, y, w, h, hover = false, tint = 'blue') {
    const t = TINT[tint] || TINT.blue;
    rr(ctx, x - 1, y - 1, w + 2, h + 2, 5); ctx.fillStyle = '#0b1838'; ctx.fill();
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, t[0]); g.addColorStop(1, t[1]);
    rr(ctx, x, y, w, h, 4); ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 1;
    rr(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 4); ctx.strokeStyle = hover ? '#ffd23f' : '#f4f8ff'; ctx.stroke();
    rr(ctx, x + 1.5, y + 1.5, w - 3, h - 3, 3); ctx.strokeStyle = 'rgba(91,131,214,.7)'; ctx.stroke();
  }
  function mini(ctx, dex, x, y, k = 0.75) {           // a small Pokémon picture centred at (x, y)
    const m = G.Sprites.animMeta(dex, 'Idle'), s = G.Sprites.sheet(dex, 'Idle');
    if (!m || !s || !s.ready) return;
    ctx.drawImage(s.img, 0, 0, m.w, m.h, Math.round(x - m.ax * k), Math.round(y - m.ay * k + 6 * k), m.w * k, m.h * k);
  }

  function draw(ctx) {
    if (!S) return;
    const now = performance.now(), dt = Math.min(0.05, (now - (lastDraw || now)) / 1000) * (paused ? 0 : speed);
    lastDraw = now;
    G.Render.onEvents(S, local);
    S.events.length = 0;
    G.Render.draw(ctx, S, dt, local);
    const me = S.players[local], mouse = G.Input.mouse;

    // Ring menu.
    const ring = ringOptions();
    info = null;
    if (ring) {
      // Range preview for the option under the mouse: the new range (filled), and the current one (dashed) when upgrading.
      const hovO = ring.opts.find(o => Math.hypot(o.x - mouse.x, o.y - mouse.y) <= 12);
      if (hovO && (hovO.kind === 'build' || hovO.kind === 'upgrade' || hovO.kind === 'branch')) {
        const sp = ring.spot, t = sp.tower;
        const st = hovO.kind === 'build' ? S.stats({ line: hovO.line, tier: 1, branch: null, owner: local, spot: sp })
          : S.stats({ ...t, tier: hovO.kind === 'branch' ? 4 : hovO.tier, branch: hovO.kind === 'branch' ? hovO.b : t.branch });
        const col = G.Towers.ROLES[G.Towers.LINES[hovO.line].role].colour, pulse = 0.5 + 0.5 * Math.sin(now / 180);
        const r = st.range;
        ctx.save();
        ctx.globalAlpha = 0.16 + 0.04 * pulse; ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(sp.x, sp.y, r, 0, 6.2832); ctx.fill();
        ctx.globalAlpha = 0.85; ctx.strokeStyle = col; ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]); ctx.lineDashOffset = -now / 60;
        ctx.beginPath(); ctx.arc(sp.x, sp.y, r, 0, 6.2832); ctx.stroke();
        if (t && t.st && Math.abs(t.st.range - r) > 0.5) {
          ctx.globalAlpha = 0.5; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.setLineDash([2, 3]); ctx.lineDashOffset = 0;
          ctx.beginPath(); ctx.arc(sp.x, sp.y, t.st.range, 0, 6.2832); ctx.stroke();
        }
        if (st.radius) {   // blast size, shown at the edge of the range
          ctx.globalAlpha = 0.35; ctx.setLineDash([]); ctx.strokeStyle = '#ffb060';
          ctx.beginPath(); ctx.arc(sp.x + r * 0.7, sp.y - r * 0.7, st.radius, 0, 6.2832); ctx.stroke();
        }
        ctx.restore();
      }
      for (const o of ring.opts) {
        const hov = o === hovO;
        const afford = o.kind === 'sell' || o.kind === 'target' || me.gold >= o.price;
        ctx.fillStyle = '#0b1838'; ctx.beginPath(); ctx.arc(o.x, o.y, 13.5, 0, 6.2832); ctx.fill();
        const g = ctx.createLinearGradient(0, o.y - 12, 0, o.y + 12);
        g.addColorStop(0, hov ? '#3d67c0' : '#2c519f'); g.addColorStop(1, hov ? '#26468f' : '#1a3170');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o.x, o.y, 12, 0, 6.2832); ctx.fill();
        ctx.strokeStyle = hov ? '#ffd23f' : afford ? '#f4f8ff' : '#7a7f90'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.strokeStyle = 'rgba(91,131,214,.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(o.x, o.y, 10, 0, 6.2832); ctx.stroke();
        ctx.globalAlpha = afford ? 1 : 0.45;
        if (o.kind === 'build') mini(ctx, G.Towers.LINES[o.line].dex[0], o.x, o.y);
        else if (o.kind === 'upgrade') mini(ctx, G.Towers.dexAt(o.line, o.tier), o.x, o.y);
        else if (o.kind === 'branch') { text(ctx, o.b ? 'B' : 'A', o.x, o.y, G.Types.COLOUR[G.Towers.LINES[o.line].type], 12, 'center'); }
        else if (o.kind === 'sell') text(ctx, '$', o.x, o.y, '#ffd23f', 12, 'center');
        else if (o.kind === 'target') text(ctx, { first: '1st', last: 'Lst', strong: 'Str' }[o.mode], o.x, o.y, '#cfe0ff', 8, 'center');
        ctx.globalAlpha = 1;
        if (o.price != null && o.kind !== 'target') text(ctx, (o.kind === 'sell' ? '+' : '') + o.price, o.x, o.y + 16, afford ? '#ffd23f' : '#ff8080', 8, 'center');
        text(ctx, o.key, o.x + 10, o.y - 10, '#9fb4e0', 7, 'center');
        if (hov) info = o;
      }
      if (!info) info = ring.spot.tower ? { kind: 'tower', t: ring.spot.tower } : { kind: 'hint' };
      drawInfo(ctx, info, ring.spot);
    }

    // Top left: lives, gold, wave.
    panel(ctx, 4, 4, 170, 20);
    text(ctx, '♥ ' + S.lives, 12, 14, '#ff7b8a');
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(60, 14, 4, 0, 6.2832); ctx.fill();
    text(ctx, String(me.gold), 68, 14, '#ffe27a');
    text(ctx, 'Wave ' + Math.max(0, S.wave + 1) + '/' + S.level.waves.length, 118, 14, '#cfe0ff');
    // Wave button.
    const can = S.canCallWave(), hovW = inside(BTN.wave, mouse);
    panel(ctx, BTN.wave.x, BTN.wave.y, BTN.wave.w, BTN.wave.h, hovW && can, can ? 'green' : 'dim');
    const wl = S.wave < 0 ? 'Start wave 1  [N]' : !can ? (S.wave >= S.level.waves.length - 1 ? 'Final wave!' : 'Wave ' + (S.wave + 1) + ' arriving…')
      : 'Next wave ' + Math.ceil(S.nextT) + 's  +' + Math.round(S.nextT * 2) + ' gold';
    text(ctx, wl, BTN.wave.x + BTN.wave.w / 2, BTN.wave.y + 10, '#ffffff', 9, 'center');
    if (S.wave < 0 && Math.floor(now / 500) % 2) { ctx.strokeStyle = '#ffe27a'; ctx.strokeRect(BTN.wave.x - 1.5, BTN.wave.y - 1.5, BTN.wave.w + 3, BTN.wave.h + 3); }
    // Speed and pause.
    panel(ctx, BTN.speed.x, BTN.speed.y, BTN.speed.w, BTN.speed.h, inside(BTN.speed, mouse), speed === 2 ? 'gold' : 'blue');
    text(ctx, speed === 2 ? '2x' : '1x', BTN.speed.x + 11, BTN.speed.y + 10, speed === 2 ? '#ffe27a' : '#fff', 9, 'center');
    panel(ctx, BTN.pause.x, BTN.pause.y, BTN.pause.w, BTN.pause.h, inside(BTN.pause, mouse));
    ctx.fillStyle = '#fff'; ctx.fillRect(BTN.pause.x + 8, BTN.pause.y + 6, 2, 8); ctx.fillRect(BTN.pause.x + 13, BTN.pause.y + 6, 2, 8);
    // Boss health.
    const boss = S.enemies.find(e => e.E.boss && !e.dead);
    if (boss) { text(ctx, boss.E.name, G.W / 2, 32, '#ff9d9d', 9, 'center'); G.Render.hpBar(ctx, G.W / 2, 38, 160, boss.hp / boss.max, '#ff5f5f'); }

    // Bottom left: skills, ball, throw.
    me.skills.forEach((id, i) => {
      const b = BTN['sk' + i], sk = G.TrainerData.SKILLS[id], cd = me.cds[i];
      panel(ctx, b.x, b.y, b.w, b.h, inside(b, mouse) && !cd);
      G.Items.draw(ctx, G.Items.SKILL[id], b.x + 15, b.y + 14, cd ? 0.45 : 1);
      text(ctx, String(i + 1), b.x + 4, b.y + 25, '#9fb4e0', 7);
      if (cd > 0) {
        const k = cd / (sk.cd * me.mods.skillCd);
        ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(b.x + 1, b.y + 1 + (b.h - 2) * (1 - k), b.w - 2, (b.h - 2) * k);
        text(ctx, String(Math.ceil(cd)), b.x + 15, b.y + 22, '#ffe27a', 8, 'center');
      }
      if (inside(b, mouse)) drawTip(ctx, sk.name, sk.desc, b.x, b.y - 4);
    });
    const bb = BTN.ball, bk = G.TrainerData.BALLS[me.ball];
    panel(ctx, bb.x, bb.y, bb.w, bb.h, inside(bb, mouse));
    G.Items.draw(ctx, G.Items.BALL[me.ball], bb.x + 15, bb.y + 12);
    text(ctx, '×' + (me.bag[me.ball] || 0), bb.x + 15, bb.y + 25, '#fff', 8, 'center');
    if (inside(bb, mouse)) drawTip(ctx, bk.name, 'Tab or click to switch ball. ' + Math.round(bk.k * 100) + '% catch power.', bb.x, bb.y - 4);
    const target = S.enemies.find(e => e.wild && e.weak && !e.inBall && Math.hypot(e.x - me.x, e.y - me.y) <= G.Sim.THROW_R);
    if (target || S.enemies.some(e => e.wild && e.weak && !e.inBall)) {
      const tb = BTN.throw;
      panel(ctx, tb.x, tb.y, tb.w, tb.h, !!target, target ? 'gold' : 'dim');
      text(ctx, target ? 'Throw! [Space]' : 'Get closer…', tb.x + tb.w / 2, tb.y + 11, target ? '#fff' : '#9fb4e0', 9, 'center');
    }

    // Banner (wave n) and toast (messages).
    const bn = G.Render.banner;
    if (bn && bn.t > 0) { bn.t -= dt || 1 / 60; ctx.globalAlpha = Math.min(1, bn.t * 2); text(ctx, bn.s, G.W / 2, 74, '#ffffff', 18, 'center'); ctx.globalAlpha = 1; }
    const tt = G.Render.toast;
    if (tt && tt.t > 0) {
      tt.t -= 1 / 60;
      ctx.font = G.Engine.font(9); const w = ctx.measureText(tt.s).width + 16;
      ctx.globalAlpha = Math.min(1, tt.t * 2);
      panel(ctx, Math.round(G.W / 2 - w / 2), G.H - 30, Math.round(w), 18);
      text(ctx, tt.s, G.W / 2, G.H - 21, '#fff', 9, 'center');
      ctx.globalAlpha = 1;
    }
    // First-time hint.
    if (S.wave < 0 && !S.towers.length && !ring && !G.Tutorial.active) text(ctx, 'Walk your trainer onto a stone spot to build (WASD / arrows, or tap)', G.W / 2, G.H - 52, '#ffffff', 9, 'center');
  }

  function drawTip(ctx, title, body, x, y) {
    ctx.font = G.Engine.font(8, 400);
    const words = body.split(' '), linesOut = []; let line = '';
    for (const w of words) { if (ctx.measureText(line + w).width > 150) { linesOut.push(line); line = ''; } line += w + ' '; }
    linesOut.push(line);
    const h = 14 + linesOut.length * 10;
    panel(ctx, x, y - h, 164, h);
    text(ctx, title, x + 6, y - h + 8, '#ffe27a', 9);
    linesOut.forEach((l, i) => text(ctx, l, x + 6, y - h + 18 + i * 10, '#e6ecff', 8, 'left', 400));
  }

  /** The panel under the ring menu: what the hovered option does, or the tower's stats. */
  function drawInfo(ctx, o, spot) {
    const x = Math.round(G.W / 2 - 150), y = G.H - 74, w = 300, h = 40;
    let title = '', lines2 = [];
    // A row of stat icons and values: { stats: [[icon, text], ...] }.
    const statLine = st => {
      const a = st.role === 'blocker'
        ? [['blockers', '×' + st.soldiers], ['hp', Math.round(st.shp)], ['dmg', st.sdmg.toFixed(0)]]
        : [['dmg', st.dmg.toFixed(0)], ['rate', (1 / st.rate).toFixed(1) + '/s'], ['range', Math.round(st.range)]];
      if (st.radius) a.push(['blast', Math.round(st.radius)]);
      if (st.gold) a.push(['gold', '+' + st.gold]);
      if (st.slow) a.push(['slow', '-' + Math.round((1 - st.slow.k) * 100) + '%']);
      if (st.burn) a.push(['burn', st.burn.dps + '/s']);
      if (st.stun) a.push(['stun', Math.round(st.stun.chance * 100) + '%']);
      if (st.sleep) a.push(['sleep', Math.round(st.sleep.chance * 100) + '%']);
      if (st.chain) a.push(['chain', '+' + st.chain]);
      if (st.multi > 1) a.push(['multi', '×' + st.multi]);
      if (st.heal) a.push(['heal', st.heal + '/s']);
      if (st.role !== 'blocker') a.push(st.air ? ['air', 'air'] : ['ground', 'ground']);
      if (st.detect) a.push(['detect', '']);
      return { stats: a };
    };
    if (o.kind === 'build') {
      const L = G.Towers.LINES[o.line], R = G.Towers.ROLES[L.role];
      title = `${L.name}  ·  ${R.name}  ·  ${G.Types.name(L.type)}`;
      lines2 = [R.desc, statLine(S.stats({ line: o.line, tier: 1, branch: null, owner: local, spot }))];
    } else if (o.kind === 'upgrade') {
      const t = spot.tower;
      title = `Evolve into ${G.SPECIES_NAME(G.Towers.dexAt(t.line, o.tier))} (tier ${o.tier})`;
      lines2 = ['Stronger in every way.', statLine(S.stats({ ...t, tier: o.tier }))];
    } else if (o.kind === 'branch') {
      title = `${o.br.name} (final tier)`;
      lines2 = [o.br.desc, statLine(S.stats({ ...spot.tower, tier: 4, branch: o.b }))];
    } else if (o.kind === 'sell') { title = 'Sell'; lines2 = ['Get back ' + o.price + ' gold (70% of what you spent).']; }
    else if (o.kind === 'target') { title = 'Target: ' + { first: 'first in line', last: 'last in line', strong: 'strongest' }[o.mode]; lines2 = ['Click to change who this tower attacks.']; }
    else if (o.kind === 'tower') {
      const t = o.t, L = G.Towers.LINES[t.line];
      title = `${G.SPECIES_NAME(G.Towers.dexAt(t.line, t.tier))}  ·  tier ${t.tier}${t.branch != null ? ' · ' + L.branches[t.branch].name : ''}`;
      lines2 = [statLine(t.st), t.owner === local ? 'Your tower.' : 'A teammate\'s tower.'];
    } else { title = 'Build spot'; lines2 = ['Pick a Pokémon from your loadout to build here.', spot.kind === 'high' ? 'High ground: +20% range.' : '']; }
    panel(ctx, x, y, w, h);
    text(ctx, title, x + 8, y + 9, '#ffe27a', 9);
    lines2.forEach((l, i) => {
      const ly = y + 21 + i * 10;
      if (typeof l === 'string') return text(ctx, l, x + 8, ly, '#e6ecff', 8, 'left', 400);
      let cx = x + 6;
      ctx.font = G.Engine.font(8, 700);
      for (const [ic, v] of l.stats) {
        G.Icons.draw(ctx, ic, cx, ly - 5);
        cx += 12;
        if (v !== '') { text(ctx, String(v), cx, ly + 1, '#ffffff', 8); cx += ctx.measureText(String(v)).width + 6; } else cx += 2;
      }
    });
  }

  return { dexesFor, start, stop, active, update, draw, setPaused, get sim() { return S; } };
})();

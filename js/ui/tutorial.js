/* ============ tutorial.js — when Professor Ryan speaks ============
 * The words are in js/data/tutorial.js; this decides when each part plays, and what "point" names mean.
 * Progress is saved in G.Save.data.tut: { intro, level (Training Grounds finished), steps: {id: true}, menus: {id: true}, after }.
 * The level simulation is never changed from here: scenes just hold the level (G.Play waits while one is open),
 * and the first wave can't be called before you've built (G.Tutorial.allowWave).
 */
G.Tutorial = (() => {
  const T = () => G.TUTORIAL;
  const D = () => { const d = G.Save.data; d.tut = d.tut || { intro: false, level: false, steps: {}, menus: {}, after: false }; d.tut.steps = d.tut.steps || {}; d.tut.menus = d.tut.menus || {}; return d.tut; };
  const zoom = () => parseFloat(document.getElementById('ui').style.zoom) || 1;

  // ---------------- where things are (screen px inside #ui) ----------------
  function fromGame(x, y, r) {
    const c = document.getElementById('game').getBoundingClientRect(), k = c.width / 640, z = zoom();
    return { x: (c.left + x * k) / z, y: (c.top + y * k) / z, r: r ? r * k / z : undefined };
  }
  function fromEl(sel, opts = {}) {
    const e = typeof sel === 'string' ? document.querySelector(sel) : sel;
    if (!e) return null;
    const b = e.getBoundingClientRect(), z = zoom();
    return { x: (b.left + b.width / 2) / z, y: (b.top + (opts.mid ? b.height / 2 : 0)) / z, r: Math.max(b.width, b.height) / 2 / z + 6, noRing: opts.noRing };
  }
  let S = null, me = null, focus = {};
  function where(name) {
    switch (name) {
      // menus
      case 'play': return fromEl('.play-btn', { noRing: true });
      case 'research': return fromEl('.medal:nth-child(3) .disc', { noRing: true });
      case 'shop': return fromEl('.medal:nth-child(4) .disc', { noRing: true });
      case 'towers': return fromEl('.medal:nth-child(2) .disc', { noRing: true });
      case 'grove': { const f = [...document.querySelectorAll('.flag')].pop(); return f ? fromEl(f.querySelector('.stop'), { noRing: true }) : null; }
    }
    if (!S) return null;
    const P = S.paths[0].pts;
    switch (name) {
      case 'base': return fromGame(P[P.length - 1][0] - 30, P[P.length - 1][1] - 10, 34);
      case 'entrance': return fromGame(24, P[0][1], 28);
      case 'entrance2': { const Q = S.paths[1] ? S.paths[1].pts : P; return fromGame(24, Q[0][1], 28); }
      case 'merge': {   // where the paths meet: the first point they share
        const A = S.paths[0].pts, B = (S.paths[1] || S.paths[0]).pts, m = A.find(p => B.some(q => q[0] === p[0] && q[1] === p[1]));
        return m ? fromGame(m[0], m[1], 30) : null;
      }
      case 'pollen': return S.zones[0] ? fromGame(S.zones[0].x, S.zones[0].y, 26) : null;
      case 'pollen2': return S.zones[1] ? fromGame(S.zones[1].x, S.zones[1].y, 26) : null;
      case 'lives': return fromGame(24, 14, 14);
      case 'gold': return fromGame(64, 14, 14);
      case 'wave': return fromGame(320, 24, 0);
      case 'speed': return fromGame(G.W - 39, 24, 0);
      case 'skill': return fromGame(21, G.H - 36, 18);
      case 'spot': return focus.spot ? fromGame(focus.spot.x, focus.spot.y, 18) : null;
      case 'ring': { const s = me && S.nearSpot(me); return s ? fromGame(s.x - 46, s.y - 20, 0) : null; }
      case 'tower': return focus.tower ? fromGame(focus.tower.spot.x, focus.tower.spot.y, 18) : null;
      default: {
        const e = focus[name];
        return e && !e.dead && e.x > -10 ? fromGame(e.x, e.y - 14, 16) : null;
      }
    }
  }

  // ---------------- first launch ----------------
  async function intro() {
    if (D().intro) return;
    await G.Dialogue.scene(T().intro.map(l => ({ ...l })), { where, dim: true });
    D().intro = true; G.Save.save();
    G.UI.refreshTop && G.UI.refreshTop();
  }

  // ---------------- the Training Grounds ----------------
  let on = false, stepT = 0, waiting = false, cur = null, cooldown = 0;
  const isTutLevel = L => L && L.id === 'v1';
  function levelStart(sim) {
    S = sim; me = S.players[0]; focus = {};
    on = isTutLevel(S.level) && !D().level;
    stepT = 0; waiting = false; cur = null; cooldown = 0;
    if (on) run('welcome');
    else if (T().levels && T().levels[S.level.id] && !done('level:' + S.level.id)) {   // a new level's introduction
      const id = 'level:' + S.level.id;
      waiting = true;
      G.Dialogue.scene(T().levels[S.level.id].map(l => ({ ...l })), { where, dim: false }).then(() => { waiting = false; mark(id); });
    }
    watch = !on;
  }
  // Outside the Training Grounds: just a few one-off moments (G.TUTORIAL.levelEvents), like a new boss arriving.
  let watch = false;
  function watchEvents() {
    if (!S || waiting || G.Dialogue.blocking()) return;
    const ev = T().levelEvents || {};
    for (const kind of Object.keys(ev)) {
      const id = 'event:' + kind;
      if (done(id)) continue;
      const e = S.enemies.find(e => e.kind === kind && !e.dead && e.x > 4 && e.x < G.W - 4);
      if (!e) continue;
      focus.boss = e; waiting = true;
      G.Dialogue.scene(ev[kind].map(l => ({ ...l })), { where, dim: false }).then(() => { waiting = false; mark(id); });
      return;
    }
  }
  function levelEnd(won) {
    G.Dialogue.clearHint(true);
    if (on) { if (won) { D().level = true; D().after = true; } G.Save.save(); }
    on = false; watch = false; S = null;
  }
  const done = id => D().steps[id];
  function mark(id) { D().steps[id] = true; G.Save.save(); }
  /** Starts a step: a scene (waits) or a hint (stays until finished). */
  function run(id) {
    const step = T().level[id];
    if (!step || done(id)) return;
    if (step.scene) {
      waiting = true;
      G.Dialogue.clearHint(true); cur = null;
      G.Dialogue.scene(step.scene.map(l => ({ ...l })), { where, dim: false }).then(() => {
        waiting = false; mark(id); cooldown = 0.6;
        // The catching lesson ends with a present: an Ultra Ball, straight into your hand (once).
        if (step.gift && !done('gift:' + id)) { S.cmd({ p: 0, type: 'gift', kind: step.gift, n: 1 }); mark('gift:' + id); }
      });
    } else {
      cur = { id, t: 0, time: step.time };
      G.Dialogue.hint(id, step.hint, step.point, where);
    }
  }
  function finish(id, ok = true) { if (cur && cur.id === id) { G.Dialogue.clearHint(false, ok); cur = null; mark(id); cooldown = 1.2; } }

  /** Called every frame while a level runs (by G.Play). */
  function update(dt) {
    if (watch) return watchEvents();
    if (!on || !S || waiting) return;
    if (cooldown > 0) { cooldown -= dt; return; }
    stepT += dt;
    const towers = S.towers.filter(t => t.owner === 0), alive = S.enemies.filter(e => !e.dead && !e.inBall && e.x > 4 && e.x < G.W - 4);
    // Watch the current hint.
    if (cur) {
      cur.t += dt;
      const id = cur.id;
      if (id === 'move' && S.nearSpot(me)) return finish(id);
      if (id === 'build' && towers.length) return finish(id);
      if (id === 'build' && !S.nearSpot(me)) { G.Dialogue.clearHint(true); cur = null; return; }      // walked off: back to "move"
      if (id === 'wave' && S.wave >= 0) return finish(id);
      if (id === 'upgrade' && towers.some(t => t.tier >= 2)) return finish(id);
      if (id === 'throw' && (!focus.wild || focus.wild.dead || focus.wild.inBall || S.caught.length)) return finish(id, !!S.caught.length || (focus.wild && focus.wild.inBall));
      if (id === 'potion' && me.cds && me.cds.some(c => c > 0)) return finish(id);
      if (id === 'speed' && false) return finish(id);
      if (cur.time && cur.t > cur.time) return finish(id);
      // A big event can interrupt a waiting hint.
      if (!['throw'].includes(id)) { const urgent = urgentStep(alive); if (urgent) { G.Dialogue.clearHint(true); cur = null; run(urgent); } }
      return;
    }
    // What's next?
    const urgent = urgentStep(alive);
    if (urgent) return run(urgent);
    if (!done('move') || (!towers.length && !S.nearSpot(me))) {
      if (!towers.length) {
        const free = S.spots.filter(s => !s.tower && s.kind !== 'high');
        focus.spot = free.sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0];
        D().steps.move = false; return run('move');
      }
    }
    if (!towers.length) { D().steps.build = false; return run('build'); }
    if (S.wave < 0) return run('wave');
    if (!done('gold') && S.wave >= 0 && stepT > 4) return run('gold');
    if (!done('upgrade') && towers.some(t => t.tier < 3 && me.gold >= S.price(0, t.line, t.tier + 1))) {
      focus.tower = towers.find(t => t.tier < 3 && me.gold >= S.price(0, t.line, t.tier + 1));
      return run('upgrade');
    }
    if (!done('potion') && S.soldiersAll().some(s => s.deadT > 0 && s.tower.owner === 0)) return run('potion');
    if (!done('speed') && S.wave >= 2 && done('upgrade')) return run('speed');
  }
  /** Steps that can't wait: a new kind of enemy turning up. */
  function urgentStep(alive) {
    const first = (id, test) => { if (done(id)) return null; const e = alive.find(test); if (e) { focus[{ flyer: 'flyer', hidden: 'hidden', boss: 'boss', chase: 'chase', wild: 'wild', throw: 'wild' }[id]] = e; return id; } return null; };
    return first('boss', e => e.E.boss)
      || first('throw', e => e.wild && e.weak && done('wild'))
      || first('wild', e => e.wild)
      || first('flyer', e => e.E.fly)
      || first('hidden', e => e.E.hidden)
      || first('chase', e => e.E.chase);
  }
  /** The first wave waits until you've built something. */
  const allowWave = () => !on || !S || S.towers.some(t => t.owner === 0);

  // ---------------- after the Training Grounds, and menus seen for the first time ----------------
  async function onMap() {
    const d = D();
    if (!d.after || document.querySelector('.modal-bg') || G.Dialogue.blocking()) return;
    d.after = false; G.Save.save();
    await new Promise(r => setTimeout(r, 500));
    await G.Dialogue.scene(T().after.map(l => ({ ...l })), { where });
  }
  function menu(id) {
    const d = D();
    if (d.menus[id] || !T().menus[id] || !d.intro) return;
    d.menus[id] = true; G.Save.save();
    setTimeout(() => G.Dialogue.scene(T().menus[id].map(l => ({ ...l })), { where, dim: false }), 350);
  }
  function reset() { G.Save.data.tut = { intro: false, level: false, steps: {}, menus: {}, after: false }; G.Save.save(); }

  return { intro, levelStart, levelEnd, update, allowWave, onMap, menu, reset, where, get active() { return on; } };
})();

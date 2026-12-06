/* ============ sim.js — one level, simulated ============
 * Everything that decides the outcome of a level happens here, in fixed steps of 1/60 s, driven only by
 * COMMANDS (sim.cmd). Nothing here reads the clock, the screen or Math.random(): randomness comes from a seeded
 * G.RNG. That makes it deterministic, so co-op can later run the same simulation on every computer from the same
 * commands (lockstep; see the design doc). Drawing lives in render.js and only reads this state.
 *
 * Commands { p (player index), type, ... }:
 *   axis {x, y}          keyboard movement (-1..1), until changed
 *   moveTo {x, y}        walk to a point (cancelled by axis)
 *   build {spot, line}   upgrade {spot}   branch {spot, b}   sell {spot}   target {spot, mode}
 *       — the trainer must be standing at that spot
 *   skill {slot}         use trainer skill 0 or 1 where the trainer stands
 *   ball {kind}          choose the ball to throw    throw {}   throw at the nearest weakened wild Pokémon in reach
 *   wave {}              call the next wave (early = bonus gold)
 *   gift {kind, n}       n balls of a kind go into the bag and in hand (the tutorial's Ultra Ball)
 */
G.Sim = (() => {
  const T = () => G.Towers, TD = () => G.TrainerData;
  const SPOT_R = 16;          // standing this close to a spot lets you build there
  const AURA_R = 66;          // trainer aura radius
  const THROW_R = 72;         // ball throwing reach
  const WAVE_GAP = 24;        // seconds before the next wave comes by itself
  const DT = 1 / 60;

  /** Research levels → the numbers they change (see TrainerData.RESEARCH). */
  function researchMods(r) {
    const at = (id, n) => (r[id] || 0) >= n;
    return {
      shpK: (at('blocker', 1) ? 1.15 : 1) * (at('blocker', 5) ? 1.25 : 1), respawn: at('blocker', 2) ? -2 : 0,
      sdmgK: at('blocker', 3) ? 1.15 : 1, extraSoldier: at('blocker', 4),
      splashRadius: at('splash', 1) ? 1.08 : 1, splashDmg: (at('splash', 2) ? 1.1 : 1) * (at('splash', 4) ? 1.1 : 1),
      splashSlow: at('splash', 5),
      singleRange: at('single', 1) ? 1.08 : 1, singleRate: at('single', 2) ? 0.9 : 1, singleAir: at('single', 4) ? 1.15 : 1,
      singleCrit: at('single', 5) ? 0.1 : 0,
      specialRange: at('special', 1) ? 1.08 : 1, specialDmg: (at('special', 2) ? 1.1 : 1) * (at('special', 4) ? 1.1 : 1),
      specialDetect: at('special', 5),
      slowT: at('support', 1) ? 0.4 : 0, supportRange: at('support', 2) ? 1.08 : 1, slowK: at('support', 4) ? -0.1 : 0,
      statusUp: at('support', 5) ? 0.05 : 0,
      cost: { splash: at('splash', 3) ? 0.92 : 1, single: at('single', 3) ? 0.92 : 1, special: at('special', 3) ? 0.92 : 1, support: at('support', 3) ? 0.92 : 1 },
      run: at('trainer', 1) ? 1.1 : 1, skillCd: at('trainer', 3) ? 0.9 : 1, startGold: at('trainer', 4) ? 25 : 0, aura: at('trainer', 5) ? 0.05 : 0
    };
  }

  /**
   * level: from G.Levels. opts: { diff, seed, players: [{ name, look, loadout, skills, specialty, research, bag,
   * lineBonus(line) }] }
   */
  function create(level, opts) {
    const rng = G.RNG(opts.seed || 1);
    const diff = G.Levels.DIFFICULTY[opts.diff || 'normal'];
    const S = {
      level, diff: opts.diff || 'normal', rng, time: 0, tick: 0,
      lives: level.lives, livesStart: level.lives, wave: -1, waveT: 0, nextT: 0, spawns: [], over: null,
      enemies: [], towers: [], soldiers: [], shots: [], balls: [], events: [], nextId: 1,
      players: [], spots: level.spots.map((s, i) => ({ ...s, i, tower: null })),
      caught: [], queue: []
    };

    // ---------------- the paths ----------------
    // A level has one path, or several (level.paths) that may merge: each enemy walks one of them (e.pi).
    function makePath(pts) {
      const P = pts.map(([x, y]) => ({ x, y }));
      const segLen = [];
      let total = 0;
      for (let i = 0; i < P.length - 1; i++) { const l = Math.hypot(P[i + 1].x - P[i].x, P[i + 1].y - P[i].y); segLen.push(l); total += l; }
      const posAt = d => {
        d = Math.max(0, Math.min(total, d));
        for (let i = 0; i < segLen.length; i++) {
          if (d <= segLen[i] || i === segLen.length - 1) {
            const k = segLen[i] ? d / segLen[i] : 0, a = P[i], b = P[i + 1];
            return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, dx: b.x - a.x, dy: b.y - a.y };
          }
          d -= segLen[i];
        }
        return { x: P[0].x, y: P[0].y, dx: 1, dy: 0 };
      };
      /** Distance along the path of the point nearest (x, y). */
      const nearestD = (x, y) => {
        let best = 0, bestDist = 1e9, acc = 0;
        for (let i = 0; i < segLen.length; i++) {
          const a = P[i], b = P[i + 1], l = segLen[i] || 1;
          let k = ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / (l * l);
          k = Math.max(0, Math.min(1, k));
          const px = a.x + (b.x - a.x) * k, py = a.y + (b.y - a.y) * k, dd = Math.hypot(px - x, py - y);
          if (dd < bestDist) { bestDist = dd; best = acc + k * l; }
          acc += l;
        }
        return best;
      };
      return { pts, total, posAt, nearestD };
    }
    S.paths = (level.paths || [level.path]).map(makePath);
    const main = S.paths[0], total = main.total;
    S.pathLen = total; S.posAt = main.posAt; S.nearestD = main.nearestD;        // the main path (path 0)
    /** The nearest point on any path: { pi, d, x, y, dist }. */
    S.nearestAny = (x, y) => {
      let best = null;
      S.paths.forEach((P, pi) => { const d = P.nearestD(x, y), p = P.posAt(d), dist = Math.hypot(p.x - x, p.y - y); if (!best || dist < best.dist) best = { pi, d, x: p.x, y: p.y, dist }; });
      return best;
    };

    // ---------------- zones (level.zones): patches of the map that do something ----------------
    // pollen { x, y, r, every, t, k, phase }: every `every` s the flowers puff; enemies inside (not flyers, not
    // Grass types) are slowed to k of their speed for t s.
    S.zones = (level.zones || []).map((z, i) => ({ ...z, i, cd: z.phase != null ? z.phase : z.every }));
    function stepZones(dt) {
      if (S.wave < 0) return;
      for (const z of S.zones) {
        if ((z.cd -= dt) > 0) continue;
        z.cd += z.every;
        if (z.kind === 'pollen') {
          for (const e of S.enemies) {
            if (e.dead || e.inBall || e.E.fly || e.E.types.includes('grass') || Math.hypot(e.x - z.x, e.y - z.y) > z.r) continue;
            e.slowK = e.slowT > 0 ? Math.min(e.slowK, z.k) : z.k; e.slowT = Math.max(e.slowT, z.t);
          }
          ev('pollen', { z });
        }
      }
    }

    // ---------------- players (trainers) ----------------
    opts.players.forEach((pl, i) => {
      const mods = researchMods(pl.research || {});
      const start = main.posAt(total - 40);
      S.players.push({
        i, name: pl.name, look: pl.look, loadout: pl.loadout, skills: pl.skills, specialty: pl.specialty, mods,
        lineBonus: pl.lineBonus || (() => 1),
        // Coverage bonus: +5% damage for each different role in the loadout beyond 3 (up to +10%).
        coverK: 1 + Math.min(0.1, Math.max(0, new Set(pl.loadout.map(l => G.Towers.LINES[l].role)).size - 3) * 0.05),
        x: start.x - 30 - i * 14, y: start.y - 26, ax: 0, ay: 0, tx: null, ty: null, face: 0, moving: false,
        gold: level.gold + mods.startGold, downT: 0, cds: [0, 0],
        bag: { ...pl.bag }, ball: pl.bag.poke ? 'poke' : pl.bag.great ? 'great' : 'ultra', throwT: 0
      });
    });

    const ev = (k, o) => S.events.push(Object.assign({ k }, o));
    const nearSpot = pl => S.spots.find(s => Math.hypot(s.x - pl.x, s.y - pl.y) <= SPOT_R) || null;
    S.nearSpot = nearSpot;

    // ---------------- towers ----------------
    /** The numbers of a tower at its tier and branch, with the owner's research and line level. */
    function stats(t) {
      const line = T().LINES[t.line], role = T().ROLES[line.role], tier = T().TIER[t.tier];
      const br = t.branch != null ? line.branches[t.branch].fx : {};
      const m = S.players[t.owner].mods, lb = S.players[t.owner].lineBonus(t.line) * S.players[t.owner].coverK;
      const k = (key) => (line[key] || 1) * (br[key] || 1);
      const st = {
        role: line.role, type: line.type, cat: role.cat, shot: role.shot,
        air: br.air != null ? br.air : role.air, detect: !!line.detect || (role.cat === 'spec' && line.role === 'special' && m.specialDetect),
        range: role.range * tier.range * k('rangeK') * (t.spot.kind === 'high' ? 1.2 : 1),
        dmg: role.dmg * tier.dmg * k('dmgK') * lb, rate: role.rate * tier.rate * k('rateK'),
        radius: (role.radius || 0) * k('radiusK'), burn: br.burn, stun: br.stun, sleep: br.sleep, chain: br.chain || 0,
        multi: br.multi || 1, crit: br.crit || 0, airK: br.airK || 1, back: br.back, heal: br.heal || 0,
        gold: (role.gold || 0) ? role.gold * (t.tier) + (br.gold || 0) : 0,
        slow: br.slow || role.slow
      };
      if (line.role === 'single') { st.range *= m.singleRange; st.rate *= m.singleRate; st.airK *= m.singleAir; st.crit += m.singleCrit; }
      if (line.role === 'splash') { st.radius *= m.splashRadius; st.dmg *= m.splashDmg; if (m.splashSlow && !st.slow) st.slow = { k: 0.8, t: 0.8 }; }
      if (line.role === 'special') { st.range *= m.specialRange; st.dmg *= m.specialDmg; }
      if (line.role === 'support') { st.range *= m.supportRange; }
      if (st.slow) st.slow = { k: Math.max(0.2, st.slow.k + m.slowK), t: st.slow.t + m.slowT };
      if (st.stun) st.stun = { ...st.stun, chance: st.stun.chance + m.statusUp };
      if (st.sleep) st.sleep = { ...st.sleep, chance: st.sleep.chance + m.statusUp };
      if (line.role === 'blocker') {
        st.soldiers = (br.soldiers || line.soldiers || role.soldiers) + (m.extraSoldier && t.tier >= 3 ? 1 : 0);
        st.shp = role.shp * tier.hp * (line.shpK || 1) * (br.shpK || 1) * m.shpK * lb;
        st.sdmg = role.sdmg * tier.dmg * (line.sdmgK || 1) * (br.sdmgK || 1) * m.sdmgK * lb;
        st.srate = role.srate; st.respawn = role.respawn + m.respawn;
      }
      return st;
    }
    S.stats = stats;
    /** Price of building (tier 1) or upgrading to `tier`, after research discounts. */
    S.price = (pi, line, tier) => {
      const role = T().LINES[line].role, k = S.players[pi].mods.cost[role] || 1;
      return Math.round(T().cost(line, tier) * k / 5) * 5;
    };
    /** Gold back when selling: 70% of everything spent. */
    S.refund = t => Math.round(t.spent * 0.7 / 5) * 5;

    function placeSoldiers(t) {
      const st = t.st;
      const p = S.nearestAny(t.spot.x, t.spot.y);
      t.rally = { x: p.x, y: p.y };
      const n = st.soldiers;
      const keep = t.soldiers || [];
      t.soldiers = [];
      for (let i = 0; i < n; i++) {
        const old = keep[i];
        const ox = (i - (n - 1) / 2) * 12;
        t.soldiers.push({ tower: t, i, hx: t.rally.x + ox, hy: t.rally.y + (i % 2 ? 6 : -4), x: old ? old.x : t.spot.x, y: old ? old.y : t.spot.y,
                          hp: st.shp, max: st.shp, cd: 0, deadT: 0, foe: null });
      }
    }

    function build(pl, spot, line) {
      if (spot.tower || !pl.loadout.includes(line)) return;
      const cost = S.price(pl.i, line, 1);
      if (pl.gold < cost) return ev('nogold', { p: pl.i });
      pl.gold -= cost;
      const t = { id: S.nextId++, spot, line, tier: 1, branch: null, owner: pl.i, cd: 0.4, spent: cost, mode: 'first', boostT: 0, shotT: 0 };
      t.st = stats(t);
      spot.tower = t;
      S.towers.push(t);
      if (t.st.role === 'blocker') placeSoldiers(t);
      ev('build', { x: spot.x, y: spot.y, t });
    }
    function upgrade(pl, spot) {
      const t = spot.tower;
      if (!t || t.tier >= 3) return;
      const cost = S.price(pl.i, t.line, t.tier + 1);
      if (pl.gold < cost) return ev('nogold', { p: pl.i });
      pl.gold -= cost; t.spent += cost; t.tier++;
      t.st = stats(t);
      if (t.st.role === 'blocker') placeSoldiers(t);
      ev('evolve', { x: spot.x, y: spot.y, t });
    }
    function branch(pl, spot, b) {
      const t = spot.tower;
      if (!t || t.tier !== 3 || t.branch != null) return;
      const cost = S.price(pl.i, t.line, 4);
      if (pl.gold < cost) return ev('nogold', { p: pl.i });
      pl.gold -= cost; t.spent += cost; t.tier = 4; t.branch = b;
      t.st = stats(t);
      if (t.st.role === 'blocker') placeSoldiers(t);
      ev('branch', { x: spot.x, y: spot.y, t });
    }
    function sell(pl, spot) {
      const t = spot.tower;
      if (!t) return;
      pl.gold += S.refund(t);
      for (const s of t.soldiers || []) if (s.foe) s.foe.blockedBy = null;
      S.towers.splice(S.towers.indexOf(t), 1);
      spot.tower = null;
      ev('sell', { x: spot.x, y: spot.y });
    }

    // ---------------- enemies ----------------
    function spawnEnemy(kind, d = 0, hpK = 1, pi = 0) {
      const E = G.Enemies[kind];
      const p = S.paths[pi].posAt(d);
      const hp = E.hp * diff.hp * hpK;
      const e = { id: S.nextId++, kind, E, d, pi, x: p.x, y: p.y, dx: p.dx, dy: p.dy, hp, max: hp, slowT: 0, slowK: 1,
                  stunT: 0, sleepT: 0, burn: null, blockedBy: null, hitCd: 0, flashT: 0, dead: false };
      S.enemies.push(e);
      return e;
    }
    function spawnWild(line, pi = 0) {
      const L = T().LINES[line];
      const p = S.paths[pi].posAt(0);
      const hp = 160 * diff.hp;
      const e = { id: S.nextId++, kind: 'wild', wild: line, E: { name: L.name, dex: L.dex[0], spd: 36, def: 0.1, spdef: 0.1, types: [L.type], gold: 0 },
                  d: 0, pi, x: p.x, y: p.y, dx: p.dx, dy: p.dy, hp, max: hp, slowT: 0, slowK: 1, stunT: 0, sleepT: 0, burn: null,
                  blockedBy: null, hitCd: 0, flashT: 0, dead: false, weak: false, flee: 1 };
      S.enemies.push(e);
      ev('wild', { e });
      return e;
    }

    /** Damage to an enemy. src: { tower, cat, type } — returns the damage dealt. */
    function hurt(e, amount, src) {
      if (e.dead) return 0;
      const E = e.E;
      let dmg = src.pure ? amount : amount * G.Types.mult(src.type, E.types) * (1 - (src.cat === 'spec' ? E.spdef : E.def));
      if (e.wild) {                                     // wild Pokémon can't be knocked out: they get Weakened
        dmg = Math.min(dmg, e.hp - 1);
        e.hp -= dmg;
        if (!e.weak && e.hp <= e.max * 0.25) { e.weak = true; ev('weak', { e }); }
        e.flashT = 0.1;
        return dmg;
      }
      e.hp -= dmg;
      e.flashT = 0.1;
      if (e.sleepT > 0) e.sleepT = 0;                   // damage wakes it up
      if (e.hp <= 0) kill(e, src);
      return dmg;
    }
    function kill(e, src) {
      e.dead = true;
      if (e.blockedBy) { e.blockedBy.foe = null; e.blockedBy = null; }
      const owner = src && src.tower && S.players[src.tower.owner] ? src.tower.owner : 0;
      S.players[owner].gold += e.E.gold;
      ev('die', { e, gold: e.E.gold });
      if (e.E.split) for (let i = 0; i < e.E.split.n; i++) spawnEnemy(e.E.split.into, Math.max(0, e.d - i * 10), 1, e.pi);
    }

    function addStatus(e, st, t) {
      if (st.slow) { e.slowT = Math.max(e.slowT, st.slow.t); e.slowK = Math.min(e.slowK, st.slow.k); }
      if (st.burn) e.burn = { dps: st.burn.dps * (t ? T().TIER[t.tier].dmg : 1), t: st.burn.t, owner: t ? t.owner : 0 };
      if (st.stun && rng.chance(st.stun.chance) && !e.E.boss) { e.stunT = st.stun.t; ev('stun', { e }); }
      if (st.sleep && rng.chance(st.sleep.chance) && !e.E.boss) { e.sleepT = st.sleep.t; ev('sleep', { e }); }
      if (st.back && rng.chance(st.back.chance) && !e.E.boss && !e.wild) { e.d = Math.max(0, e.d - st.back.d); ev('teleport', { e }); }
    }

    // ---------------- waves ----------------
    function callWave(pl) {
      const waves = level.waves;
      if (S.wave >= waves.length - 1 || S.over) return;
      if (S.wave >= 0 && S.spawns.length) return;       // the current wave is still arriving
      if (S.wave >= 0 && S.nextT > 0 && pl) {            // early: bonus gold for everyone
        const bonus = Math.round(S.nextT * 2);
        for (const p of S.players) p.gold += bonus;
        ev('early', { gold: bonus });
      }
      S.wave++;
      S.waveT = 0; S.nextT = 0; S.counting = false;
      // A group's path: a number, or 'alt' to take turns between the paths.
      const pathOf = (g, i) => g.path === 'alt' ? i % S.paths.length : Math.min(S.paths.length - 1, g.path || 0);
      for (const g of waves[S.wave]) {
        if (g.wild) S.spawns.push({ at: g.at || 0, wild: g.wild, pi: pathOf(g, 0) });
        else for (let i = 0; i < g.n; i++) S.spawns.push({ at: (g.at || 0) + i * g.gap, e: g.e, pi: pathOf(g, i) });
      }
      S.spawns.sort((a, b) => a.at - b.at);
      // Economy towers pay out at the start of each wave.
      for (const t of S.towers) if (t.st.gold) { S.players[t.owner].gold += t.st.gold; ev('pay', { x: t.spot.x, y: t.spot.y, gold: t.st.gold }); }
      ev('wave', { n: S.wave });
    }

    // ---------------- trainers ----------------
    function useSkill(pl, slot) {
      const id = pl.skills[slot];
      if (!id || pl.cds[slot] > 0 || pl.downT > 0) return;
      const R = 62;
      if (id === 'potion') {
        for (const s of S.soldiersAll()) if (Math.hypot(s.x - pl.x, s.y - pl.y) < R) { s.hp = s.max; if (s.deadT > 0) { s.deadT = 0; s.x = s.tower.spot.x; s.y = s.tower.spot.y; } }
      } else if (id === 'repel') {
        for (const e of S.enemies) if (!e.dead && Math.hypot(e.x - pl.x, e.y - pl.y) < R) {
          e.d = Math.max(0, e.d - (e.E.boss ? 20 : 55));
          if (e.blockedBy) { e.blockedBy.foe = null; e.blockedBy = null; }
        }
      } else if (id === 'xattack') {
        for (const t of S.towers) if (Math.hypot(t.spot.x - pl.x, t.spot.y - pl.y) < AURA_R + 10) t.boostT = 6;
      } else if (id === 'lure') {
        for (const e of S.enemies) if (!e.dead && Math.hypot(e.x - pl.x, e.y - pl.y) < R) { e.slowT = 4; e.slowK = 0.25; }
      }
      pl.cds[slot] = TD().SKILLS[id].cd * pl.mods.skillCd;
      ev('skill', { p: pl.i, id, x: pl.x, y: pl.y, r: R });
    }

    function throwBall(pl) {
      if (pl.downT > 0 || pl.throwT > 0) return;
      if (!(pl.bag[pl.ball] > 0)) { const k = ['poke', 'great', 'ultra'].find(b => pl.bag[b] > 0); if (!k) return ev('noballs', { p: pl.i }); pl.ball = k; }
      const target = S.enemies.filter(e => e.wild && e.weak && !e.dead && !e.inBall && Math.hypot(e.x - pl.x, e.y - pl.y) <= THROW_R)
        .sort((a, b) => Math.hypot(a.x - pl.x, a.y - pl.y) - Math.hypot(b.x - pl.x, b.y - pl.y))[0];
      if (!target) return;
      pl.bag[pl.ball]--;
      pl.throwT = 0.5;
      const chance = Math.min(0.95, TD().CATCH_BASE * TD().BALLS[pl.ball].k * (target.stunT > 0 || target.sleepT > 0 ? 2 : 1));
      target.inBall = true;
      S.balls.push({ p: pl.i, kind: pl.ball, x0: pl.x, y0: pl.y - 12, e: target, t: 0, fly: 0.45, shake: 1.5, ok: rng.chance(chance), chance });
      ev('throw', { p: pl.i, ball: pl.ball });
    }

    // ---------------- commands ----------------
    S.cmd = c => S.queue.push(c);
    function apply(c) {
      const pl = S.players[c.p];
      if (!pl) return;
      const atSpot = () => { const s = S.spots[c.spot]; return s && Math.hypot(s.x - pl.x, s.y - pl.y) <= SPOT_R ? s : null; };
      switch (c.type) {
        case 'axis': pl.ax = c.x; pl.ay = c.y; if (c.x || c.y) { pl.tx = null; } break;
        case 'moveTo': pl.tx = Math.max(6, Math.min(G.W - 6, c.x)); pl.ty = Math.max(14, Math.min(G.H - 4, c.y)); break;
        case 'build': { const s = atSpot(); if (s) build(pl, s, c.line); break; }
        case 'upgrade': { const s = atSpot(); if (s && s.tower) upgrade(pl, s); break; }
        case 'branch': { const s = atSpot(); if (s && s.tower) branch(pl, s, c.b); break; }
        case 'sell': { const s = atSpot(); if (s && s.tower) sell(pl, s); break; }
        case 'target': { const s = atSpot(); if (s && s.tower) s.tower.mode = c.mode; break; }
        case 'skill': useSkill(pl, c.slot); break;
        case 'ball': if (pl.bag[c.kind] > 0) pl.ball = c.kind; break;
        case 'throw': throwBall(pl); break;
        case 'wave': callWave(pl); break;
        case 'gift': if (TD().BALLS[c.kind]) { pl.bag[c.kind] = (pl.bag[c.kind] || 0) + (c.n || 1); pl.ball = c.kind; ev('gift', { p: pl.i, kind: c.kind, n: c.n || 1, x: pl.x, y: pl.y }); } break;
      }
    }

    S.soldiersAll = () => S.towers.flatMap(t => t.soldiers || []);

    // ---------------- one step ----------------
    function targetsFor(t) {
      const st = t.st;
      const inRange = S.enemies.filter(e => !e.dead && !e.inBall && !(e.wild && e.weak) &&
        (st.air || !e.E.fly) && (!e.E.hidden || st.detect || S.players.some(p => Math.hypot(p.x - e.x, p.y - e.y) < 50)) &&
        Math.hypot(e.x - t.spot.x, e.y - t.spot.y) <= st.range);
      if (t.mode === 'strong') inRange.sort((a, b) => b.hp - a.hp);
      // first / last: by how far each still has to go (paths can differ in length)
      const left = e => S.paths[e.pi].total - e.d;
      if (t.mode === 'last') inRange.sort((a, b) => left(b) - left(a));
      else if (t.mode !== 'strong') inRange.sort((a, b) => left(a) - left(b));
      return inRange;
    }

    function fire(t, e) {
      const st = t.st;
      ev('attack', { t, e });
      t.shotT = 0.25;
      const crit = st.crit && rng.chance(st.crit) ? 2 : 1;
      // Bonus while a trainer with this type as their specialty is near.
      const spec = S.players.some(p => p.specialty === st.type && Math.hypot(p.x - t.spot.x, p.y - t.spot.y) < AURA_R) ? 1.1 : 1;
      const dmg = st.dmg * crit * spec * (e.E.fly ? st.airK : 1);
      const speed = st.shot === 'dart' ? 280 : st.shot === 'orb' ? 170 : 0;
      S.shots.push({ t, e, x: t.spot.x, y: t.spot.y - 14, tx: e.x, ty: e.y, kind: st.shot, speed, dmg, life: 0, fly: st.shot === 'lob' ? 0.55 : 0, crit });
    }

    function land(sh) {
      const t = sh.t, st = t.st, src = { tower: t, cat: st.cat, type: st.type };
      if (sh.kind === 'lob') {
        for (const e of S.enemies) if (!e.dead && !e.E.fly && Math.hypot(e.x - sh.tx, e.y - sh.ty) <= st.radius) {
          hurt(e, sh.dmg, src); if (!e.dead) addStatus(e, st, t);
        }
        ev('blast', { x: sh.tx, y: sh.ty, r: st.radius, type: st.type });
        return;
      }
      const e = sh.e;
      if (e.dead) return;
      hurt(e, sh.dmg, src);
      if (!e.dead) addStatus(e, st, t);
      ev('hit', { x: e.x, y: e.y - 8, type: st.type, crit: sh.crit > 1 });
      // Chain lightning: jumps to the nearest enemies not yet hit.
      let from = e, hit = [e];
      for (let i = 0; i < st.chain; i++) {
        const nx = S.enemies.filter(o => !o.dead && !hit.includes(o) && !(o.wild && o.weak) && Math.hypot(o.x - from.x, o.y - from.y) < 60)
          .sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y))[0];
        if (!nx) break;
        hurt(nx, sh.dmg * 0.6, src);
        ev('chain', { x1: from.x, y1: from.y - 8, x2: nx.x, y2: nx.y - 8 });
        hit.push(nx); from = nx;
      }
    }

    function stepPlayers(dt) {
      for (const pl of S.players) {
        if (pl.downT > 0) { pl.downT -= dt; pl.moving = false; continue; }
        if (pl.throwT > 0) pl.throwT -= dt;
        pl.cds = pl.cds.map(c => Math.max(0, c - dt));
        let vx = pl.ax, vy = pl.ay;
        if (!vx && !vy && pl.tx != null) {
          const dx = pl.tx - pl.x, dy = pl.ty - pl.y, d = Math.hypot(dx, dy);
          if (d < 1.5) { pl.tx = null; } else { vx = dx / d; vy = dy / d; }
        }
        const len = Math.hypot(vx, vy);
        pl.moving = len > 0;
        if (len) {
          const sp = 78 * pl.mods.run * dt / Math.max(1, len);
          pl.x = Math.max(6, Math.min(G.W - 6, pl.x + vx * sp));
          pl.y = Math.max(14, Math.min(G.H - 4, pl.y + vy * sp));
          pl.face = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 3 : 2) : (vy > 0 ? 0 : 1);
          if (pl.tx != null && Math.hypot(pl.tx - pl.x, pl.ty - pl.y) < 1.5) pl.tx = null;
        }
      }
    }

    function stepTowers(dt) {
      for (const t of S.towers) {
        if (t.boostT > 0) t.boostT -= dt;
        if (t.shotT > 0) t.shotT -= dt;
        const st = t.st;
        // Aura: a trainer nearby makes it attack 10% faster (the strongest aura only, they don't stack).
        const aura = S.players.reduce((a, p) => Math.hypot(p.x - t.spot.x, p.y - t.spot.y) < AURA_R ? Math.max(a, 0.1 + p.mods.aura) : a, 0);
        t.aura = aura > 0;
        const rateK = (1 - aura) * (t.boostT > 0 ? 0.5 : 1);
        if (st.role === 'blocker') { stepSoldiers(t, dt); continue; }
        if (st.heal) for (const s of S.soldiersAll()) if (s.deadT <= 0 && Math.hypot(s.x - t.spot.x, s.y - t.spot.y) < st.range) s.hp = Math.min(s.max, s.hp + st.heal * dt);
        if ((t.cd -= dt) > 0) continue;
        const ts = targetsFor(t);
        if (!ts.length) { t.cd = 0.1; continue; }
        for (let i = 0; i < Math.min(st.multi, ts.length); i++) fire(t, ts[i]);
        t.face = Math.atan2(ts[0].y - t.spot.y, ts[0].x - t.spot.x);
        t.cd = st.rate * rateK;
      }
    }

    function stepSoldiers(t, dt) {
      const st = t.st;
      for (const s of t.soldiers) {
        if (s.deadT > 0) { if ((s.deadT -= dt) <= 0) { s.hp = s.max; s.x = t.spot.x; s.y = t.spot.y; } continue; }
        if (s.foe && (s.foe.dead || s.foe.blockedBy !== s)) s.foe = null;
        if (!s.foe) {
          const foe = S.enemies.find(e => !e.dead && !e.E.fly && !e.wild && !e.blockedBy && !e.inBall &&
            Math.hypot(e.x - t.rally.x, e.y - t.rally.y) < st.range * 0.6 && (!e.E.hidden || S.players.some(p => Math.hypot(p.x - e.x, p.y - e.y) < 50)));
          if (foe) { s.foe = foe; foe.blockedBy = s; }
        }
        const gx = s.foe ? s.foe.x - 8 * Math.sign(s.foe.dx || 1) : s.hx, gy = s.foe ? s.foe.y : s.hy;
        const dx = gx - s.x, dy = gy - s.y, d = Math.hypot(dx, dy);
        s.moving = d > 1;
        if (d > 1) { const k = Math.min(1, 70 * dt / d); s.x += dx * k; s.y += dy * k; s.face = Math.atan2(dy, dx); }
        if (s.foe && d < 6 && (s.cd -= dt) <= 0) {
          s.cd = st.srate;
          hurt(s.foe, st.sdmg, { tower: t, cat: 'phys', type: st.type });
          if (s.foe && !s.foe.dead) addStatus(s.foe, st, t);
          ev('punch', { s });
        }
      }
    }

    function stepEnemies(dt) {
      for (const e of S.enemies) {
        if (e.dead) continue;
        if (e.flashT > 0) e.flashT -= dt;
        if (e.inBall) continue;
        if (e.burn) {
          e.burn.t -= dt;
          hurt(e, e.burn.dps * dt, { tower: { owner: e.burn.owner }, pure: true });   // burns ignore type and defence
          if (e.burn && e.burn.t <= 0) e.burn = null;
          if (e.dead) continue;
        }
        if (e.slowT > 0) { e.slowT -= dt; if (e.slowT <= 0) e.slowK = 1; }
        if (e.stunT > 0) { e.stunT -= dt; continue; }
        if (e.sleepT > 0) { e.sleepT -= dt; continue; }
        // Fighting a blocker.
        if (e.blockedBy) {
          const s = e.blockedBy;
          if (s.deadT > 0 || s.foe !== e) { e.blockedBy = null; }
          else {
            if ((e.hitCd -= dt) <= 0) {
              e.hitCd = e.E.hitRate || 1;
              s.hp -= e.E.hit || 5;
              ev('bite', { e, s });
              if (s.hp <= 0) { s.deadT = s.tower.st.respawn; s.foe = null; e.blockedBy = null; ev('faint', { s }); }
            }
            continue;
          }
        }
        const spd = e.E.spd * (e.slowT > 0 ? e.slowK : 1) * (e.wild ? (e.weak ? 0.5 : 1) * e.flee : 1);
        e.d += spd * dt;
        const PA = S.paths[e.pi], p = PA.posAt(e.d);
        e.x = p.x; e.y = p.y; e.dx = p.dx; e.dy = p.dy;
        // Evolving halfway (Magikarp → Gyarados).
        if (e.E.evolve && e.d >= PA.total * e.E.evolve.at) {
          const ratio = e.hp / e.max;
          e.kind = e.E.evolve.into; e.E = G.Enemies[e.kind];
          e.max = e.E.hp * diff.hp; e.hp = e.max * ratio;
          ev('enemyEvolve', { e });
        }
        // Chasers knock down trainers standing on the path.
        if (e.E.chase) for (const pl of S.players) if (pl.downT <= 0 && Math.hypot(pl.x - e.x, pl.y - e.y) < 12) { pl.downT = 4; pl.tx = null; ev('down', { p: pl.i }); }
        if (e.d >= PA.total) {
          e.dead = true;
          if (e.wild) { ev('fled', { e }); continue; }
          S.lives -= e.E.lives || 1;
          ev('leak', { e, lives: e.E.lives || 1 });
        }
      }
      S.enemies = S.enemies.filter(e => !e.dead || e.inBall);
    }

    function stepShots(dt) {
      for (const sh of S.shots) {
        sh.life += dt;
        if (sh.kind === 'lob') { if (sh.life >= sh.fly) { land(sh); sh.done = true; } continue; }
        if (!sh.e.dead) { sh.tx = sh.e.x; sh.ty = sh.e.y - 8; }
        const dx = sh.tx - sh.x, dy = sh.ty - sh.y, d = Math.hypot(dx, dy), step = sh.speed * dt;
        if (d <= step || sh.life > 2) { sh.x = sh.tx; sh.y = sh.ty; land(sh); sh.done = true; }
        else { sh.x += dx / d * step; sh.y += dy / d * step; }
      }
      S.shots = S.shots.filter(s => !s.done);
    }

    function stepBalls(dt) {
      for (const b of S.balls) {
        b.t += dt;
        if (!b.landed && b.t >= b.fly) { b.landed = true; ev('ballLand', { b }); }
        if (b.t >= b.fly + b.shake && !b.done) {
          b.done = true;
          const e = b.e;
          if (b.ok) {
            e.dead = true; e.inBall = false;
            S.caught.push(e.wild);
            ev('caught', { line: e.wild, x: e.x, y: e.y });
          } else {
            e.inBall = false; e.flee = 1.7;
            ev('breakout', { e });
          }
        }
      }
      S.balls = S.balls.filter(b => !b.done || b.t < b.fly + b.shake + 0.6);
      S.enemies = S.enemies.filter(e => !e.dead || e.inBall);
    }

    S.step = () => {
      for (const c of S.queue.splice(0)) apply(c);
      if (S.over) return;
      const dt = DT;
      S.time += dt; S.tick++;
      // Spawning the current wave.
      if (S.wave >= 0) {
        S.waveT += dt;
        while (S.spawns.length && S.spawns[0].at <= S.waveT) {
          const sp = S.spawns.shift();
          if (sp.wild) spawnWild(sp.wild, sp.pi); else spawnEnemy(sp.e, 0, 1, sp.pi);
        }
        // Once a wave has fully arrived, the next one comes by itself after WAVE_GAP seconds (or earlier if called).
        if (!S.spawns.length && S.wave < level.waves.length - 1) {
          if (!S.counting) { S.counting = true; S.nextT = WAVE_GAP; }
          else if ((S.nextT -= dt) <= 0) callWave(null);
        }
      }
      stepPlayers(dt);
      stepZones(dt);
      stepTowers(dt);
      stepShots(dt);
      stepEnemies(dt);
      stepBalls(dt);
      // Win / lose.
      if (S.lives <= 0) { S.lives = 0; S.over = 'lost'; ev('over', { won: false }); }
      else if (S.wave === level.waves.length - 1 && !S.spawns.length && !S.enemies.some(e => !e.dead && !e.wild) && !S.balls.length) {
        S.over = 'won'; ev('over', { won: true });
      }
    };

    /** Stars for a win: no lives lost 3, up to 5 lost 2, otherwise 1. */
    S.stars = () => { const lost = S.livesStart - S.lives; return lost === 0 ? 3 : lost <= 5 ? 2 : 1; };
    S.canCallWave = () => !S.over && S.wave < level.waves.length - 1 && (S.wave < 0 || !S.spawns.length);
    return S;
  }

  return { create, DT, SPOT_R, AURA_R, THROW_R };
})();

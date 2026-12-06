/* ============ menu-fx.js — the living world map on the main menu ============
 * Draws on a canvas laid over the baked map art (same 640x360 coordinates):
 *   · trees swaying in the wind, with gusts that sweep across the map left to right
 *   · leaves blown off the trees, wind streaks during gusts, drifting cloud shadows
 *   · sparkles flowing down the river, butterflies over Pollen Path, the Shade pulsing over its grove
 *   · now and then a Pokémon: one leaves the house and walks the road, one wanders in from an edge,
 *     or a flyer (Pidgey, Butterfree, Hoppip) crosses the sky with its shadow on the ground
 * Runs only while its canvas is on screen.
 */
G.MenuFX = (() => {
  const W = 640, H = 360;
  const WALKERS = [25, 133, 1, 4, 7, 19, 52, 183, 43, 179, 74];
  const FLYERS = [16, 12, 187];
  let run = 0;

  function start(canvas, art) {
    const id = ++run;
    const ctx = canvas.getContext('2d');
    let rnd = Math.random;
    const pick = a => a[Math.floor(rnd() * a.length)];
    for (const d of [...WALKERS, ...FLYERS]) { G.Sprites.sheet(d, 'Walk'); G.Sprites.sheet(d, 'Idle'); }
    const ready = d => { const a = G.Sprites.sheet(d, 'Walk'), b = G.Sprites.sheet(d, 'Idle'); return a && a.ready && b && b.ready; };

    // ---- wind: a steady breeze, plus gusts whose front sweeps across the map ----
    let t = 0, gust = null, nextGust = 2.5;
    const gustAt = x => gust ? gust.k * Math.exp(-(((x - gust.x) / 90) ** 2)) : 0;
    const breeze = () => 0.45 + 0.25 * Math.sin(t * 0.37) + 0.1 * Math.sin(t * 1.3);

    // ---- river sparkles that flow downstream ----
    const R = art.river, segLen = [], total = (() => { let s = 0; for (let i = 0; i < R.length - 1; i++) { const l = Math.hypot(R[i + 1][0] - R[i][0], R[i + 1][1] - R[i][1]); segLen.push(l); s += l; } return s; })();
    const along = d => { d = ((d % total) + total) % total; for (let i = 0; i < segLen.length; i++) { if (d <= segLen[i]) { const k = d / segLen[i]; return { x: R[i][0] + (R[i + 1][0] - R[i][0]) * k, y: R[i][1] + (R[i + 1][1] - R[i][1]) * k, a: Math.atan2(R[i + 1][1] - R[i][1], R[i + 1][0] - R[i][0]) }; } d -= segLen[i]; } return { x: 0, y: 0, a: 0 }; };
    const sparkles = Array.from({ length: 46 }, () => ({ d: rnd() * total, off: (rnd() - 0.5) * 16, ph: rnd() * 6.28, sp: 10 + rnd() * 10 }));

    const leaves = [], streaks = [], mons = [];
    const clouds = Array.from({ length: 3 }, (_, i) => ({ x: i * 260 - 80 + rnd() * 60, y: 40 + rnd() * 260, r: 50 + rnd() * 40 }));
    const flies = Array.from({ length: 3 }, () => ({ ph: rnd() * 6.28, col: pick(['#ffffff', '#ffe27a', '#ffb3d0']) }));
    let nextMon = 1.2;

    // ---- Pokémon ----
    const road = art.road.map(([x, y]) => ({ x, y }));
    function spawnMon() {
      const kind = rnd();
      if (kind < 0.3) {   // a flyer across the sky, with the wind
        const dex = pick(FLYERS); if (!ready(dex)) return;
        const y = 50 + rnd() * 220, ltr = rnd() < 0.75;
        mons.push({ dex, fly: true, a: new G.Sprites.Animator(dex), path: [{ x: ltr ? -30 : W + 30, y }, { x: ltr ? W + 30 : -30, y: y + (rnd() - 0.5) * 80 }], sp: 34 + rnd() * 14, i: 0, x: ltr ? -30 : W + 30, y, ph: rnd() * 6 });
      } else if (kind < 0.65) {   // out of the house and down the road
        const dex = pick(WALKERS); if (!ready(dex)) return;
        const n = 2 + Math.floor(rnd() * 2), path = [{ ...art.home }, ...road.slice(0, n)];
        mons.push(walker(dex, path, true));
      } else {   // wanders in from an edge, looks around, wanders off
        const dex = pick(WALKERS); if (!ready(dex)) return;
        for (let tries = 0; tries < 12; tries++) {
          const side = Math.floor(rnd() * 3);   // 0 bottom, 1 left, 2 right
          const edge = () => side === 0 ? { x: 60 + rnd() * 520, y: H + 16 } : { x: side === 1 ? -20 : W + 20, y: 180 + rnd() * 170 };
          const a = edge(), mid = { x: a.x + (side === 1 ? 60 + rnd() * 70 : side === 2 ? -60 - rnd() * 70 : (rnd() - 0.5) * 120), y: side === 0 ? H - 40 - rnd() * 50 : a.y + (rnd() - 0.5) * 50 };
          const b = edge();
          const ok = [0.25, 0.5, 0.75, 1].every(k => art.free(a.x + (mid.x - a.x) * k, a.y + (mid.y - a.y) * k) && art.free(mid.x + (b.x - mid.x) * k, mid.y + (b.y - mid.y) * k));
          if (ok) { mons.push(walker(dex, [a, mid, b], false)); break; }
        }
      }
    }
    function walker(dex, path, home) {
      const a = new G.Sprites.Animator(dex); a.loop('Walk');
      return { dex, a, path, i: 0, x: path[0].x, y: path[0].y, sp: 15 + rnd() * 6, wait: 0, home, alpha: home ? 0 : 1, rest: 1 + Math.floor(rnd() * (path.length - 2)) };
    }
    function stepMon(m, dt) {
      m.a.update(dt);
      if (m.wait > 0) {   // looking around
        m.wait -= dt;
        if (m.wait < 1.2 && m.wait + dt >= 1.2) m.a.dir = (m.a.dir + (rnd() < 0.5 ? 2 : 6)) % 8;
        if (m.wait <= 0) m.a.loop('Walk');
        return;
      }
      const to = m.path[m.i + 1];
      if (!to) { m.gone = true; return; }
      const dx = to.x - m.x, dy = to.y - m.y, d = Math.hypot(dx, dy), v = m.sp * dt;
      if (!m.fly) m.a.dir = G.Sprites.dirFromAngle(Math.atan2(dy, dx));
      else m.a.dir = dx > 0 ? 2 : 6;
      if (d <= v) {
        m.x = to.x; m.y = to.y; m.i++;
        if (!m.fly && m.i === m.rest && m.i < m.path.length - 1) { m.wait = 2 + rnd() * 2; m.a.loop('Idle'); m.a.dir = 0; }
      } else { m.x += dx / d * v; m.y += dy / d * v; }
      if (m.home) {   // fades in at the door, fades out at the end of its walk
        const left = m.path.length - 1 - m.i;
        m.alpha = Math.min(1, m.alpha + dt * 2);
        if (left === 0 || (left === 1 && d < 14)) m.alpha = Math.max(0, Math.min(m.alpha, d / 14));
      }
    }

    // ---- drawing helpers ----
    let S = 1;
    const px = v => Math.round(v * S) / S;   // snap to device pixels
    function drawTree(tr) {
      const [sx, sy, w, h] = tr.r, x0 = Math.round(tr.x - w / 2), y0 = Math.round(tr.y - h);
      const g = gustAt(tr.x), stiff = tr.dead ? 0.45 : 1;
      const top = stiff * ((breeze() * 0.7 + g * 2.2) + Math.sin(t * 2.3 + tr.ph) * (0.35 + breeze() * 0.5 + g * 1.1));
      const base = h - 7;
      for (let yy = 0; yy < h; yy += 4) {
        const hh = Math.min(4, h - yy), k = Math.max(0, (base - yy - hh / 2) / base);
        ctx.drawImage(art.NAT, sx, sy + yy, w, hh, px(x0 + top * k ** 1.4), y0 + yy, w, hh);
      }
      // A leaf now and then, more in a gust.
      if (!tr.dead && rnd() < (0.0005 + g * 0.02) * (tr.r[2] / 32)) addLeaf(tr.x + (rnd() - 0.5) * w * 0.6, y0 + 6 + rnd() * h * 0.4);
    }
    function addLeaf(x, y) {
      if (leaves.length > 90) return;
      leaves.push({ x, y, vy: 4 + rnd() * 6, ph: rnd() * 6.28, life: 5 + rnd() * 4, t: 0, col: pick(['#5fae3c', '#7cc84a', '#3f8f3a', '#c8d84a', '#e0a040']) });
    }
    function drawMon(m) {
      if (m.fly) {
        const bob = Math.sin(t * 5 + m.ph) * 3;
        ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(m.x, m.y + 26, 7, 3, 0, 0, 6.2832); ctx.fill();
        m.a.draw(ctx, px(m.x), px(m.y + bob));
        return;
      }
      ctx.globalAlpha = m.alpha;
      G.Sprites.drawShadow(ctx, m.dex, m.x, m.y);
      m.a.draw(ctx, px(m.x), px(m.y));
      ctx.globalAlpha = 1;
    }

    let last = performance.now();
    function frame(now) {
      if (id !== run || !canvas.isConnected) return;
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
      // Device-resolution backing store, like the level canvas.
      const r = canvas.getBoundingClientRect(), dpr = devicePixelRatio || 1, cw = Math.max(1, Math.round(r.width * dpr)), ch = Math.max(1, Math.round(r.height * dpr));
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      S = cw / W;
      ctx.setTransform(S, 0, 0, ch / H, 0, 0); ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, W, H);

      // Wind.
      if (gust) { gust.x += gust.sp * dt; if (gust.x > W + 200) gust = null; }
      else if ((nextGust -= dt) <= 0) { gust = { x: -160, sp: 110 + rnd() * 50, k: 0.7 + rnd() * 0.5 }; nextGust = 6 + rnd() * 6; }
      if (gust && rnd() < dt * 2.2) streaks.push({ x: gust.x - 40 + rnd() * 60, y: 20 + rnd() * 320, t: 0, life: 1.4, len: 26 + rnd() * 22, ph: rnd() * 6 });

      // River sparkles.
      for (const s of sparkles) {
        s.d += s.sp * dt;
        const p = along(s.d), b = Math.sin(t * 3 + s.ph);
        if (b < 0.2) continue;
        ctx.fillStyle = b > 0.8 ? '#ffffff' : '#d6ecff';
        ctx.fillRect(px(p.x - Math.sin(p.a) * s.off), px(p.y + Math.cos(p.a) * s.off), b > 0.8 ? 3 : 2, 1);
      }
      // Butterflies over the flowers of Pollen Path.
      for (const f of flies) {
        const fx = art.flowers.x + Math.sin(t * 0.7 + f.ph) * 34 + Math.sin(t * 2.1 + f.ph * 2) * 6, fy = art.flowers.y + Math.cos(t * 0.9 + f.ph) * 10 - 4;
        ctx.fillStyle = f.col; const open = Math.sin(t * 18 + f.ph) > 0;
        ctx.fillRect(px(fx - (open ? 2 : 1)), px(fy), open ? 4 : 2, 2);
      }

      // Pokémon come and go.
      if ((nextMon -= dt) <= 0) { if (mons.length < 3) spawnMon(); nextMon = 4 + rnd() * 6; }
      for (const m of mons) stepMon(m, dt);
      for (let i = mons.length - 1; i >= 0; i--) if (mons[i].gone) mons.splice(i, 1);

      // Trees and walkers, sorted by their feet.
      const items = art.trees.map(tr => ({ y: tr.y, tr }));
      for (const m of mons) if (!m.fly) items.push({ y: m.y, m });
      items.sort((a, b) => a.y - b.y);
      for (const it of items) it.tr ? drawTree(it.tr) : drawMon(it.m);

      // The Shade over its grove: a slow pulse and drifting wisps.
      const B = art.P[5], pulse = 0.55 + 0.1 * Math.sin(t * 1.4);
      const g = ctx.createRadialGradient(B.x, B.y, 4, B.x, B.y, 115);
      g.addColorStop(0, `rgba(60,20,100,${pulse})`); g.addColorStop(1, 'rgba(60,20,100,0)');
      ctx.fillStyle = g; ctx.fillRect(B.x - 120, B.y - 120, 240, 240);
      for (let i = 0; i < 5; i++) {
        const k = (t * 0.18 + i / 5) % 1;
        ctx.fillStyle = `rgba(90,40,140,${0.13 * Math.sin(k * Math.PI)})`;
        ctx.beginPath(); ctx.arc(B.x + Math.sin(t * 0.5 + i * 2) * 50, B.y + 30 - k * 70, 10 + k * 16, 0, 6.2832); ctx.fill();
      }

      // Flyers above everything on the ground.
      for (const m of mons) if (m.fly) drawMon(m);

      // Leaves tumble with the wind.
      for (let i = leaves.length - 1; i >= 0; i--) {
        const l = leaves[i]; l.t += dt;
        if (l.t > l.life || l.x > W + 10) { leaves.splice(i, 1); continue; }
        l.x += (10 + breeze() * 14 + gustAt(l.x) * 60) * dt;
        l.y += (l.vy * 0.5 + Math.sin(l.t * 3 + l.ph) * 9) * dt;
        ctx.globalAlpha = Math.min(1, (l.life - l.t) / 1);
        ctx.fillStyle = l.col;
        const flip = Math.sin(l.t * 7 + l.ph);
        ctx.fillRect(px(l.x), px(l.y), flip > 0.3 ? 3 : 2, flip < -0.3 ? 1 : 2);
        ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(px(l.x), px(l.y) + 2, flip > 0.3 ? 3 : 2, 1);
      }
      ctx.globalAlpha = 1;
      // Gust leaves, straight from the front of the gust.
      if (gust && rnd() < dt * 6) { const tr = pick(art.trees); if (!tr.dead && Math.abs(tr.x - gust.x) < 120) addLeaf(tr.x, tr.y - tr.r[3] * 0.6); }

      // Wind streaks: thin curling lines that grow and fade.
      ctx.lineWidth = 1; ctx.lineCap = 'round';
      for (let i = streaks.length - 1; i >= 0; i--) {
        const s = streaks[i]; s.t += dt; s.x += 95 * dt;
        if (s.t > s.life) { streaks.splice(i, 1); continue; }
        const k = s.t / s.life, len = s.len * Math.sin(k * Math.PI);
        ctx.strokeStyle = `rgba(255,255,255,${0.55 * Math.sin(k * Math.PI)})`;
        ctx.beginPath();
        for (let j = 0; j <= 10; j++) { const xx = s.x - len + len * j / 10, yy = s.y + Math.sin(j * 0.6 + s.ph + t * 4) * 2; j ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); }
        ctx.stroke();
      }

      // Cloud shadows drift across.
      for (const c of clouds) {
        c.x += (6 + breeze() * 4) * dt;
        if (c.x - c.r * 1.6 > W) { c.x = -c.r * 1.6; c.y = 30 + rnd() * 280; }
        ctx.fillStyle = 'rgba(10,30,40,.07)';
        ctx.beginPath(); ctx.ellipse(c.x, c.y, c.r * 1.5, c.r * 0.7, 0, 0, 6.2832); ctx.ellipse(c.x + c.r * 0.7, c.y - c.r * 0.3, c.r, c.r * 0.55, 0, 0, 6.2832); ctx.fill();
      }
    }
    requestAnimationFrame(frame);
  }

  return { start };
})();

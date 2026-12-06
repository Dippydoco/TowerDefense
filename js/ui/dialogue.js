/* ============ dialogue.js — Professor Ryan talking, visual-novel style ============
 *   G.Dialogue.scene(lines, opts) → Promise   full-screen talk: big portrait, speech bubble, typewriter text.
 *                                             Click / Space / Enter: finish the line, then the next. Esc: skip.
 *   G.Dialogue.hint(line) / clearHint()       a small bubble at the top of the screen while you play
 *   G.Dialogue.blocking()                     true while a scene is open (the level waits)
 * Lines and markup: see js/data/tutorial.js. Pointing: opts.where(name) → { x, y } screen position, or null.
 * Art: the Mad Professor pack by Ian Skelskey (assets/professor), shown as Professor Ryan.
 */
G.Dialogue = (() => {
  const ui = () => document.getElementById('ui');
  const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids) if (k != null) e.append(k); return e; };

  // ---------------- the professor's poses ----------------
  const POSES = {
    idle:  { src: 'assets/professor/mad-professor-cutscene-idle-sheet.png', w: 128, h: 128, frames: 4, ms: [900, 180, 180, 180], figure: 122 },
    stand: { src: 'assets/professor/mad-professor-battle-1.png', w: 80, h: 80, frames: 1, figure: 79 },
    ball:  { src: 'assets/professor/mad-professor-battle-2.png', w: 80, h: 80, frames: 1, figure: 79 }
  };
  const imgs = {};
  for (const [k, p] of Object.entries(POSES)) imgs[k] = G.Assets.img(p.src);

  /** A canvas showing the professor in a pose, about `height` CSS px tall, in whole-pixel steps (stays sharp). */
  function portrait(height) {
    const c = el('canvas', 'prof'), x = c.getContext('2d');
    let pose = 'idle', frame = 0, t0 = performance.now(), raf = 0, k = 1;
    function size() {
      const P = POSES[pose];
      k = Math.max(1, Math.round(height / P.figure));
      c.width = P.w * k; c.height = P.h * k;
      c.style.width = c.width + 'px'; c.style.height = c.height + 'px';
    }
    function draw(now) {
      raf = c.isConnected || !raf ? requestAnimationFrame(draw) : 0;
      const P = POSES[pose], im = imgs[pose];
      if (!im.complete || !im.naturalWidth) return;
      if (P.frames > 1) {
        let t = (now - t0) % P.ms.reduce((a, b) => a + b, 0); frame = 0;
        while (t > P.ms[frame]) t -= P.ms[frame++];
      } else frame = 0;
      x.imageSmoothingEnabled = false;
      x.clearRect(0, 0, c.width, c.height);
      x.drawImage(im, frame * P.w, 0, P.w, P.h, 0, 0, P.w * k, P.h * k);
    }
    c.setPose = p => { if (!POSES[p] || p === pose) return; pose = p; size(); c.classList.remove('swap'); void c.offsetWidth; c.classList.add('swap'); };
    size(); raf = requestAnimationFrame(draw);
    return c;
  }

  // ---------------- text: *gold* and {name}, typed out ----------------
  function parse(text) {
    const name = (G.Save.data && G.Save.data.trainer.name) || 'Trainer';
    const s = text.replace(/\{name\}/g, name), out = [];
    let gold = false;
    for (const part of s.split('*')) { if (part) out.push({ s: part, gold }); gold = !gold; }
    return out;
  }
  /** Types `text` into `box`; returns { done(), finished }. onEnd when it's fully shown. */
  function typer(box, text, onEnd, cps = 52) {
    box.replaceChildren();
    const runs = parse(text).map(r => { const sp = el('span', r.gold ? 'hl' : ''); box.append(sp); return { r, sp, n: 0 }; });
    const total = runs.reduce((a, r) => a + r.r.s.length, 0);
    let shown = 0, timer = 0, finished = false;
    const render = () => { let left = shown; for (const r of runs) { const n = Math.max(0, Math.min(r.r.s.length, left)); r.sp.textContent = r.r.s.slice(0, n); left -= n; } };
    const tick = () => {
      shown = Math.min(total, shown + 1);
      render();
      if (shown >= total) return end();
      const ch = (() => { let left = shown; for (const r of runs) { if (left <= r.r.s.length) return r.r.s[left - 1]; left -= r.r.s.length; } })();
      timer = setTimeout(tick, /[.!?]/.test(ch) ? 260 : /[,:;]/.test(ch) ? 120 : 1000 / cps);
    };
    function end() { clearTimeout(timer); shown = total; render(); if (!finished) { finished = true; onEnd && onEnd(); } }
    timer = setTimeout(tick, 120);
    return { done: end, get finished() { return finished; }, stop() { clearTimeout(timer); } };
  }

  // ---------------- pointer: a bouncing arrow at a screen position ----------------
  function pointer() {
    const p = el('div', 'tut-pointer', el('div', 'tut-ring'), el('div', 'tut-arrow'));
    p.hidden = true;
    return p;
  }
  function placePointer(p, pos) {
    if (!pos) { p.hidden = true; return; }
    p.hidden = false;
    p.style.left = pos.x + 'px'; p.style.top = pos.y + 'px';
    p.classList.toggle('below', pos.y < 140);             // near the top: point up from below
    p.classList.toggle('no-ring', !!pos.noRing);
    if (pos.r) p.style.setProperty('--r', pos.r + 'px');
  }

  // ---------------- scenes ----------------
  let open = null;
  function scene(lines, opts = {}) {
    if (open) open.close(true);
    return new Promise(resolve => {
      const H = Math.min(innerHeight * 0.62, 520);
      const prof = portrait(H);
      const textBox = el('div', 'vn-text'), next = el('div', 'vn-next', '▼');
      const nameTag = el('div', 'vn-name', G.TUTORIAL.name);
      const extra = el('div', 'vn-extra');
      const bubble = el('div', 'vn-bubble', nameTag, textBox, extra, next);
      const skip = el('button', 'vn-skip', 'Skip ▸▸');
      const ptr = pointer();
      const root = el('div', 'vn' + (opts.dim === false ? ' clear' : ''), el('div', 'vn-shade'), ptr, el('div', 'vn-stage', el('div', 'vn-prof', prof), bubble), skip);
      ui().append(root);
      let i = -1, typing = null, closed = false, raf = 0;
      const follow = () => { if (closed) return; raf = requestAnimationFrame(follow); const L = lines[i]; placePointer(ptr, L && L.point && opts.where ? opts.where(L.point) : null); };
      function show(n) {
        i = n;
        const L = typeof lines[i] === 'string' ? { text: lines[i] } : lines[i];
        lines[i] = L;
        prof.setPose(L.pose || 'idle');
        bubble.classList.remove('shout', 'pop'); void bubble.offsetWidth; bubble.classList.add('pop'); if (L.shout) bubble.classList.add('shout');
        root.classList.add('talking'); next.hidden = true; extra.replaceChildren();
        typing = typer(textBox, L.text, () => {
          root.classList.remove('talking');
          if (L.ask === 'name') {
            const inp = el('input', 'vn-input'); inp.maxLength = 12; inp.placeholder = 'Your name'; inp.value = G.Save.data.trainer.name === 'Trainer' ? '' : G.Save.data.trainer.name;
            const ok = el('button', 'btn gold small', 'OK');
            const submit = () => { const v = inp.value.trim(); if (!v) { inp.focus(); return; } G.Save.data.trainer.name = v.slice(0, 12); G.Save.save(); advance(true); };
            ok.onclick = e => { e.stopPropagation(); submit(); };
            inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') submit(); };
            inp.onpointerdown = e => e.stopPropagation();
            ok.onpointerdown = e => e.stopPropagation();
            extra.append(inp, ok); setTimeout(() => inp.focus(), 30);
          } else next.hidden = false;
        });
      }
      function advance(force) {
        if (closed) return;
        if (typing && !typing.finished) return typing.done();
        if (lines[i].ask && !force) return;
        if (i + 1 < lines.length) show(i + 1); else close();
      }
      function close(silent) {
        if (closed) return; closed = true;
        cancelAnimationFrame(raf); typing && typing.stop();
        removeEventListener('keydown', key, true);
        root.classList.add('out'); setTimeout(() => root.remove(), 260);
        if (open === api) open = null;
        if (!silent) resolve();
      }
      function key(e) {
        if (document.activeElement && document.activeElement.classList.contains('vn-input')) return;
        if (['Space', 'Enter', 'KeyE', 'NumpadEnter'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); advance(); }
        else if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); if (!lines.some(l => l && l.ask) || i >= lines.findIndex(l => l && l.ask)) close(); }
      }
      root.addEventListener('pointerdown', e => { if (e.target === skip) return; advance(); });
      skip.onclick = e => { e.stopPropagation(); const ask = lines.findIndex(l => l && l.ask); if (ask > i) show(ask); else close(); };
      addEventListener('keydown', key, true);
      const api = { close };
      open = api;
      show(0); follow();
    });
  }

  // ---------------- hints (while playing) ----------------
  let hintEl = null, hintPtr = null, hintKey = null, hintTyper = null, hintRaf = 0, hintWhere = null;
  function hint(key, text, point, where) {
    if (hintKey === key) return;
    clearHint(true);
    hintKey = key; hintWhere = where;
    const bust = portrait(244); bust.classList.add('bust');
    const textBox = el('div', 'hint-text');
    hintEl = el('div', 'tut-hint', el('div', 'hint-face', bust), el('div', 'hint-body', el('div', 'hint-name', G.TUTORIAL.name), textBox));
    hintPtr = pointer(); hintPtr.classList.add('hint-ptr');
    ui().append(hintPtr, hintEl);
    hintTyper = typer(textBox, text, null, 70);
    const follow = () => { if (!hintEl) return; hintRaf = requestAnimationFrame(follow); placePointer(hintPtr, point && hintWhere ? hintWhere(point) : null); placeHint(); };
    follow();
  }
  function placeHint() {
    const c = document.getElementById('game'); if (!c || !hintEl) return;
    const r = c.getBoundingClientRect(), z = parseFloat(ui().style.zoom) || 1;
    hintEl.style.top = (r.top + r.height * 34 / 360) / z + 'px';
  }
  /** Removes the hint; done: true shows a quick tick first. */
  function clearHint(now, done) {
    cancelAnimationFrame(hintRaf); hintTyper && hintTyper.stop();
    const e = hintEl, p = hintPtr;
    hintEl = hintPtr = null; hintKey = null;
    if (p) p.remove();
    if (!e) return;
    if (now) { e.remove(); return; }
    if (done) e.classList.add('done');
    e.classList.add('out'); setTimeout(() => e.remove(), done ? 700 : 250);
  }

  return { scene, hint, clearHint, blocking: () => !!open, get hintKey() { return hintKey; } };
})();

/* ============ engine.js — canvas, game loop and input ============
 * - The game is drawn at a fixed size (W x H, pixel art) and scaled up by whole steps to fit the window.
 * - The loop runs the game in fixed steps of STEP seconds (steady physics whatever the frame rate), then draws.
 * - Input: G.Input.mouse (in game pixels), G.Input.down(code) for held keys, G.Input.hit(code) for keys pressed
 *   since the last step, and clicks queued for the game.
 *
 * The game itself plugs in through G.Engine.run({ update(dt), draw(ctx) }).
 */
G.W = 640;                  // game size in pixels (scaled up to the window)
G.H = 360;

G.Engine = (() => {
  const STEP = 1 / 60;
  let canvas, ctx, scale = 1, game = null, last = 0, acc = 0;

  function fit() {
    const k = Math.min(innerWidth / G.W, innerHeight / G.H);
    scale = k >= 1 ? Math.floor(k) : k;              // whole steps keep the pixels sharp
    canvas.style.width = G.W * scale + 'px';
    canvas.style.height = G.H * scale + 'px';
  }

  function frame(now) {
    const dt = Math.min(0.25, (now - last) / 1000);  // (after a hidden tab, don't run minutes of catch-up)
    last = now;
    acc += dt;
    while (acc >= STEP) { game.update(STEP); G.Input.endStep(); acc -= STEP; }
    ctx.clearRect(0, 0, G.W, G.H);
    game.draw(ctx);
    requestAnimationFrame(frame);
  }

  function run(g) {
    game = g;
    canvas = document.getElementById('game');
    canvas.width = G.W; canvas.height = G.H;
    ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    addEventListener('resize', fit);
    fit();
    G.Input.attach(canvas, () => scale);
    last = performance.now();
    requestAnimationFrame(frame);
  }

  return { run, get ctx() { return ctx; } };
})();

G.Input = (() => {
  const keys = new Set();
  let hits = new Set();     // keys pressed since the last step (a tap shorter than a step still counts)
  const mouse = { x: -1, y: -1, down: false };
  let clicks = [];          // clicks since the last step: [{ x, y }]

  function attach(canvas, scaleOf) {
    const at = e => {
      const r = canvas.getBoundingClientRect(), k = scaleOf();
      mouse.x = (e.clientX - r.left) / k;
      mouse.y = (e.clientY - r.top) / k;
    };
    canvas.addEventListener('pointermove', at);
    canvas.addEventListener('pointerdown', e => { at(e); mouse.down = true; clicks.push({ x: mouse.x, y: mouse.y }); });
    addEventListener('pointerup', () => { mouse.down = false; });
    addEventListener('keydown', e => { if (!e.repeat) hits.add(e.code); keys.add(e.code); });
    addEventListener('keyup', e => keys.delete(e.code));
    addEventListener('blur', () => keys.clear());
  }

  return {
    attach, mouse,
    down: code => keys.has(code),
    /** Was this key pressed since the last step? */
    hit: code => hits.has(code),
    /** The clicks since the last step (the game reads them in update). */
    get clicks() { return clicks; },
    endStep() { clicks = []; hits = new Set(); }
  };
})();

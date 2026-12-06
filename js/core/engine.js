/* ============ engine.js — canvas, game loop and input ============
 * - The game is laid out in W x H game pixels and scaled to fill the window (keeping 16:9; the margins show grass).
 *   The canvas itself has the screen's REAL resolution: K device pixels per game pixel (display scaling like 125% is
 *   accounted for), and every frame is drawn with that transform. Text is drawn at full resolution (G.Engine.font
 *   gives sizes that fall on the pixel fonts' grid, so it's never blurry).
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
  let canvas, ctx, K = 1, game = null, last = 0, acc = 0;

  function fit() {
    const dpr = devicePixelRatio || 1;
    // Fill the window (not only whole steps: those left wide black borders on many screens).
    K = Math.max(0.5, Math.min(innerWidth * dpr / G.W, innerHeight * dpr / G.H));
    canvas.width = Math.round(G.W * K); canvas.height = Math.round(G.H * K);
    canvas.style.width = canvas.width / dpr + 'px';
    canvas.style.height = canvas.height / dpr + 'px';
  }

  /**
   * A canvas font that's sharp: `size` is the wanted size in game pixels; it's snapped so that on screen it's a whole
   * multiple of the font's grid (m6x11: 16 px, used for weight 600+; Pixeloid Sans: 9 px, weight 400).
   */
  function font(size, weight = 700) {
    const grid = weight >= 600 ? 16 : 9;
    const n = Math.max(1, Math.round(size * K / grid));
    return `${weight >= 600 ? 700 : 400} ${n * grid / K}px m6x11, sans-serif`;
  }
  /** Rounds a game coordinate to a whole screen pixel (so text and lines don't land between pixels). */
  const snap = v => Math.round(v * K) / K;

  function frame(now) {
    const dt = Math.min(0.25, (now - last) / 1000);  // (after a hidden tab, don't run minutes of catch-up)
    last = now;
    acc += dt;
    while (acc >= STEP) { game.update(STEP); G.Input.endStep(); acc -= STEP; }
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, G.W, G.H);
    game.draw(ctx);
    requestAnimationFrame(frame);
  }

  function run(g) {
    game = g;
    canvas = document.getElementById('game');
    ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    addEventListener('resize', fit);
    fit();
    G.Input.attach(canvas);
    last = performance.now();
    requestAnimationFrame(frame);
  }

  return { run, font, snap, get ctx() { return ctx; }, get K() { return K; } };
})();

G.Input = (() => {
  const keys = new Set();
  let hits = new Set();     // keys pressed since the last step (a tap shorter than a step still counts)
  const mouse = { x: -1, y: -1, down: false };
  let clicks = [];          // clicks since the last step: [{ x, y }]

  function attach(canvas) {
    const at = e => {
      const r = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) * G.W / r.width;
      mouse.y = (e.clientY - r.top) * G.H / r.height;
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

/* ============ main.js — the game ============
 * For now: a title screen that shows who's signed in, with a button back to the hub.
 * The tower defence game itself gets built here (and in new files under js/) from GDD.md.
 */
(() => {
  const FONT = '"m6x11", "Segoe UI", sans-serif';
  let t = 0;
  let who = null;

  const backBtn = { x: 8, y: 8, w: 92, h: 18, label: '< All games' };
  const inside = (b, p) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

  function update(dt) {
    t += dt;
    for (const c of G.Input.clicks) {
      if (inside(backBtn, c)) location.href = '/';
    }
  }

  function text(ctx, s, x, y, size, colour, weight = 400, align = 'center') {
    ctx.font = weight + ' ' + size + 'px ' + FONT;
    ctx.textAlign = align; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillText(s, x, y + 2);
    ctx.fillStyle = colour; ctx.fillText(s, x, y);
  }

  function draw(ctx) {
    // Background: a grid that drifts slowly.
    ctx.fillStyle = '#0f2a24'; ctx.fillRect(0, 0, G.W, G.H);
    ctx.strokeStyle = 'rgba(255,255,255,.05)'; ctx.lineWidth = 1;
    const off = (t * 6) % 16;
    ctx.beginPath();
    for (let x = -16 + off; x < G.W; x += 16) { ctx.moveTo(Math.round(x) + 0.5, 0); ctx.lineTo(Math.round(x) + 0.5, G.H); }
    for (let y = -16 + off; y < G.H; y += 16) { ctx.moveTo(0, Math.round(y) + 0.5); ctx.lineTo(G.W, Math.round(y) + 0.5); }
    ctx.stroke();

    text(ctx, 'Tower Defense', G.W / 2, 96, 32, '#5fe0b0', 700);
    text(ctx, 'Coming soon', G.W / 2, 128, 16, '#cfeee3');
    text(ctx, who ? 'Signed in as ' + who.name : 'Not signed in', G.W / 2, 220, 10, who ? '#ffffff' : '#8fb5a8');

    // Back to the hub.
    const hover = inside(backBtn, G.Input.mouse);
    ctx.fillStyle = hover ? '#5fe0b0' : 'rgba(255,255,255,.12)';
    ctx.fillRect(backBtn.x, backBtn.y, backBtn.w, backBtn.h);
    text(ctx, backBtn.label, backBtn.x + backBtn.w / 2, backBtn.y + backBtn.h / 2 + 1, 10, hover ? '#0f2a24' : '#ffffff', 700);
  }

  G.Account.onChange(u => { who = u; });
  G.Account.start();
  // (a canvas only loads a font once it's used: load both weights first, or the first frames draw in a fallback)
  Promise.all([document.fonts.load('400 10px m6x11'), document.fonts.load('700 10px m6x11')])
    .catch(() => {}).then(() => G.Engine.run({ update, draw }));
})();

/* ============ main.js — starts the game ============
 * Loads the save, starts the shared sign-in, waits for the fonts, then runs the engine: while a level is being
 * played the canvas shows it (G.Play); otherwise the HTML menus (G.UI) are on screen and the canvas is hidden.
 */
(() => {
  G.Save.load();
  G.Account.start();
  Promise.all([document.fonts.load('400 10px m6x11'), document.fonts.load('700 10px m6x11')]).catch(() => {}).then(() => {
    G.Engine.run({
      update() { if (G.Play.active()) G.Play.update(); },
      draw(ctx) { if (G.Play.active()) G.Play.draw(ctx); }
    });
    G.UI.title();
  });
  // Sharp text with display scaling (125%, 150%...): one CSS pixel is then a fraction of a screen pixel, so no font
  // size lands on the pixel fonts' grid. Zooming the menus by round(dpr) / dpr makes one menu pixel a whole number of
  // screen pixels again (the canvas handles this itself in engine.js).
  function crisp() {
    const dpr = devicePixelRatio || 1, z = Math.max(1, Math.round(dpr)) / dpr;
    for (const el of [document.getElementById('ui'), document.getElementById('version')]) if (el) el.style.zoom = z === 1 ? '' : z;
  }
  addEventListener('resize', crisp);

  // Version and when it was updated, in the bottom-right corner (from the newest changelog entry).
  const last = G.CHANGELOG[0];
  if (last) {
    const el = document.createElement('div');
    el.id = 'version';
    const t = new Date(last.at || last.d);
    el.textContent = 'v' + (last.v || '?') + ' · updated ' + t.toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    el.title = last.title;
    document.body.append(el);
  }
  crisp();
  // Don't let the page scroll or the browser's menu appear while playing.
  addEventListener('keydown', e => { if (G.Play.active() && ['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); });
  document.getElementById('game').addEventListener('contextmenu', e => e.preventDefault());
})();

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
  // Don't let the page scroll or the browser's menu appear while playing.
  addEventListener('keydown', e => { if (G.Play.active() && ['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); });
  document.getElementById('game').addEventListener('contextmenu', e => e.preventDefault());
})();

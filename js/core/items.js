/* ============ items.js — Pokémon item icons (balls, Potion, Repel…), from the PokéAPI sprites repo ============
 * Every icon is 24x24 with the item centred. Used both in the menus (<img>) and on the level canvas.
 */
G.Items = (() => {
  const NAMES = ['poke-ball', 'great-ball', 'ultra-ball', 'potion', 'repel', 'x-attack', 'lure', 'oran-berry', 'rare-candy', 'star-piece', 'town-map', 'tm-normal'];
  const imgs = {};
  for (const n of NAMES) { const i = new Image(); i.src = 'assets/items/' + n + '.png'; imgs[n] = i; }
  /** Ball kind (poke/great/ultra) or skill id → icon name. */
  const BALL = { poke: 'poke-ball', great: 'great-ball', ultra: 'ultra-ball' };
  const SKILL = { potion: 'potion', repel: 'repel', xattack: 'x-attack', lure: 'lure' };

  /** An <img> of the icon at `scale` x 24px (use whole numbers so it stays sharp). */
  function el(name, scale = 1, cls = '') {
    const i = document.createElement('img');
    i.src = 'assets/items/' + name + '.png'; i.alt = ''; i.draggable = false;
    i.className = 'item' + (cls ? ' ' + cls : ''); i.style.width = i.style.height = 24 * scale + 'px';
    return i;
  }
  /** Draws the icon centred on (cx, cy) in game pixels. */
  function draw(ctx, name, cx, cy, alpha = 1) {
    const i = imgs[name]; if (!i || !i.complete || !i.naturalWidth) return;
    const a = ctx.globalAlpha; ctx.globalAlpha = alpha;
    ctx.drawImage(i, Math.round(cx - 12), Math.round(cy - 12));
    ctx.globalAlpha = a;
  }
  return { el, draw, BALL, SKILL };
})();

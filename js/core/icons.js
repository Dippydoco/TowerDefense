/* ============ icons.js — small pixel icons for stats (damage, range, health…) ============
 * Each icon is drawn on a 9x9 grid below; a dark outline is added around the outside, so every icon is 11x11.
 * Use in menus with G.Icons.el(name, scale) (an <img>, scale 2 = 22px) and on the canvas with G.Icons.draw().
 * Letters are colours (see PAL), '.' is empty.
 */
G.Icons = (() => {
  const PAL = {
    w: '#ffffff', s: '#b8c6dc', k: '#5a6478', y: '#ffd23f', Y: '#ffb020', o: '#f07a24', r: '#e8463a', R: '#ff9a9a',
    b: '#8a5a30', c: '#7fe0ff', C: '#2a8fd0', g: '#7ae07a', G: '#2f9a4a', p: '#c9a2ff', P: '#7a4ad0', n: '#f4c27a', m: '#e070c0'
  };
  const OUT = '#0b1430';
  const ART = {
    dmg: [   // a sword
      '.......sw', '......sws', '.....sws.', '....sws..', '.y.sws...', '..yws....', '..bYy....', '.b...y...', 'b........'],
    rate: [  // a lightning bolt: attacks per second
      '.....yy..', '....yY...', '...yY....', '..yyyyy..', '....yY...', '...yY....', '..yY.....', '..y......', '.........'],
    range: [ // a target
      '..ccccc..', '.c.....c.', 'c..CCC..c', 'c.C...C.c', 'c.C.r.C.c', 'c.C...C.c', 'c..CCC..c', '.c.....c.', '..ccccc..'],
    blast: [ // a burst
      '....o....', '.o..o..o.', '..oyyyo..', '..yyyyy..', 'ooyywyyoo', '..yyyyy..', '..oyyyo..', '.o..o..o.', '....o....'],
    hp: [    // a heart
      '.........', '.rr...rr.', 'rRrr.rrrr', 'rRrrrrrrr', 'rrrrrrrrr', '.rrrrrrr.', '..rrrrr..', '...rrr...', '....r....'],
    blockers: [ // a little Pokémon-trainer figure
      '...nnn...', '...nnn...', '...nnn...', '.CCCCCCC.', '.C.CCC.C.', '.n.CCC.n.', '...CCC...', '...C.C...', '...k.k...'],
    def: [   // a steel shield
      '.sssssss.', '.swwwwws.', '.swsssss.', '.swsssss.', '.swsssss.', '..ssssk..', '..sssks..', '...sks...', '....k....'],
    spdef: [ // a purple shield with a star
      '.ppppppp.', '.pPPPPPp.', '.pPPwPPp.', '.pPwwwPp.', '.pPPwPPp.', '..pPPPp..', '..pPPPp..', '...pPp...', '....p....'],
    speed: [ // chevrons
      '.........', 'g...g....', 'gg..gg...', '.gg..gg..', '..gg..gg.', '.gg..gg..', 'gg..gg...', 'g...g....', '.........'],
    air: [   // a wing
      '.......ww', '.....wwws', '...wwwss.', '.wwwwss..', 'wwwwss...', '.wwss....', '..ss.....', '.........', '.........'],
    ground: [ // a rock
      '.........', '.........', '...kkk...', '..ksssk..', '.kssswsk.', '.kssssk..', 'kkssssskk', 'bbbbbbbbb', '.........'],
    detect: [ // an open eye
      '.........', '.........', '..ppppp..', '.pwwwwwp.', 'pwwPPPwwp', '.pwwPwwp.', '..ppppp..', '.........', '.........'],
    hidden: [ // an eye, crossed out
      '........r', '.......r.', '..pppprp.', '.pwwwwrp.', 'pwwPPrwwp', '.pwwrwwp.', '..prppp..', '.r.......', 'r........'],
    gold: [  // a coin
      '..ooooo..', '.oyyyyyo.', 'oyywwyyyo', 'oywyyyyyo', 'oyyyyyyyo', 'oyyyyyyYo', 'oyyyyyYYo', '.oyyyyyo.', '..ooooo..'],
    slow: [  // a snowflake
      '....c....', '.c..c..c.', '..c.c.c..', '...ccc...', 'ccccwcccc', '...ccc...', '..c.c.c..', '.c..c..c.', '....c....'],
    stun: [  // a spark
      '....y....', '....y....', '...yyy...', 'yyyywyyyy', '..yyyyy..', '...yyy...', '..yy.yy..', '.yy...yy.', '.........'],
    burn: [  // a flame
      '....r....', '...rr....', '...ryr...', '..ryyr.r.', '.rryyyrr.', '.ryywyyr.', '.ryywwyr.', '.rryyyrr.', '..rrrrr..'],
    sleep: [ // Zz
      'cccccc...', '....cc...', '...cc....', '..cc.....', 'cccccc...', '....wwww.', '.....ww..', '....ww...', '....wwww.'],
    heal: [  // a plus
      '...GGG...', '...GgG...', '...GgG...', 'GGGGgGGGG', 'Ggggggggg', 'GGGGgGGGG', '...GgG...', '...GgG...', '...GGG...'],
    chain: [ // forked lightning
      '..y...y..', '..yy.yy..', '...yyy...', '...yY....', '..yyyyy..', '....yY...', '...yY....', '...y.....', '.........'],
    multi: [ // two arrows
      '.....w...', '.....ww..', 'ssssswww.', '.....ww..', '.....w...', '..w......', '..ww.....', 'swwww....', '..ww.....'],
    back: [  // an arrow back
      '...p.....', '..pp.....', '.ppppppp.', 'pppppppp.', '.ppppppp.', '..pp.....', '...p.....', '.........', '.........'],
    crit: [  // a star
      '....y....', '....y....', '...yyy...', 'yyyyYyyyy', '.yyyYyyy.', '..yyyyy..', '..yy.yy..', '.yy...yy.', '.y.....y.'],
    lives: [ // a broken heart
      '.........', '.rr...rr.', 'rRrr.rrrr', 'rRrr.rrrr', 'rrr.rrrrr', '.rrr.rrr.', '..rr.rr..', '...r.r...', '....r....'],
    boss: [  // a crown
      '.........', 'y...y...y', 'yy.yyy.yy', 'yyyyyyyyy', 'yyrryrryy', 'yyyyyyyyy', 'YYYYYYYYY', '.........', '.........'],
    chase: [ // a fist
      '.........', '.nnnnnn..', 'nnnnnnnn.', 'nbnbnbnn.', 'nnnnnnnnn', 'nnnnnnnnn', '.nnnnnnn.', '..nnnnn..', '.........'],
    evolve: [ // a rising arrow
      '....g....', '...ggg...', '..ggggg..', '.ggggggg.', '...ggg...', '...ggg...', '...ggg...', '...ggg...', '.........'],
    time: [  // a clock
      '..sssss..', '.swwwwws.', 'swwwkwwws', 'swwwkwwws', 'swwwkkkws', 'swwwwwwws', 'swwwwwwws', '.swwwwws.', '..sssss..'],
    star: [  // a gold star (research)
      '....y....', '...yyy...', '...yYy...', 'yyyyYyyyy', '.yyYYYyy.', '..yYYYy..', '..yy.yy..', '.yy...yy.', '.y.....y.']
  };

  const canv = {}, url = {};
  function build(name) {
    if (canv[name]) return canv[name];
    const a = ART[name]; if (!a) return null;
    const N = 11, c = document.createElement('canvas'); c.width = c.height = N;
    const x = c.getContext('2d');
    const at = (i, j) => i >= 0 && j >= 0 && i < 9 && j < 9 && a[j][i] !== '.';
    // Outline: empty cells next to a filled one, but only those reachable from the outside (holes stay clear).
    const outside = new Set(), q = [[-1, -1]];
    const key = (i, j) => i + ',' + j;
    outside.add(key(-1, -1));
    while (q.length) {
      const [i, j] = q.pop();
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ni = i + di, nj = j + dj;
        if (ni < -1 || nj < -1 || ni > 9 || nj > 9 || outside.has(key(ni, nj)) || at(ni, nj)) continue;
        outside.add(key(ni, nj)); q.push([ni, nj]);
      }
    }
    x.fillStyle = OUT;
    for (let j = -1; j <= 9; j++) for (let i = -1; i <= 9; i++) {
      if (at(i, j) || !outside.has(key(i, j))) continue;
      let near = false;
      for (let dj = -1; dj <= 1 && !near; dj++) for (let di = -1; di <= 1; di++) if (at(i + di, j + dj)) { near = true; break; }
      if (near) x.fillRect(i + 1, j + 1, 1, 1);
    }
    for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const ch = a[j][i]; if (ch !== '.') { x.fillStyle = PAL[ch]; x.fillRect(i + 1, j + 1, 1, 1); } }
    canv[name] = c; url[name] = c.toDataURL();
    return c;
  }

  /** Any small pixel picture from rows of letters and a palette, with the same dark outline: a data URL. */
  const painted = {};
  function paint(key, rows, pal) {
    if (painted[key]) return painted[key];
    const W = rows[0].length, H = rows.length, c = document.createElement('canvas'); c.width = W + 2; c.height = H + 2;
    const x = c.getContext('2d'), at = (i, j) => i >= 0 && j >= 0 && i < W && j < H && rows[j][i] !== '.';
    x.fillStyle = OUT;
    for (let j = -1; j <= H; j++) for (let i = -1; i <= W; i++) {
      if (at(i, j)) continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => at(i + a, j + b))) x.fillRect(i + 1, j + 1, 1, 1);
    }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const ch = rows[j][i]; if (ch !== '.') { x.fillStyle = pal[ch]; x.fillRect(i + 1, j + 1, 1, 1); } }
    return (painted[key] = c.toDataURL());
  }

  /** An <img> of the icon, `scale` × 11 px. */
  function el(name, scale = 2, title) {
    build(name);
    const i = document.createElement('img');
    i.src = url[name] || ''; i.alt = ''; i.draggable = false; i.className = 'ico';
    i.style.width = i.style.height = 11 * scale + 'px';
    if (title) i.title = title;
    return i;
  }
  /** Draws the icon with its top-left at (x, y) on a canvas, 11 game pixels square. */
  function draw(ctx, name, x, y, k = 1) {
    const c = build(name); if (!c) return;
    ctx.drawImage(c, Math.round(x), Math.round(y), 11 * k, 11 * k);
  }
  return { el, draw, paint, names: Object.keys(ART) };
})();

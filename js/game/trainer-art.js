/* ============ trainer-art.js — the trainer, from the Gen 4 customisation kit ============
 * Art: "Trainer battlers - Character Customization Resources (Gen 4)" by Coffee Cup / Poltergeist (credits in
 * Settings and CREDITS-sprites.md), imported by tools/import_trainer_kit.py into assets/trainer/.
 *
 * A look is { g: 'm'|'f', skin, hair, hairC, top, topC, bottom, bottomC, hat, hatC, bag, bagC } (style and colour
 * ids from G.TRAINER_KIT; hat and bag can be null). Its layers (body, bottom, top, bag, hair, hat) are stacked once
 * into one sheet per look and mode ('walk' standing still, 'run' moving) and cached.
 * Sheets: 4 rows (down, left, right, up) x 4 frames of K.cell px; the feet sit on row K.feet of a cell.
 */
G.TrainerArt = (() => {
  const K = () => G.TRAINER_KIT;
  const imgs = new Map();            // url → { img, ready, failed }
  const sheets = new Map();          // mode + look key → canvas (once every layer has loaded)
  const ROW = [0, 3, 1, 2];          // face 0 down, 1 up, 2 left, 3 right → sheet row

  /** Swatch colours for the kit's colour names (menus only). */
  const CSS = { black: '#2b2b33', blue: '#3a6fd8', green: '#3aa05a', pink: '#f08cb4', red: '#d8463a', aqua: '#4fd0d0',
    beige: '#d8c49a', navy: '#24386b', grey: '#8c8c9a', wine: '#7a2a3a', brown: '#7a4a2a', 'light-blue': '#8cc4f0',
    yellow: '#f0d040', purple: '#8a4ac0', white: '#eeeeee', orange: '#f08a30', cyan: '#40d0f0', ginger: '#d86a2a',
    blond: '#f0d890', blonde: '#f0d890', violet: '#a070e0', gold: '#e0b030', silver: '#c0c8d0', magenta: '#d040a0',
    pale: '#f6dcc4', light: '#eec39a', medium: '#c98e5e', dark: '#7e4f33' };

  const DEFAULT = { g: 'm', skin: 'light', hair: 'boy-1', hairC: 'brown', top: 't-shirt', topC: 'red', bottom: 'jeans', bottomC: 'navy',
                    hat: 'youngster-hat', hatC: 'blue', bag: 'rucksack', bagC: 'red' };

  /** Fixes a look so every part exists in the kit (old saves, or a style that isn't for this gender). */
  function valid(look) {
    const k = K(), out = { ...DEFAULT, ...(look && typeof look.hair === 'string' ? look : {}) };
    if (!k.bases[out.g]) out.g = 'm';
    if (!k.bases[out.g][out.skin]) out.skin = Object.keys(k.bases[out.g])[0];
    for (const part of ['hair', 'top', 'bottom', 'hat', 'bag']) {
      const styles = k.parts[part], cKey = part + 'C';
      if (out[part] == null && (part === 'hat' || part === 'bag')) continue;
      if (!styles[out[part]] || (styles[out[part]].g && styles[out[part]].g !== out.g)) out[part] = DEFAULT[part] in styles ? DEFAULT[part] : Object.keys(styles)[0];
      const cols = Object.keys(styles[out[part]].colours);
      if (!cols.includes(out[cKey])) out[cKey] = cols[0];
    }
    return out;
  }

  function urls(look, mode) {
    const L = valid(look), base = `assets/trainer/${mode}/`;
    const u = [base + `base/${L.g}/${L.skin}.png`, base + `bottom/${L.bottom}/${L.bottomC}.png`, base + `top/${L.top}/${L.topC}.png`];
    if (L.bag) u.push(base + `bag/${L.bag}/${L.bagC}.png`);
    u.push(base + `hair/${L.hair}/${L.hairC}.png`);
    if (L.hat) u.push(base + `hat/${L.hat}/${L.hatC}.png`);
    return u;
  }
  function img(url) {
    let i = imgs.get(url);
    if (!i) { i = { img: new Image(), ready: false, failed: false }; i.img.onload = () => { i.ready = true; }; i.img.onerror = () => { i.failed = true; }; i.img.src = url; imgs.set(url, i); }
    return i;
  }
  /** The stacked sheet for a look and mode, or null while its layers load. */
  function sheet(look, mode) {
    const us = urls(look, mode), key = us.join('|');
    let c = sheets.get(key);
    if (c) return c;
    const parts = us.map(img);
    if (!parts.every(p => p.ready || p.failed)) return null;
    c = document.createElement('canvas');
    c.width = parts[0].img.width || K().cell * 4; c.height = parts[0].img.height || K().cell * 4;
    const x = c.getContext('2d');
    for (const p of parts) if (p.ready) x.drawImage(p.img, 0, 0);
    sheets.set(key, c);
    return c;
  }
  /** Resolves when both sheets of a look are ready (or after a few seconds). */
  function ready(look) {
    return new Promise(res => {
      const t0 = performance.now();
      (function check() {
        if ((sheet(look, 'walk') && sheet(look, 'run')) || performance.now() - t0 > 5000) return res();
        setTimeout(check, 50);
      })();
    });
  }

  /** Feet at (x, y). opts: { face, frame (0..3), moving, down (knocked down), alpha } */
  function draw(ctx, x, y, look, opts = {}) {
    const k = K(), c = k.cell, face = opts.face || 0;
    ctx.save();
    if (opts.alpha != null) ctx.globalAlpha *= opts.alpha;
    ctx.fillStyle = 'rgba(0,0,0,.28)';
    ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y), 6, 2.2, 0, 0, 6.2832); ctx.fill();
    const s = sheet(look, opts.moving ? 'run' : 'walk') || sheet(look, 'walk');
    if (!s) { ctx.restore(); return; }
    const col = opts.moving ? (opts.frame || 0) % 4 : 0, row = ROW[face] || 0;
    if (opts.down) {                                   // knocked down: lying on their side
      ctx.translate(Math.round(x), Math.round(y - 3));
      ctx.rotate(-Math.PI / 2);
      ctx.drawImage(s, 0, 0, c, c, -k.feet + 2, -c / 2, c, c);
    } else {
      ctx.drawImage(s, col * c, row * c, c, c, Math.round(x - c / 2), Math.round(y - k.feet), c, c);
    }
    ctx.restore();
  }

  /** A canvas with a big still picture of a look (menus); it fills in once the layers load. */
  function preview(look, scale = 5, face = 0) {
    const k = K(), c = k.cell, h = k.feet - k.top + 2;
    const cv = document.createElement('canvas');
    cv.width = c * scale; cv.height = h * scale;
    cv.className = 'trainer-preview';
    const paint = () => {
      const s = sheet(look, 'walk');
      if (!s) return setTimeout(paint, 50);
      const x = cv.getContext('2d');
      x.imageSmoothingEnabled = false;
      x.clearRect(0, 0, cv.width, cv.height);
      x.drawImage(s, 0, ROW[face] * c + k.top - 1, c, h, 0, 0, c * scale, h * scale);
    };
    paint();
    return cv;
  }

  return { draw, preview, ready, valid, CSS, DEFAULT };
})();

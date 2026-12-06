/* ============ trainer-art.js — the trainer, drawn in code as a paper doll ============
 * Layers (back to front): shadow, bag, legs, body, arms, head, hair, hat, each in the colours of the player's look
 * (G.TrainerData.LOOKS). Four directions (face: 0 down, 1 up, 2 left, 3 right) and a 4-frame walk.
 * About 14 x 24 game pixels. Stand-in art until the Gen 4 customisation kit (see the design doc) replaces it:
 * the look data (styles + colours) stays the same.
 */
G.TrainerArt = (() => {
  const L = () => G.TrainerData.LOOKS;
  const shade = (hex, k) => {           // darker (k < 1) or lighter (k > 1) version of a colour
    const n = parseInt(hex.slice(1), 16);
    const f = c => Math.max(0, Math.min(255, Math.round(k > 1 ? c + (255 - c) * (k - 1) : c * k)));
    return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(f).map(c => c.toString(16).padStart(2, '0')).join('');
  };

  /**
   * Feet at (x, y). look: { skin, hair, hairC, top, topC, bottom, bottomC, hat, hatC, bagC }.
   * opts: { face, frame (0..3, walk), alpha, down (knocked down), throwing }
   */
  function draw(ctx, x, y, look, opts = {}) {
    const face = opts.face || 0, fr = opts.frame || 0;
    const skin = L().skin[look.skin] || L().skin[0];
    const hairC = L().hair.colours[look.hairC] || '#333', topC = L().top.colours[look.topC] || '#e74c3c';
    const botC = L().bottom.colours[look.bottomC] || '#2c3e50', hatC = L().hat.colours[look.hatC] || '#e74c3c';
    const bagC = L().bag.colours[look.bagC] || '#c0392b';
    const R = (c, px, py, w, h) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x + px), Math.round(y + py), w, h); };
    ctx.save();
    if (opts.alpha != null) ctx.globalAlpha *= opts.alpha;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,.28)';
    ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y), 6, 2.2, 0, 0, 6.2832); ctx.fill();
    if (opts.down) {                                     // knocked down: lying flat
      R(botC, -7, -4, 5, 3); R(topC, -2, -5, 6, 4); R(skin, 4, -5, 4, 4); R(hairC, 6, -6, 3, 3);
      ctx.restore(); return;
    }
    const bob = fr % 2 ? -1 : 0;
    const legA = fr === 1 ? -1 : fr === 3 ? 1 : 0;
    y += bob;
    const side = face >= 2, flip = face === 2 ? -1 : 1;
    // Bag behind (seen from the back and the sides).
    if (face === 1) R(bagC, -4, -15, 8, 7);
    if (side) R(bagC, -5 * flip - (flip < 0 ? 3 : 0), -15, 3, 6);
    // Legs.
    const bottom = look.bottom || 0;
    const legC = bottom === 1 ? skin : botC;
    if (bottom === 2) { R(botC, -4, -9, 8, 4); R(skin, -3, -5, 2, 3 + legA); R(skin, 1, -5, 2, 3 - legA); }
    else {
      R(botC, -3, -9, 6, 3);
      R(legC, -3, -6, 2, 4 + legA); R(legC, 1, -6, 2, 4 - legA);
      if (bottom === 1) { R(botC, -3, -7, 2, 1); R(botC, 1, -7, 2, 1); }
    }
    R('#2b2b35', -3, -2 + legA, 2, 2); R('#2b2b35', 1, -2 - legA, 2, 2);
    // Body.
    const top = look.top || 0;
    R(topC, -4, -15, 8, 7);
    R(shade(topC, 0.8), -4, -9, 8, 1);
    if (top === 1 && face === 0) { R(shade(topC, 1.5), -1, -15, 2, 6); }               // jacket: open front
    if (top === 2 && face !== 0) { R(shade(topC, 0.85), -4, -16, 8, 3); }             // hoodie: hood at the back
    if (face === 0) R(shade(bagC, 0.9), -4, -15, 1, 6);                                // bag strap
    // Arms.
    const sw = fr === 1 ? 1 : fr === 3 ? -1 : 0;
    if (!side) { R(topC, -6, -14 + sw, 2, 4); R(topC, 4, -14 - sw, 2, 4); R(skin, -6, -10 + sw, 2, 2); R(skin, 4, -10 - sw, 2, 2); }
    else { R(shade(topC, 0.9), -1 + sw * flip, -14, 2, 4); R(skin, -1 + sw * flip, -10, 2, 2); }
    if (opts.throwing) { R(topC, 4 * flip, -18, 2, 4); R(skin, 4 * flip, -20, 2, 2); }
    // Head.
    R(skin, -4, -22, 8, 7);
    // Hair.
    const hs = look.hair || 0;
    R(hairC, -4, -23, 8, 3);
    if (face === 1) R(hairC, -4, -21, 8, 5);
    else if (side) R(hairC, face === 2 ? 1 : -4, -21, 3, 3);
    if (hs === 1) { R(hairC, -5, -24, 2, 2); R(hairC, -1, -25, 2, 2); R(hairC, 3, -24, 2, 2); }          // spiky
    if (hs === 2) { R(hairC, -5, -21, 2, 8); R(hairC, 3, -21, 2, 8); if (face === 1) R(hairC, -4, -16, 8, 3); } // long
    if (hs === 3) { R(hairC, -5, -21, 2, 5); R(hairC, 3, -21, 2, 5); }                                        // bob
    // Face.
    if (face === 0) { R('#1d1d28', -2, -19, 1, 2); R('#1d1d28', 1, -19, 1, 2); }
    else if (side) R('#1d1d28', face === 2 ? -3 : 2, -19, 1, 2);
    // Hat.
    const hat = look.hat || 0;
    if (hat === 1) { R(hatC, -4, -25, 8, 3); R(shade(hatC, 0.75), face === 1 ? -4 : side ? (face === 2 ? -7 : 1) : -4, -23, side ? 6 : 8, 1); R('#ffffff', -1, -25, 2, 1); }
    if (hat === 2) { R(hatC, -5, -25, 10, 4); R(shade(hatC, 1.4), -5, -22, 10, 1); R(hatC, -1, -26, 2, 1); }
    if (hat === 3) { R(shade(hatC, 0.85), -7, -23, 14, 2); R(hatC, -4, -26, 8, 3); }
    ctx.restore();
  }

  /** A canvas with a big preview of a look (menus). */
  function preview(look, scale = 5, face = 0) {
    const c = document.createElement('canvas');
    c.width = 20 * scale; c.height = 30 * scale;
    c.className = 'trainer-preview';
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.scale(scale, scale);
    draw(x, 10, 28, look, { face });
    return c;
  }

  return { draw, preview, shade };
})();

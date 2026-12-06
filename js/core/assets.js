/* ============ assets.js — loading images reliably ============
 * Every image goes through here:
 *   · its URL carries the game version (?v=0.6.1), so after an update the browser fetches the new file instead of
 *     a stale copy from its cache (GitHub Pages lets browsers keep files for 10 minutes);
 *   · a failed download is retried 3 times (with a short wait) before giving up;
 *   · each file is loaded once and shared.
 *   G.Assets.image(path) → { img, ready, failed, promise }   G.Assets.img(path) → the <img>
 *   G.Assets.load(path) → Promise<img or null>                 G.Assets.url(path) → the versioned URL
 */
G.Assets = (() => {
  const VER = G.VER || 'dev';
  const url = p => p + (p.includes('?') ? '&' : '?') + 'v=' + VER;
  const cache = new Map();
  function image(path) {
    let e = cache.get(path);
    if (e) return e;
    e = { img: new Image(), ready: false, failed: false };
    let tries = 0;
    e.promise = new Promise(res => {
      e.img.onload = () => { e.ready = true; e.failed = false; res(e.img); };
      e.img.onerror = () => {
        if (++tries <= 3) setTimeout(() => { e.img.src = url(path) + '&retry=' + tries; }, 500 * tries);
        else { e.failed = true; res(null); }
      };
    });
    e.img.src = url(path);
    cache.set(path, e);
    return e;
  }
  const load = p => image(p).promise;
  /** Waits for several images, but never longer than `ms`. */
  const all = (paths, ms = 8000) => Promise.race([Promise.all(paths.map(load)), new Promise(r => setTimeout(r, ms))]);
  return { url, image, img: p => image(p).img, load, all };
})();

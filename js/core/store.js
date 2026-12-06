/* ============ store.js — local saving (this browser) ============
 * Every game on dippydoco.github.io shares the browser's storage, so ALL of this game's keys start with
 * PREFIX. Never read or write a key without it (Megamon keeps its own keys there too).
 */
G.Store = (() => {
  const PREFIX = 'td_';

  function get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  }
  function set(key, value) {
    try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); return true; }
    catch (e) { return false; }          // full, or storage blocked (private mode)
  }
  function remove(key) { try { localStorage.removeItem(PREFIX + key); } catch (e) { /* ignore */ } }

  return { PREFIX, get, set, remove };
})();

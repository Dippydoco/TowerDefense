/* ============ account.js — the shared sign-in ============
 * Every game on dippydoco.github.io uses the same Firebase project (megamon-2164e), so a player signed in to
 * Megamon (or any other game here) is already signed in here. For now this only READS who is signed in;
 * signing in and cloud saves come later.
 *
 * When this game starts saving to Firebase:
 *  - keep ALL its data apart from Megamon's: Firestore collections and Realtime Database paths start with 'td_'
 *    (e.g. td_saves/{uid});
 *  - add rules for them to firestore.rules / database.rules.json in the Megamon repo (that's where the project's
 *    rules live) before using them;
 *  - stay on the free plan: both games share its daily limits.
 *
 * The values below aren't secret: Firebase designs them to live in the website. What protects the data are the rules.
 */
G.Account = (() => {
  const SDK = 'https://www.gstatic.com/firebasejs/13.0.0/';   // (same version as Megamon)
  const CONFIG = {
    apiKey: 'AIzaSyD5cjBD5L7Bbnu0QTV-MUjNaTrrZZs9cEk',
    authDomain: 'megamon-2164e.firebaseapp.com',
    projectId: 'megamon-2164e',
    storageBucket: 'megamon-2164e.firebasestorage.app',
    messagingSenderId: '4975853875',
    appId: '1:4975853875:web:0151426f89d9a9ea843e46',
    databaseURL: 'https://megamon-2164e-default-rtdb.europe-west1.firebasedatabase.app'
  };
  // Megamon's username accounts sign in with an internal email: the name in hex @ this domain (Megamon js/core/db.js).
  const NAME_DOMAIN = 'jugadores.pokesurvivor.net';

  let user = null;          // { uid, name } or null
  const listeners = [];

  const load = src => new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = fail;
    document.head.appendChild(s);
  });

  function nameOf(u) {
    const email = u.email || '';
    if (email.endsWith('@' + NAME_DOMAIN)) {
      try {
        const bytes = new Uint8Array(email.split('@')[0].match(/../g).map(h => parseInt(h, 16)));
        return new TextDecoder().decode(bytes);
      } catch (e) { /* falls through */ }
    }
    return (u.displayName || 'Trainer').trim().split(/\s+/)[0];
  }

  async function start() {
    try {
      await load(SDK + 'firebase-app-compat.js');
      await load(SDK + 'firebase-auth-compat.js');
      if (!firebase.apps.length) firebase.initializeApp(CONFIG);
      firebase.auth().onAuthStateChanged(u => {
        user = u && !u.isAnonymous ? { uid: u.uid, name: nameOf(u) } : null;
        listeners.forEach(f => f(user));
      });
    } catch (e) { /* offline or blocked: the game still runs, signed out */ }
  }

  /** Calls f(user) now and every time the sign-in changes. */
  function onChange(f) { listeners.push(f); f(user); }

  return { start, onChange, get user() { return user; } };
})();

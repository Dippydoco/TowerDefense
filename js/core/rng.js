/* ============ rng.js — seeded random numbers for the simulation ============
 * The level simulation must give the same result on every computer (for co-op later, every player runs the same
 * game from the same commands), so it never calls Math.random(): it uses one of these, seeded at the start.
 * Drawing (particles, wobbles) can use Math.random() freely.
 */
G.RNG = (seed) => {
  let s = (seed >>> 0) || 1;
  const next = () => {                              // mulberry32
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (a, b) => a + (b - a) * next(),
    chance: p => next() < p,
    pick: arr => arr[Math.floor(next() * arr.length)]
  };
};

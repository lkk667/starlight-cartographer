// A tiny seeded random generator, so one seed always builds the same sky:
// the same stars, nebulae and asteroid drift for every play of a seed, and
// the screenshot scenes can replay an identical frame.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A value in [min, max) from a generator. */
export function range(rand, min, max) {
  return min + rand() * (max - min);
}

/** Pick one entry of `list` from a generator. */
export function pick(rand, list) {
  return list[Math.floor(rand() * list.length)];
}

// Seeded random helpers for Ember Harvest. Gameplay uses Math.random by
// default; the screenshot mode seeds this module so a staged shot renders
// the same field every time it is taken.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRandom(seed) {
  if (seed === null || seed === undefined) return Math.random;
  return mulberry32(seed);
}

export function range(rnd, min, max) {
  return min + rnd() * (max - min);
}

export function pick(rnd, list) {
  return list[Math.floor(rnd() * list.length)];
}

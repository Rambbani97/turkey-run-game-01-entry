// A small seeded random source, so one seed always deals the same run: the same seed
// gives the same screenshots, and the same game every time it is played that way.

export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** A value in [min, max) from a random source. */
export function range(random, min, max) {
  return min + random() * (max - min);
}

/** One of the given items, picked by a random source. */
export function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}

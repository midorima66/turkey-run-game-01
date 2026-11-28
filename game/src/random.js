// A tiny seeded random number generator (mulberry32) so a seed always replays the same run.
// Used by the world for spawning and by the screenshot scenes for deterministic frames.

export function createRandom(seed) {
  let state = seed >>> 0;
  return {
    /** Next pseudo-random number in [0, 1). */
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let value = state;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    },
    /** Next integer in [min, max] (inclusive). */
    int(min, max) {
      return min + Math.floor(this.next() * (max - min + 1));
    },
    /** Next float in [min, max). */
    range(min, max) {
      return min + this.next() * (max - min);
    },
    /** Pick one entry from a list. */
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    },
  };
}

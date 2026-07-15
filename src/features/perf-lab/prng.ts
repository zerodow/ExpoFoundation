/**
 * mulberry32 — a tiny, fast, deterministic PRNG. Seeding by index lets the
 * experiments regenerate the exact same data/particles without storing them.
 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick a definite element from a non-empty tuple using a 0..1 random value. */
export function pick<T>(arr: readonly [T, ...T[]], r: number): T {
  const index = Math.floor(r * arr.length) % arr.length;
  return arr[index] ?? arr[0];
}

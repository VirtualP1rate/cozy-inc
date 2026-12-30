/**
 * The only source of randomness in the sim. Two properties matter for replay:
 *
 * 1. Integer-only math. No floating-point transcendental functions, so the value is identical
 *    across JS engines and across a replay of the same tick.
 * 2. Randomness is keyed by (seed, tick), not by a mutable generator state. Reading tick 4112
 *    always yields the same roll, whether the run reached it by ticking forward, by offline
 *    catch-up, or by the API re-ticking a submitted save.
 */

/** FNV-1a, 32-bit. Deterministic for a given seed string. */
export function hashSeed(seed: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** Integer roll in [0, 1000) for a given seed hash and tick index. */
export function permilleAt(seedHash: number, tick: number): number {
  let x = (seedHash + Math.imul(tick, 0x9e3779b1)) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) % 1000;
}

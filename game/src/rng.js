// rng.js — generator acak deterministik (mulberry32) supaya tekstur planet,
// bintang, dan pose screenshot selalu sama di tiap run.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// Seed tetap 20261204: satu angka untuk seluruh semesta Jalur Koloni.
export const WORLD_SEED = 20261204;

export function wobble(seed, x, freq) {
  return Math.sin(x * freq + seed) * 0.6 + Math.sin(x * freq * 2.7 + seed * 1.3) * 0.4;
}

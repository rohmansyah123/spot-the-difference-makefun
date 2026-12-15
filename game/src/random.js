// A tiny seeded RNG (mulberry32). The scenes scatter stars, string-light
// bulbs, grass and ripples with it, so both pictures of a pair get the
// exact same scatter — only the registered differences may differ.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Convenience: a fresh scatter sequence for one named layer of a scene.
// Hashing the layer name into the seed keeps layers independent, so
// adding stars never moves the grass.
export function layerRng(seed, layer) {
  let h = seed >>> 0;
  for (let i = 0; i < layer.length; i++) h = Math.imul(h ^ layer.charCodeAt(i), 2654435761);
  return makeRng(h);
}

export function range(rng, lo, hi) { return lo + rng() * (hi - lo); }
export function pick(rng, arr) { return arr[Math.floor(rng() * arr.length) % arr.length]; }

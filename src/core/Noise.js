/**
 * Bruit de valeur seedé + fBm — zéro dépendance externe.
 * Utilisé pour le terrain, la forêt et la variation des couleurs du sol.
 */

function hash2(ix, iz, seed) {
  let h = (ix * 374761393 + iz * 668265263 + seed * 1442695041) | 0;
  h = (h ^ (h >>> 13)) | 0;
  h = Math.imul(h, 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

const smooth = (t) => t * t * (3 - 2 * t);

export function makeNoise(seed = 1) {
  const value2 = (x, z) => {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const fx = x - ix;
    const fz = z - iz;
    const a = hash2(ix, iz, seed);
    const b = hash2(ix + 1, iz, seed);
    const c = hash2(ix, iz + 1, seed);
    const d = hash2(ix + 1, iz + 1, seed);
    const u = smooth(fx);
    const v = smooth(fz);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };

  return {
    seed,
    value: value2,

    /** Bruit fractal (fractional Brownian motion), renvoie ~[0, 1] */
    fbm(x, z, octaves = 4, lacunarity = 2, gain = 0.5) {
      let f = 1, amp = 1, sum = 0, norm = 0;
      for (let i = 0; i < octaves; i++) {
        sum += amp * value2(x * f, z * f);
        norm += amp;
        f *= lacunarity;
        amp *= gain;
      }
      return sum / norm;
    },
  };
}

/** Générateur pseudo-aléatoire seedé (mulberry32) */
export function makeRandom(seed = 1) {
  let s = seed >>> 0;
  return function random() {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

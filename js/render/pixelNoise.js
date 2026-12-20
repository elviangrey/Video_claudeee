// Small, fast noise helpers for pixel shading. Tables are tileable 256x256
// value-noise fields built once; lookups are a single array read.

export const NT = 256; // table size (power of two)
const MASK = NT - 1;

/** 4x4 ordered-dither thresholds in [0,1), indexed by ((y&3)<<2)|(x&3). */
export const BAYER4 = new Float32Array([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16));

export function bayer(x, y) { return BAYER4[((y & 3) << 2) | (x & 3)]; }

/** Integer hash of two ints -> uint32. */
export function ph(x, y) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

function smooth(t) { return t * t * (3 - 2 * t); }

/** Tileable value noise table with `cells` lattice cells across, values 0..1. */
function valueTable(cells, seed) {
  const lat = new Float32Array(cells * cells);
  for (let i = 0; i < lat.length; i++) lat[i] = (ph(i * 7 + seed, seed * 13 + 5) & 65535) / 65535;
  const out = new Float32Array(NT * NT);
  const step = NT / cells;
  for (let y = 0; y < NT; y++) {
    const fy = y / step, iy = Math.floor(fy), ty = smooth(fy - iy);
    const y0 = (iy % cells) * cells, y1 = ((iy + 1) % cells) * cells;
    for (let x = 0; x < NT; x++) {
      const fx = x / step, ix = Math.floor(fx), tx = smooth(fx - ix);
      const x0 = ix % cells, x1 = (ix + 1) % cells;
      const a = lat[y0 + x0], b = lat[y0 + x1], c = lat[y1 + x0], d = lat[y1 + x1];
      out[y * NT + x] = (a + (b - a) * tx) + ((c + (d - c) * tx) - (a + (b - a) * tx)) * ty;
    }
  }
  return out;
}

function mix(a, wa, b, wb) {
  const out = new Float32Array(a.length);
  const s = wa + wb;
  for (let i = 0; i < a.length; i++) out[i] = (a[i] * wa + b[i] * wb) / s;
  return out;
}

let tables = null;
/** Lazily built shared noise tables. */
export function noiseTables() {
  if (tables) return tables;
  tables = {
    warpX: mix(valueTable(32, 11), 2, valueTable(64, 12), 1),   // 8px + 4px features
    warpY: mix(valueTable(32, 21), 2, valueTable(64, 22), 1),
    patch: mix(valueTable(8, 31), 2, valueTable(16, 32), 1),    // 32px blotches
    detail: valueTable(64, 41),                                  // 4px grain
    mid: valueTable(16, 51),                                     // 16px
  };
  // Micro-relief: ridged rock facets and rolling bumps, stored as ready-made
  // light values (slope facing the top-left light) plus a crevice term.
  const rn = mix(valueTable(16, 61), 2, valueTable(32, 62), 1);
  const ridge = new Float32Array(NT * NT);
  for (let i = 0; i < ridge.length; i++) { const r = 1 - Math.abs(rn[i] * 2 - 1); ridge[i] = r * r; }
  const roll = mix(valueTable(8, 71), 2, valueTable(16, 72), 1);
  const slope = (f, k) => {
    const out = new Float32Array(NT * NT);
    for (let y = 0; y < NT; y++) for (let x = 0; x < NT; x++) {
      const g = f[(y << 8) | ((x + 1) & MASK)] - f[(y << 8) | ((x - 1) & MASK)]
        + f[(((y + 1) & MASK) << 8) | x] - f[(((y - 1) & MASK) << 8) | x];
      out[(y << 8) | x] = Math.max(-1.6, Math.min(1.6, -g * k));
    }
    return out;
  };
  tables.ridge = ridge;
  tables.ridgeLight = slope(ridge, 9);
  tables.rollLight = slope(roll, 22);
  return tables;
}

/** Sample a table at integer pixel coords (wraps). */
export function tab(t, x, y) { return t[((y & MASK) << 8) | (x & MASK)]; }

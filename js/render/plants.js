// Procedural pixel-art plants and rocks. Canopies are built from many small
// shaded "leaf clump" spheres lit from the top-left and ordered-dithered onto
// a colour ramp, with darker seams between clumps and a selective outline.
// Every type gets several seeded variants plus wind-sway frames.
import { D } from '../world/tiles.js';
import { BAYER4 } from './pixelNoise.js';
import { mulberry32 } from '../world/noise.js';

const L = (() => { const v = [-0.55, -0.7, 0.62]; const m = Math.hypot(...v); return v.map((a) => a / m); })();

function hexRGB(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function u32(r, g, b, a = 255) { return ((a << 24) | (b << 16) | (g << 8) | r) >>> 0; }
function rampU32(hexes, f = 1, warm = 0) {
  return hexes.map((hx) => {
    const [r, g, b] = hexRGB(hx);
    const c = (v) => Math.max(0, Math.min(255, Math.round(v)));
    return u32(c(r * f + warm * 10), c(g * f + warm * 4), c(b * f - warm * 6));
  });
}

class Grid {
  constructor(w, h) { this.w = w; this.h = h; this.c = new Uint32Array(w * h); this.tag = new Int16Array(w * h).fill(-1); }
  in(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  set(x, y, col, tag = 0) { if (this.in(x, y)) { this.c[y * this.w + x] = col; this.tag[y * this.w + x] = tag; } }
  get(x, y) { return this.in(x, y) ? this.c[y * this.w + x] : 0; }
  tg(x, y) { return this.in(x, y) ? this.tag[y * this.w + x] : -1; }
  toCanvas() {
    const cv = document.createElement('canvas');
    cv.width = this.w; cv.height = this.h;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(this.w, this.h);
    new Uint32Array(img.data.buffer).set(this.c);
    ctx.putImageData(img, 0, 0);
    return cv;
  }
  /** Copy with rows above `cut` shifted by s px (wind sway). */
  swayed(s, cut) {
    const g = new Grid(this.w, this.h);
    for (let y = 0; y < this.h; y++) {
      const sh = y < cut ? s : 0;
      for (let x = 0; x < this.w; x++) {
        const sx = x - sh;
        if (sx >= 0 && sx < this.w) g.c[y * this.w + x] = this.c[y * this.w + sx];
      }
    }
    return g;
  }
}

function q(ramp, v, x, y) {
  let i = Math.floor(v + BAYER4[((y & 3) << 2) | (x & 3)]);
  if (i < 0) i = 0; else if (i >= ramp.length) i = ramp.length - 1;
  return ramp[i];
}

/** Trunk column from (x, y0) down to y1, w px wide, lit on the left. */
function trunk(g, x, y0, y1, w, ramp, flare = true) {
  for (let y = y0; y <= y1; y++) {
    for (let k = 0; k < w; k++) {
      const v = (w === 1 ? 2 : k === 0 ? 3 : k === w - 1 ? 1 : 2) + (y === y1 ? -0.5 : 0);
      g.set(x + k, y, q(ramp, v, x + k, y), 1);
    }
  }
  if (flare) { g.set(x - 1, y1, ramp[1], 1); g.set(x + w, y1, ramp[0], 1); }
}

/**
 * Leafy canopy: union of shaded clumps. opts: cx, cy, rx, ry, n, rmin, rmax,
 * ramp, mid (resting ramp index), squash (clump vertical squash), clip(x,y)->bool.
 */
function canopy(g, o, rnd) {
  const blobs = [{ x: o.cx, y: o.cy + o.ry * 0.1, r: Math.min(o.rx, o.ry) * 0.8 }];
  for (let i = 0; i < o.n; i++) {
    const a = rnd() * Math.PI * 2, d = 0.35 + Math.sqrt(rnd()) * 0.55;
    blobs.push({ x: o.cx + Math.cos(a) * o.rx * d, y: o.cy + Math.sin(a) * o.ry * d, r: o.rmin + rnd() * (o.rmax - o.rmin) });
  }
  const sq = o.squash || 1;
  const tagBase = 10;
  const val = new Float32Array(g.w * g.h).fill(NaN);
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    let best = -1, bestP = -1e9, bz = 0, bnx = 0, bny = 0;
    for (let b = 0; b < blobs.length; b++) {
      const B = blobs[b];
      const dx = (x + 0.5 - B.x) / B.r, dy = (y + 0.5 - B.y) / (B.r * sq);
      const d2 = dx * dx + dy * dy;
      if (d2 >= 1) continue;
      const z = Math.sqrt(1 - d2);
      const pr = B.y + z * B.r * 0.9;
      if (pr > bestP) { bestP = pr; best = b; bz = z; bnx = dx; bny = dy; }
    }
    if (best < 0 || (o.clip && !o.clip(x, y))) continue;
    const gx = (x + 0.5 - o.cx) / o.rx, gy = (y + 0.5 - o.cy) / o.ry;
    const gz = Math.sqrt(Math.max(0.05, 1 - gx * gx - gy * gy));
    const local = bnx * L[0] + bny * L[1] + bz * L[2];
    const glob = (gx * L[0] + gy * L[1] + gz * L[2]) / Math.hypot(gx, gy, gz);
    let v = o.mid + local * 1.9 + glob * 1.6 - Math.max(0, gy) * 0.9;
    val[y * g.w + x] = v;
    g.tag[y * g.w + x] = tagBase + best;
  }
  // seams between clumps + selective outline
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const i = y * g.w + x;
    let v = val[i];
    if (Number.isNaN(v)) continue;
    const tg = g.tag[i];
    const below = g.tg(x, y + 1), right = g.tg(x + 1, y);
    if (below >= tagBase && below !== tg && blobs[below - tagBase].y > blobs[tg - tagBase].y) v -= 1.3;
    const edge = (g.tg(x, y + 1) < tagBase && !(g.tg(x, y + 1) === 1)) || g.tg(x + 1, y) < tagBase && right !== 1;
    const edgeTL = g.tg(x, y - 1) < tagBase || g.tg(x - 1, y) < tagBase;
    if (edge) v = Math.min(v, 1) - 0.6;
    else if (edgeTL) v -= 0.4;
    g.c[i] = q(o.ramp, v, x, y);
  }
}

// ---------- Palettes ----------
const R = {
  oak: ['#123018', '#1a401d', '#245524', '#2f6a2c', '#3c8135', '#4d9840', '#64b04d', '#82c75f', '#a2da74'],
  autumnO: ['#3c160a', '#5e230d', '#873410', '#b04a15', '#d1661d', '#ea872c', '#f7aa42', '#ffcb62', '#ffe48e'],
  autumnR: ['#360d0c', '#581513', '#7f1f17', '#a62c1b', '#c84222', '#df5f2e', '#ee8241', '#f7a75a', '#fdc77c'],
  autumnG: ['#3c2a0c', '#5a3f10', '#7d5915', '#a1761c', '#c39526', '#dcb232', '#edca48', '#f8df6a', '#fdee98'],
  pine: ['#081e13', '#0d2919', '#123520', '#184428', '#1f5431', '#28653b', '#337847', '#408b54'],
  jungle: ['#0a2711', '#0f3416', '#15431c', '#1c5523', '#24692b', '#2e7f33', '#3a943d', '#4aa948', '#5fbd57'],
  acacia: ['#212b0e', '#2e3b12', '#3e4e17', '#50631c', '#647822', '#7a8d2a', '#91a234', '#a9b642', '#c0c958'],
  mush: ['#2a0c3d', '#3e1356', '#541c72', '#6c278f', '#8636ab', '#a04cc4', '#b968d8', '#cf8ae8', '#e2adf3'],
  stem: ['#6e604e', '#8f7f68', '#b1a186', '#cfc1a4', '#e8dcc2', '#f6eedc'],
  palm: ['#123c16', '#1a501c', '#246624', '#2f7d2c', '#3d9536', '#50ac42', '#68c152', '#86d466'],
  trunk: ['#2c1a0f', '#3e2615', '#53341c', '#6a4424', '#82552d', '#9a6838'],
  palmTrunk: ['#4a321c', '#634526', '#7e5b33', '#9a7444', '#b38e58', '#c9a66e'],
  rock: ['#24252b', '#33353c', '#44464e', '#575a62', '#6c6f77', '#83868e', '#9da0a7', '#b9bbc0', '#d3d5d8'],
  cactus: ['#10301a', '#183f21', '#21522a', '#2c6833', '#387f3d', '#479649', '#5aac57', '#73c169'],
  bush: ['#13361a', '#1b4720', '#255b27', '#30712f', '#3d873a', '#4f9e47', '#67b556', '#86ca69'],
  dead: ['#2a201a', '#3a2d24', '#4c3c30', '#5f4c3e', '#73604f'],
};

// ---------- Builders (each returns { grid, cut, sway }) ----------
function oakLike(rnd, ramp, big = false) {
  const w = big ? 14 : 12, h = big ? 19 : 16;
  const g = new Grid(w, h);
  const cx = w / 2 + (rnd() - 0.5) * 0.6;
  const tr = rampU32(R.trunk);
  const ty0 = big ? 10 : 8;
  trunk(g, Math.floor(cx) - 1, ty0, h - 1, 2, tr);
  canopy(g, {
    cx, cy: big ? 7.2 : 6, rx: (big ? 6.5 : 5.4) - rnd() * 0.4, ry: (big ? 6.6 : 5.4) - rnd() * 0.5,
    n: big ? 13 : 9, rmin: 1.9, rmax: big ? 3.4 : 3.1, ramp, mid: 4.2,
  }, rnd);
  if (big) { // hanging vines
    for (let k = 0; k < 4; k++) {
      const x = 2 + Math.floor(rnd() * (w - 4));
      let y = 0; while (y < h && g.tg(x, y) < 10) y++;
      while (y < h && g.tg(x, y) >= 10) y++;
      const len = 1 + Math.floor(rnd() * 3);
      for (let j = 0; j < len && y + j < h - 2; j++) g.set(x, y + j, ramp[j === len - 1 ? 3 : 2], 2);
    }
  }
  return { grid: g, cut: Math.round(h * 0.42) };
}

function pine(rnd, snowy) {
  const w = 11, h = 20;
  const g = new Grid(w, h);
  const ramp = rampU32(R.pine, 0.95 + rnd() * 0.12);
  const snow = rampU32(['#9fb3cf', '#c6d5e8', '#e6eef7', '#ffffff']);
  const tr = rampU32(R.trunk);
  trunk(g, 5, 15, h - 1, 1, tr, false);
  g.set(4, h - 1, tr[1], 1); g.set(6, h - 1, tr[0], 1);
  const cx = 5.5;
  const tiers = [[0, 6, 2.2], [3, 10, 3.4], [6, 13, 4.4], [9, 16.5, 5.4]];
  for (const [y0, y1, hw] of tiers) {
    for (let y = y0; y < y1 && y < h; y++) {
      const f = (y - y0 + 1) / (y1 - y0);
      const half = 0.6 + hw * f + (rnd() < 0.25 ? 0.6 : 0);
      for (let x = 0; x < w; x++) {
        const dx = x + 0.5 - cx;
        if (Math.abs(dx) > half) continue;
        let v = 3.4 - dx / hw * 1.6 - f * 0.6 + (1 - f) * 0.8;
        if (y === Math.floor(y1) - 1 || Math.abs(dx) > half - 1) v -= 1.2;
        let col = q(ramp, v, x, y);
        if (snowy && y - y0 < (dx < 0 ? 1.8 : 1.1) && Math.abs(dx) < half - 0.3) col = q(snow, 2.8 - dx * 0.45, x, y);
        g.set(x, y, col, 10);
      }
    }
  }
  return { grid: g, cut: 7 };
}

function palm(rnd) {
  const w = 14, h = 17;
  const g = new Grid(w, h);
  const tr = rampU32(R.palmTrunk);
  const fr = rampU32(R.palm, 0.95 + rnd() * 0.1);
  const lean = (rnd() < 0.5 ? -1 : 1) * (1 + rnd() * 1.5);
  const topX = 7 + lean, topY = 5;
  // curved trunk with ring bands
  for (let y = h - 1; y >= topY; y--) {
    const tt = (h - 1 - y) / (h - 1 - topY);
    const x = Math.round(7 + lean * tt * tt - 0.5);
    const ring = ((h - 1 - y) % 3 === 0) ? -1 : 0;
    g.set(x, y, tr[Math.max(0, 3 + ring)], 1);
    g.set(x + 1, y, tr[Math.max(0, 1 + ring)], 1);
  }
  // fronds
  const angs = [200, 160, 235, 305, 340, 20, 270];
  for (const a0 of angs) {
    const a = (a0 + (rnd() - 0.5) * 18) * Math.PI / 180;
    const len = 5.2 + rnd() * 1.6;
    for (let t = 0; t <= len; t += 0.35) {
      const x = topX + Math.cos(a) * t;
      const y = topY + Math.sin(a) * t * 0.7 + t * t * 0.085;
      const xi = Math.floor(x), yi = Math.floor(y);
      const v = 4.2 - t / len * 1.5 - Math.sin(a) * 1.2 - Math.cos(a) * 0.6;
      g.set(xi, yi, q(fr, v, xi, yi), 10);
      if (t < len * 0.75) g.set(xi, yi + 1, q(fr, v - 2, xi, yi + 1), 10);
    }
  }
  const nut = rampU32(['#4a2c12', '#6e4420']);
  g.set(Math.floor(topX) - 1, topY + 1, nut[1], 3); g.set(Math.floor(topX) + 1, topY + 1, nut[0], 3);
  g.set(Math.floor(topX), topY, fr[6], 10);
  return { grid: g, cut: 7 };
}

function acacia(rnd) {
  const w = 16, h = 14;
  const g = new Grid(w, h);
  const tr = rampU32(R.trunk);
  const ramp = rampU32(R.acacia, 0.95 + rnd() * 0.1);
  // forked trunk
  for (let y = h - 1; y >= 7; y--) { g.set(7, y, tr[3], 1); g.set(8, y, tr[1], 1); }
  for (let k = 0; k < 4; k++) { g.set(6 - k, 6 - k, tr[3], 1); g.set(9 + k, 6 - k, tr[1], 1); }
  g.set(6, h - 1, tr[2], 1); g.set(9, h - 1, tr[0], 1);
  canopy(g, { cx: 8, cy: 3.2, rx: 7.6, ry: 2.6, n: 11, rmin: 1.5, rmax: 2.3, squash: 0.8, ramp, mid: 4.4 }, rnd);
  return { grid: g, cut: 5 };
}

function mushroom(rnd) {
  const w = 12, h = 14;
  const g = new Grid(w, h);
  const st = rampU32(R.stem);
  const cap = rampU32(R.mush, 0.95 + rnd() * 0.1);
  for (let y = 6; y < h; y++) for (let k = 0; k < 3; k++) {
    const v = k === 0 ? 4 : k === 1 ? 3 : 1.5;
    g.set(4 + k, y, q(st, v - (y === h - 1 ? 1 : 0), 4 + k, y), 1);
  }
  g.set(3, h - 1, st[2], 1); g.set(7, h - 1, st[0], 1);
  const cx = 5.8, cy = 6, rx = 5.7, ry = 5.2;
  for (let y = 0; y < 8; y++) for (let x = 0; x < w; x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
    const d2 = dx * dx + dy * dy;
    if (d2 >= 1 || y > 6) continue;
    const z = Math.sqrt(1 - d2);
    let v = 4 + (dx * L[0] + dy * L[1] + z * L[2]) * 3;
    if (y === 6 || d2 > 0.8 && dy > 0) v -= 2;
    g.set(x, y, q(cap, v, x, y), 10);
  }
  for (let y = 6; y <= 6; y++) for (let x = 1; x < w - 1; x++) if (g.tg(x, y) === 10) g.set(x, y, st[0], 10);
  const spots = [[3, 2], [7, 1], [5, 4], [9, 3], [2, 4]];
  const spotC = u32(250, 255, 246);
  for (const [x, y] of spots) if (rnd() < 0.8 && g.tg(x, y) === 10) { g.set(x, y, spotC, 10); if (rnd() < 0.5) g.set(x + 1, y, spotC, 10); }
  return { grid: g, cut: 4 };
}

function bush(rnd, berries) {
  const w = 10, h = 8;
  const g = new Grid(w, h);
  const ramp = rampU32(R.bush, 0.92 + rnd() * 0.14);
  canopy(g, { cx: 5, cy: 4.4, rx: 4.5, ry: 3.4, n: 6, rmin: 1.6, rmax: 2.3, ramp, mid: 4.2 }, rnd);
  if (berries) {
    const red = u32(232, 48, 74), hi = u32(255, 160, 170);
    for (let k = 0; k < 5; k++) {
      const x = 2 + Math.floor(rnd() * 6), y = 2 + Math.floor(rnd() * 4);
      if (g.tg(x, y) >= 10) { g.set(x, y, red, 3); if (rnd() < 0.5) g.set(x, y - 1 >= 0 ? y : y, red, 3); if (g.tg(x - 1, y - 1) >= 10 && rnd() < 0.4) g.set(x - 1, y - 1, hi, 3); }
    }
  }
  return { grid: g, cut: 0 };
}

function rock(rnd, w, h, ore) {
  const g = new Grid(w, h);
  const ramp = rampU32(R.rock, 0.95 + rnd() * 0.1);
  const cx = w / 2, cy = h * 0.55, rx = w / 2 - 0.3, ry = h * 0.5;
  const bumps = [];
  for (let k = 0; k < 4; k++) bumps.push({ x: cx + (rnd() - 0.5) * rx, y: cy + (rnd() - 0.6) * ry, r: rx * (0.45 + rnd() * 0.3) });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let best = null, bz = -1;
    for (const B of bumps) {
      const dx = (x + 0.5 - B.x) / B.r, dy = (y + 0.5 - B.y) / (B.r * 0.85);
      const d2 = dx * dx + dy * dy;
      if (d2 < 1) { const z = Math.sqrt(1 - d2) + B.y * 0.05; if (z > bz) { bz = z; best = { dx, dy, z: Math.sqrt(1 - d2) }; } }
    }
    const gx = (x + 0.5 - cx) / rx, gy = (y + 0.5 - cy) / ry;
    if (gx * gx + gy * gy > 1 && !best) continue;
    if (!best) continue;
    let v = 4 + (best.dx * L[0] + best.dy * L[1] + best.z * L[2]) * 3.2;
    g.set(x, y, 0, 10);
    g.c[y * w + x] = q(ramp, v, x, y);
  }
  // outline bottom/right darker
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (g.tg(x, y) < 10) continue;
    if (g.tg(x, y + 1) < 10 || g.tg(x + 1, y) < 10) g.c[y * w + x] = ramp[1];
  }
  if (ore) {
    const gold = [u32(255, 210, 58), u32(255, 244, 170), u32(196, 140, 30)];
    for (let k = 0; k < 6; k++) {
      const x = 1 + Math.floor(rnd() * (w - 2)), y = 1 + Math.floor(rnd() * (h - 2));
      if (g.tg(x, y) >= 10) g.c[y * w + x] = gold[k % 3];
    }
  }
  return { grid: g, cut: 0 };
}

function fromArt(rows, pal) {
  const g = new Grid(rows[0].length, rows.length);
  for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows[y].length; x++) {
    const ch = rows[y][x];
    if (ch !== '.' && pal[ch]) { const [r, gg, b] = hexRGB(pal[ch]); g.set(x, y, u32(r, gg, b), 10); }
  }
  return g;
}

const CACTUS = [
  '....oo....',
  '...oLGo...',
  '...oLGo...',
  'oo.oLGo...',
  'LGooLGo.oo',
  'LGgoLGo.LG',
  'oLGoLGooLG',
  '.oLGLGgoLg',
  '..ooLGLGgo',
  '....LGgoo.',
  '....LGgo..',
  '....LGgo..',
  '...ooggoo.',
];
const DEAD = [
  '.k......k..',
  '.kk..k..k..',
  '..k..k.kk..',
  'k..k.kk..k.',
  '.k.kTk..k..',
  '..kkTtkk...',
  '....Tt.....',
  '....Tt.....',
  '....Tt.....',
  '...TTtt....',
];
const FLOWERS = [
  ['.P.....', 'PyP..P.', '.P..PyP', '.g...P.', '..g.g..', '...g...'],
  ['...P...', '..PyP..', 'P..P..P', 'yg.g.Py', 'P.g.g.P', '..g.g..'],
  ['P...P..', 'yP.PyP.', 'P.g.P..', '.g..g.P', '.g.g.Py', '..g...P'],
];
const SAPLING = ['..L.L.', '.LGLG.', '..Gt..', '...t..', '..tt..'];
const REEDS = ['.b...b..', '.g.b.g..', 'Gg.g.G.b', 'g.gG.gGg', '.gg.g.g.', '..g.gg..'];

// ---------- Registry ----------
const VARIANTS = 4;
const sprites = []; // sprites[decoId][variant] = { frames:[left, mid, right], w, h, sway }

function pack(res, sway = true) {
  const g = res.grid;
  const mid = g.toCanvas();
  if (!sway || !res.cut) return { frames: [mid, mid, mid], w: g.w, h: g.h, sway: false };
  return { frames: [g.swayed(-1, res.cut).toCanvas(), mid, g.swayed(1, res.cut).toCanvas()], w: g.w, h: g.h, sway: true };
}

export function initPlants() {
  if (sprites.length) return;
  const mk = (id, fn, sway = true) => {
    sprites[id] = [];
    for (let v = 0; v < VARIANTS; v++) sprites[id].push(pack(fn(mulberry32(id * 977 + v * 131 + 7), v), sway));
  };
  mk(D.OAK, (r, v) => oakLike(r, rampU32(R.oak, [1, 0.94, 1.05, 0.98][v], [0, 0.6, -0.3, 1][v])));
  mk(D.AUTUMN, (r, v) => oakLike(r, rampU32([R.autumnO, R.autumnR, R.autumnG, R.autumnO][v], 1, v === 3 ? 0.8 : 0)));
  mk(D.PINE, (r) => pine(r, false));
  mk(D.SNOWPINE, (r) => pine(r, true));
  mk(D.PALM, (r) => palm(r));
  mk(D.ACACIA, (r) => acacia(r));
  mk(D.JUNGLE, (r, v) => oakLike(r, rampU32(R.jungle, [1, 0.94, 1.06, 1][v]), true));
  mk(D.MUSHROOM, (r) => mushroom(r));
  mk(D.BUSH, (r) => bush(r, false), false);
  mk(D.BERRY, (r) => bush(r, true), false);
  mk(D.ROCK, (r) => rock(r, 7, 5, false), false);
  mk(D.BOULDER, (r) => rock(r, 10, 8, false), false);
  mk(D.ORE, (r) => rock(r, 10, 8, true), false);
  const cactusPal = { o: R.cactus[1], L: R.cactus[6], G: R.cactus[4], g: R.cactus[2] };
  mk(D.CACTUS, (r, v) => ({ grid: fromArt(v & 1 ? CACTUS.map((s) => s.split('').reverse().join('')) : CACTUS, cactusPal), cut: 4 }));
  const deadPal = { k: R.dead[1], T: R.dead[2], t: R.dead[4] };
  mk(D.DEAD, (r, v) => ({ grid: fromArt(v & 1 ? DEAD.map((s) => s.split('').reverse().join('')) : DEAD, deadPal), cut: 4 }));
  const fl = { [D.FLOWER_RED]: ['#ff4a5a', '#fff3a0'], [D.FLOWER_YELLOW]: ['#ffe14a', '#ff8d2e'], [D.FLOWER_BLUE]: ['#8fb0ff', '#ffffff'] };
  for (const id in fl) mk(+id, (r, v) => ({ grid: fromArt(FLOWERS[v % 3], { P: fl[id][0], y: fl[id][1], g: '#3f8f2e' }), cut: 0 }), false);
  mk(D.SAPLING, () => ({ grid: fromArt(SAPLING, { L: '#93d16b', G: '#4d9840', t: '#6a4424' }), cut: 0 }), false);
  mk(D.REEDS, () => ({ grid: fromArt(REEDS, { g: '#5f8a3a', G: '#86b052', b: '#6b4423' }), cut: 0 }), false);
}

/** Sprite record for a decoration id, picked by a position hash. */
export function plantSprite(id, hash) {
  const list = sprites[id];
  return list ? list[hash % VARIANTS] : null;
}

const shadows = {};
/** Soft drop shadow (light from top-left), w art px wide. */
export function plantShadow(w) {
  const key = w;
  if (shadows[key]) return shadows[key];
  const hh = w >= 10 ? 4 : 3;
  const c = document.createElement('canvas');
  c.width = w + 2; c.height = hh;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(c.width, hh);
  const cx = c.width / 2 + 0.5, cy = hh / 2, rx = c.width / 2, ry = hh / 2;
  for (let y = 0; y < hh; y++) for (let x = 0; x < c.width; x++) {
    const d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2;
    if (d >= 1) continue;
    const i = (y * c.width + x) * 4;
    img.data[i] = 8; img.data[i + 1] = 20; img.data[i + 2] = 12;
    img.data[i + 3] = d < 0.45 ? 92 : 58;
  }
  ctx.putImageData(img, 0, 0);
  shadows[key] = c;
  return c;
}

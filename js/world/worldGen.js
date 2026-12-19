// Procedural world generation. Deterministic: same seed + options => same world.
// generateWorld() is a generator that yields progress so a loading bar can run.
import { CONFIG } from '../config.js';
import { Simplex2, RNG, seedFromText, hash01, smoothstep, clamp } from './noise.js';
import { T, D, TILE_DEFS } from './tiles.js';
import { BIOMES, WORLD_PRESETS } from '../data/biomeDefs.js';
import { climateBiome } from './biomes.js';

export const DEFAULT_OPTIONS = {
  name: 'New World', seed: '1', size: CONFIG.DEFAULT_SIZE, preset: 'continents',
  water: 50, mountains: 50, forest: 50, temperature: 50, moisture: 50, rivers: 50,
  life: 'animals',
};

export const BIOME_KEYS = Object.keys(BIOMES);
const BIOME_INDEX = Object.fromEntries(BIOME_KEYS.map((k, i) => [k, i]));

export function createEmptyWorld(w, h) {
  const n = w * h;
  return {
    version: 1,
    w, h,
    tiles: new Uint8Array(n),
    elev: new Uint8Array(n),
    deco: new Uint8Array(n),
    temp: new Uint8Array(n),
    moist: new Uint8Array(n),
    biome: new Uint8Array(n),
    name: 'World', seed: '1', options: null,
  };
}

/** Run the generator to completion synchronously. */
export function generateWorldSync(options) {
  const it = generateWorld(options);
  let r;
  do { r = it.next(); } while (!r.done);
  return r.value;
}

/** Run the generator across frames, calling onProgress(p, step). */
export async function generateWorldAsync(options, onProgress) {
  const it = generateWorld(options);
  let r;
  for (;;) {
    r = it.next();
    if (r.done) break;
    onProgress && onProgress(r.value.p, r.value.step);
    await new Promise((res) => setTimeout(res, 16));
  }
  onProgress && onProgress(1, 'paint');
  return r.value;
}

export function* generateWorld(options) {
  const opts = Object.assign({}, DEFAULT_OPTIONS, options);
  const W = CONFIG.WORLD_SIZES[opts.size] || 256;
  const H = W;
  const N = W * H;
  const seed = seedFromText(opts.seed);
  const preset = WORLD_PRESETS[opts.preset] || WORLD_PRESETS.continents;
  const world = createEmptyWorld(W, H);
  world.name = opts.name;
  world.seed = String(opts.seed);
  world.options = opts;
  const { tiles, elev, deco, temp, moist, biome } = world;
  const rng = new RNG(seed);

  const nElev = new Simplex2(seed ^ 0xa5a5a5);
  const nWarp = new Simplex2(seed ^ 0x123457);
  const nRidge = new Simplex2(seed ^ 0x777177);
  const nTemp = new Simplex2(seed ^ 0xbeef01);
  const nMoist = new Simplex2(seed ^ 0xc0ffee);
  const nDeco = new Simplex2(seed ^ 0xd3c0d3);
  const nSpecial = new Simplex2(seed ^ 0x5eed55);
  const fs = Math.sqrt(W / 256); // bigger worlds get finer detail

  const tAdj = (preset.temp || 0) + (opts.temperature - 50) / 100 * 0.8;
  const mAdj = (preset.moist || 0) + (opts.moisture - 50) / 100 * 0.8;
  const flipLat = rng.chance(0.5);

  // Climate first (cheap, needed everywhere).
  const tBase = new Float32Array(N);
  const mBase = new Float32Array(N);
  for (let y = 0; y < H; y++) {
    const ny = y / H;
    const lat = flipLat ? 1 - ny : ny;
    for (let x = 0; x < W; x++) {
      const nx = x / W, i = y * W + x;
      tBase[i] = 0.6 * (nTemp.fbm(nx * 2.2, ny * 2.2, 4) * 0.5 + 0.5) + 0.4 * (0.12 + 0.76 * lat) + tAdj;
      mBase[i] = nMoist.fbm(nx * 2.6 + 10, ny * 2.6 + 10, 4) * 0.55 + 0.5 + mAdj;
    }
  }

  yield { p: 0.1, step: 'shape' };

  // ---- Blank presets ----
  if (preset.shape === 'ocean' || preset.shape === 'flat') {
    const land = preset.shape === 'flat';
    for (let i = 0; i < N; i++) {
      tiles[i] = land ? T.GRASS : T.DEEP;
      elev[i] = land ? 135 : 40;
      temp[i] = Math.round(clamp(tBase[i], 0, 1) * 255);
      moist[i] = Math.round(clamp(mBase[i], 0, 1) * 255);
      biome[i] = BIOME_INDEX.grassland;
    }
    yield { p: 1, step: 'paint' };
    return world;
  }

  // ---- Elevation ----
  const e = new Float32Array(N);
  const centers = [];
  if (preset.shape === 'continents') {
    const K = rng.int(2, 4);
    const rot = rng.range(0, Math.PI * 2);
    for (let k = 0; k < K; k++) {
      const a = rot + (k / K) * Math.PI * 2 + rng.range(-0.35, 0.35);
      const d = rng.range(0.2, 0.28);
      centers.push({ x: 0.5 + Math.cos(a) * d, y: 0.5 + Math.sin(a) * d, r: rng.range(0.22, 0.3) * (K === 2 ? 1.2 : 1) });
    }
  } else if (preset.shape === 'pangaea') {
    centers.push({ x: 0.5 + rng.range(-0.04, 0.04), y: 0.5 + rng.range(-0.04, 0.04), r: 0.52 });
  } else if (preset.shape === 'island') {
    centers.push({ x: 0.5 + rng.range(-0.03, 0.03), y: 0.5 + rng.range(-0.03, 0.03), r: 0.3 });
  }
  const warpAmt = preset.shape === 'pangaea' ? 0.16 : 0.11;

  for (let y = 0; y < H; y++) {
    const ny = y / H;
    for (let x = 0; x < W; x++) {
      const nx = x / W, i = y * W + x;
      const wx = nx + warpAmt * nWarp.fbm(nx * 3, ny * 3, 3);
      const wy = ny + warpAmt * nWarp.fbm(nx * 3 + 50, ny * 3 + 50, 3);
      const detail = nElev.fbm(wx * 4 * fs, wy * 4 * fs, 6) * 0.5 + 0.5;
      let v;
      if (preset.shape === 'archipelago') {
        v = 0.62 * (nElev.fbm(wx * 9 * fs + 99, wy * 9 * fs + 99, 5) * 0.5 + 0.5) + 0.38 * detail;
      } else {
        let mask = 0;
        for (const c of centers) {
          const d = Math.hypot(wx - c.x, wy - c.y) / c.r;
          const m = smoothstep(0, 1, 1 - d);
          if (m > mask) mask = m;
        }
        v = 0.58 * mask + 0.42 * detail;
      }
      const edge = Math.max(Math.abs(nx - 0.5), Math.abs(ny - 0.5)) * 2;
      v -= smoothstep(0.8, 1.0, edge) * 0.55;
      e[i] = v;
    }
  }
  yield { p: 0.3, step: 'shape' };

  const waterFrac = clamp((preset.water ?? 0.55) + (opts.water - 50) / 100 * 0.5, 0.04, 0.96);
  const sorted = Float32Array.from(e).sort();
  const sea = sorted[Math.floor(waterFrac * (N - 1))];

  // Mountain ridges on land.
  const mtn = clamp((preset.mtn ?? 1) * (opts.mountains / 50), 0, 2.4);
  if (mtn > 0) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (e[i] <= sea) continue;
      const r = nRidge.ridged(x / W * 5 * fs, y / H * 5 * fs, 4);
      e[i] += r * 0.28 * Math.min(mtn, 1.5) * smoothstep(sea, sea + 0.12, e[i]);
    }
  }

  // Rank land and water so the sliders mean fractions of the map.
  const landVals = [], waterVals = [];
  for (let i = 0; i < N; i++) (e[i] > sea ? landVals : waterVals).push(e[i]);
  const landSorted = Float32Array.from(landVals).sort();
  const waterSorted = Float32Array.from(waterVals).sort();
  const rank = (arr, v) => {
    let lo = 0, hi = arr.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m] < v) lo = m + 1; else hi = m; }
    return arr.length ? lo / arr.length : 0;
  };

  yield { p: 0.45, step: 'climate' };

  // ---- Bands, climate and biomes ----
  const hillsFrac = Math.min(0.17 * mtn, 0.34);
  const mtnFrac = Math.min(0.075 * mtn, 0.16);
  const snowFrac = Math.min(0.025 * mtn, 0.06);
  const beachFrac = 0.03 * (preset.beach || 1);
  const shallowFrac = preset.shape === 'archipelago' ? 0.42 : 0.24;
  const hl = new Float32Array(N); // land height rank 0..1, -1 for water

  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    const isLandTile = e[i] > sea;
    let t = tBase[i], m = mBase[i];
    if (!isLandTile) {
      const wr = rank(waterSorted, e[i]);
      hl[i] = -1;
      elev[i] = Math.round(10 + wr * 85);
      t = clamp(t, 0, 1); m = clamp(m, 0, 1);
      tiles[i] = wr > 1 - shallowFrac ? T.SHALLOW : T.DEEP;
      if (preset.iceSea && tiles[i] === T.SHALLOW && t < 0.3) tiles[i] = T.ICE;
      else if (preset.iceSea && wr > 0.55 && t < 0.12 && nSpecial.fbm(x / W * 9, y / H * 9, 2) > 0.1) tiles[i] = T.ICE; // drifting floes
      biome[i] = BIOME_INDEX.beach;
    } else {
      const h = rank(landSorted, e[i]);
      hl[i] = h;
      elev[i] = Math.round(100 + h * 155);
      t = clamp(t - h * 0.32, 0, 1);
      m = clamp(m, 0, 1);
      let b;
      if (h >= 1 - snowFrac) b = t > 0.8 ? 'mountain' : 'snow';
      else if (h >= 1 - snowFrac - mtnFrac) b = t < 0.16 ? 'snow' : 'mountain';
      else if (h >= 1 - snowFrac - mtnFrac - hillsFrac) b = t < 0.12 ? 'tundra' : (t > 0.68 && m < 0.3 ? 'dunes' : 'hills');
      else if (h < beachFrac) b = t >= 0.28 ? 'beach' : 'coldbeach';
      else {
        b = climateBiome(t, m);
        if (b === 'swamp' && h > 0.3) b = 'forest';
        if (b !== 'desert' && b !== 'tundra' && m > 0.45 && t > 0.3 && t < 0.7 && nSpecial.fbm(x / W * 7 * fs, y / H * 7 * fs, 2) > 0.52) b = 'mushroom';
        if (preset.ash && nSpecial.fbm(x / W * 4 + 30, y / H * 4 + 30, 3) > 0.12) b = 'ash';
      }
      biome[i] = BIOME_INDEX[b];
      tiles[i] = BIOMES[b].ground;
    }
    temp[i] = Math.round(t * 255);
    moist[i] = Math.round(m * 255);
  }

  // ---- Volcanoes (volcanic preset) ----
  const volcanoes = [];
  if (preset.lavaRivers) {
    const K = Math.round(rng.range(3, 6) * fs);
    for (let k = 0, tries = 0; k < K && tries < 400; tries++) {
      const x = rng.int(8, W - 9), y = rng.int(8, H - 9);
      if (hl[y * W + x] < 0.35) continue;
      volcanoes.push([x, y]);
      k++;
      const r = rng.int(4, 6);
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const d = Math.hypot(dx, dy);
        if (d > r) continue;
        const j = (y + dy) * W + x + dx;
        if (hl[j] < 0) continue;
        tiles[j] = d < 1.6 ? T.LAVA : T.MOUNTAIN;
        e[j] += (1 - d / r) * 0.1;
        elev[j] = Math.max(elev[j], Math.round(200 + (1 - d / r) * 50));
        deco[j] = 0;
      }
    }
  }

  yield { p: 0.6, step: 'rivers' };

  // ---- Rivers & lakes ----
  const riverType = preset.lavaRivers ? T.LAVA : T.SHALLOW;
  const riverCount = Math.round((preset.rivers ?? 1) * (opts.rivers / 50) * W / 14);
  const mark = new Uint8Array(N);
  const sources = [];
  for (const v of volcanoes) sources.push(v);
  for (let tries = 0; sources.length < riverCount + volcanoes.length && tries < riverCount * 60; tries++) {
    const x = rng.int(2, W - 3), y = rng.int(2, H - 3);
    const i = y * W + x;
    if (hl[i] < 0.5 || hl[i] > 0.97) continue;
    if (sources.some(([sx, sy]) => Math.abs(sx - x) + Math.abs(sy - y) < 10)) continue;
    sources.push([x, y]);
  }
  const maxLake = Math.round(W * W / 220);
  const isWaterLike = (tt) => tt === T.DEEP || tt === T.SHALLOW || tt === T.ICE;
  sources.forEach(([sx, sy], idx) => {
    const id = (idx % 250) + 1;
    carveRiver(sx, sy, id);
  });

  function carveRiver(sx, sy, id) {
    let x = sx, y = sy, len = 0;
    const lavaRiver = riverType === T.LAVA;
    while (len++ < W * 3) {
      const i = y * W + x;
      if (len > 1 && (isWaterLike(tiles[i]) || (mark[i] && mark[i] !== id))) break;
      setRiver(i, len);
      mark[i] = id;
      if (lavaRiver && len > W / 6 && hash01(x, y, seed) < 0.04) break; // lava cools and stops
      let best = -1, bestE = Infinity;
      const nb = [i - 1, i + 1, i - W, i + W];
      for (let k = 0; k < 4; k++) {
        const j = nb[k];
        const jx = j % W, jy = (j / W) | 0;
        if (jx < 1 || jy < 1 || jx >= W - 1 || jy >= H - 1) continue;
        if (Math.abs(jx - x) > 1) continue;
        if (mark[j] === id) continue;
        const ev = e[j] + hash01(jx, jy, seed + 7) * 0.003;
        if (ev < bestE) { bestE = ev; best = j; }
      }
      if (best < 0) break;
      if (e[best] > e[i] + 0.0008 && !isWaterLike(tiles[best])) {
        // Basin: fill a lake until it spills.
        const spill = fillLake(i, id);
        if (spill < 0) break;
        x = spill % W; y = (spill / W) | 0;
        continue;
      }
      x = best % W; y = (best / W) | 0;
    }
  }

  function setRiver(i, len) {
    if (tiles[i] === T.SNOW && riverType === T.SHALLOW && len < 3) return; // springs start below peaks
    tiles[i] = riverType;
    deco[i] = 0;
    elev[i] = riverType === T.LAVA ? Math.max(elev[i], 120) : 96;
    // Wider rivers downstream on bigger maps.
    if (W >= 256 && len > 50 && riverType === T.SHALLOW) {
      const j = i + 1;
      if (j % W !== 0 && !isWaterLike(tiles[j]) && TILE_DEFS[tiles[j]].band <= 4) { tiles[j] = T.SHALLOW; deco[j] = 0; elev[j] = 96; }
    }
  }

  function fillLake(start, id) {
    // Lowest-first flood from start; spill where a neighbour is lower than the lake edge.
    const heap = new MinHeap();
    const inLake = new Set();
    heap.push(start, e[start]);
    const seen = new Set([start]);
    while (heap.size) {
      const [i, ev] = heap.pop();
      inLake.add(i);
      const x = i % W, y = (i / W) | 0;
      const nb = [i - 1, i + 1, i - W, i + W];
      for (let k = 0; k < 4; k++) {
        const j = nb[k];
        const jx = j % W, jy = (j / W) | 0;
        if (jx < 1 || jy < 1 || jx >= W - 1 || jy >= H - 1 || Math.abs(jx - x) > 1) continue;
        if (seen.has(j)) continue;
        if (mark[j] === id) { seen.add(j); continue; } // never spill back upstream
        if (e[j] < ev && !inLake.has(j)) {
          for (const l of inLake) { if (!isWaterLike(tiles[l])) { tiles[l] = riverType; deco[l] = 0; elev[l] = riverType === T.LAVA ? elev[l] : 95; } mark[l] = id; }
          return j;
        }
        seen.add(j);
        heap.push(j, Math.max(e[j], ev));
      }
      if (inLake.size >= maxLake) break;
    }
    for (const l of inLake) { if (!isWaterLike(tiles[l])) { tiles[l] = riverType; deco[l] = 0; elev[l] = 95; } mark[l] = id; }
    return -1;
  }

  yield { p: 0.75, step: 'life' };

  // ---- Decorations ----
  const forestF = clamp((preset.forest ?? 1) * (opts.forest / 50), 0, 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    const tt = tiles[i];
    if (TILE_DEFS[tt].water || tt === T.LAVA || tt === T.ICE || deco[i]) continue;
    const b = BIOMES[BIOME_KEYS[biome[i]]];
    if (!b) continue;
    const c = nDeco.fbm(x / W * 14 * fs, y / H * 14 * fs, 3) * 0.5 + 0.5;
    const cluster = smoothstep(0.28, 0.72, c) * 2;
    const r1 = hash01(x, y, seed), r2 = hash01(x, y, seed + 1), r3 = hash01(x, y, seed + 2);
    const pTree = (b.tree || 0) * forestF * cluster;
    if (b.trees.length && r1 < pTree) {
      deco[i] = pickWeighted(b.trees, r2);
      continue;
    }
    let acc = 0;
    if (r3 < (acc += (b.bush || 0) * forestF)) deco[i] = D.BUSH;
    else if (r3 < (acc += (b.berry || 0))) deco[i] = D.BERRY;
    else if (r3 < (acc += (b.flower || 0))) deco[i] = r2 < 0.4 ? D.FLOWER_RED : r2 < 0.75 ? D.FLOWER_YELLOW : D.FLOWER_BLUE;
    else if (r3 < (acc += (b.rock || 0))) deco[i] = D.ROCK;
    else if (r3 < (acc += (b.boulder || 0))) deco[i] = D.BOULDER;
    else if (r3 < (acc += (b.ore || 0))) deco[i] = D.ORE;
    else if (r3 < (acc += (b.reeds || 0))) deco[i] = D.REEDS;
  }

  yield { p: 0.92, step: 'paint' };
  return world;
}

function pickWeighted(list, r) {
  let total = 0;
  for (const [, w] of list) total += w;
  let x = r * total;
  for (const [v, w] of list) { x -= w; if (x <= 0) return v; }
  return list[list.length - 1][0];
}

class MinHeap {
  constructor() { this.k = []; this.v = []; }
  get size() { return this.k.length; }
  push(key, val) {
    const k = this.k, v = this.v;
    k.push(key); v.push(val);
    let i = k.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (v[p] <= v[i]) break;
      [k[p], k[i]] = [k[i], k[p]]; [v[p], v[i]] = [v[i], v[p]];
      i = p;
    }
  }
  pop() {
    const k = this.k, v = this.v;
    const top = [k[0], v[0]];
    const lk = k.pop(), lv = v.pop();
    if (k.length) {
      k[0] = lk; v[0] = lv;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < k.length && v[l] < v[m]) m = l;
        if (r < k.length && v[r] < v[m]) m = r;
        if (m === i) break;
        [k[m], k[i]] = [k[i], k[m]]; [v[m], v[i]] = [v[i], v[m]];
        i = m;
      }
    }
    return top;
  }
}

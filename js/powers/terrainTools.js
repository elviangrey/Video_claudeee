// Terrain painting, raise/lower land, eraser, and nature tools.
// Handlers mutate world arrays, then call game.changed(x0, y0, x1, y1).
import { T, D, TILE_DEFS, DECO_DEFS, BAND_ELEV } from '../world/tiles.js';
import { landTileFor, treeForTile, canPlantTree } from '../world/biomes.js';
import { sfx } from '../audio/sfx.js';

const BAND_TILE = [T.DEEP, T.SHALLOW, T.SAND, null, T.HILLS, T.MOUNTAIN, T.SNOW];

/** Tiles under a brush centred on (cx, cy). */
export function brushTiles(world, cx, cy, size, shape) {
  const r = (size - 1) / 2;
  const out = [];
  const rr = r * r + r * 0.8;
  for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) {
    for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) {
      if (shape === 'round' && dx * dx + dy * dy > rr) continue;
      const x = cx + dx, y = cy + dy;
      if (x < 0 || y < 0 || x >= world.w || y >= world.h) continue;
      out.push(x, y);
    }
  }
  return out;
}

/** Keep a decoration only if it makes sense on the new ground. */
export function compatibleDeco(d, tile) {
  if (!d) return 0;
  const td = TILE_DEFS[tile];
  if (td.water || tile === T.LAVA || tile === T.ICE) return 0;
  const kind = DECO_DEFS[d].kind;
  if (kind === 'rock' || kind === 'ore') return d;
  if (kind === 'tree') {
    if (tile === T.MOUNTAIN) return 0;
    if (tile === T.SNOW || tile === T.TUNDRA) return (d === D.SNOWPINE || d === D.PINE || d === D.DEAD) ? d : 0;
    if (tile === T.DESERT || tile === T.SAND) return (d === D.CACTUS || d === D.PALM || d === D.DEAD) ? d : 0;
    if (d === D.CACTUS) return tile === T.SAVANNA ? d : 0;
    return d;
  }
  if (d === D.REEDS) return tile === T.SWAMP ? d : 0;
  return td.fertile > 0 ? d : 0;
}

function jitterElev(band, x, y) {
  return Math.max(0, Math.min(255, BAND_ELEV[band] + (((x * 73856093) ^ (y * 19349663)) >>> 0) % 9 - 4));
}

/** Set a tile, fixing elevation and decorations. Returns true if it changed. */
export function setTile(world, x, y, tile) {
  const i = y * world.w + x;
  const old = world.tiles[i];
  if (old === tile) return false;
  world.tiles[i] = tile;
  const ob = TILE_DEFS[old].band, nb = TILE_DEFS[tile].band;
  if (ob !== nb) world.elev[i] = jitterElev(nb, x, y);
  world.deco[i] = compatibleDeco(world.deco[i], tile);
  return true;
}

function bounds(list) {
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  for (let k = 0; k < list.length; k += 2) {
    const x = list[k], y = list[k + 1];
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return [x0, y0, x1, y1];
}

function tileColor(tile) { return TILE_DEFS[tile].colors; }

function puff(game, cx, cy, tile, n = 5) {
  const cols = tileColor(tile);
  game.particles.burst(cx * 8 + 4, cy * 8 + 4, n, { color: [cols[0], cols[2], cols[1]], speed: 22, life: 0.5, up: 10, gravity: 40, spread: 6 });
}

// ---------- Handlers ----------

function paintTile(game, tool, cx, cy) {
  const w = game.world;
  const list = brushTiles(w, cx, cy, game.brush.size, game.brush.shape);
  let any = false;
  for (let k = 0; k < list.length; k += 2) {
    const x = list[k], y = list[k + 1];
    if (setTile(w, x, y, tool.tile)) {
      any = true;
      if (tool.tile === T.FOREST && !w.deco[y * w.w + x] && Math.random() < 0.45) w.deco[y * w.w + x] = treeForTile(T.FOREST, Math.random());
    } else if (tool.tile === T.FOREST && !w.deco[y * w.w + x] && Math.random() < 0.15) {
      w.deco[y * w.w + x] = treeForTile(T.FOREST, Math.random());
      any = true;
    }
  }
  if (!any) return;
  game.changed(...bounds(list));
  if (tool.tile === T.LAVA) {
    game.particles.burst(cx * 8 + 4, cy * 8 + 2, 6, { color: ['#ffb02e', '#ff5a10', '#ffe066'], speed: 26, life: 0.6, up: 25, gravity: 50 });
    game.particles.burst(cx * 8 + 4, cy * 8, 3, { color: ['#555', '#777'], speed: 6, life: 1.2, up: 14, drag: 1, size: 2 });
  } else if (TILE_DEFS[tool.tile].water) {
    game.particles.burst(cx * 8 + 4, cy * 8 + 4, 6, { color: ['#ffffff', '#bfe5ff', '#7fc0f0'], speed: 26, life: 0.45, up: 20, gravity: 70 });
  } else puff(game, cx, cy, tool.tile);
  sfx.paint(tool.sound || 'land');
}

function shiftBand(game, tool, cx, cy, stroke, dir) {
  const w = game.world;
  const list = brushTiles(w, cx, cy, game.brush.size, game.brush.shape);
  const now = performance.now();
  let any = false;
  for (let k = 0; k < list.length; k += 2) {
    const x = list[k], y = list[k + 1];
    const i = y * w.w + x;
    const last = stroke && stroke.cool.get(i);
    if (last && now - last < 240) continue;
    const t = w.tiles[i];
    let band = TILE_DEFS[t].band;
    if (t === T.ICE) band = 1;
    const nb = Math.max(0, Math.min(6, band + dir));
    if (nb === band) continue;
    let nt = BAND_TILE[nb];
    if (nt === null) nt = landTileFor(w.temp[i] / 255, w.moist[i] / 255);
    if (nb === 4 && w.temp[i] / 255 > 0.7 && w.moist[i] / 255 < 0.3) nt = T.DESERT;
    setTile(w, x, y, nt);
    w.elev[i] = jitterElev(nb, x, y);
    if (stroke) stroke.cool.set(i, now);
    any = true;
  }
  if (!any) return;
  game.changed(...bounds(list));
  puff(game, cx, cy, w.tiles[cy * w.w + cx], 7);
  if (game.brush.size >= 5) game.camera.addShake(1.5 * game.app.dpr);
  sfx.rumble();
}

function erase(game, tool, cx, cy) {
  const w = game.world;
  const list = brushTiles(w, cx, cy, game.brush.size, game.brush.shape);
  let any = false;
  for (let k = 0; k < list.length; k += 2) {
    const x = list[k], y = list[k + 1];
    const i = y * w.w + x;
    if (w.deco[i]) { w.deco[i] = 0; any = true; }
    const t = w.tiles[i];
    if (t === T.LAVA || t === T.BURNT) { setTile(w, x, y, landTileFor(w.temp[i] / 255, w.moist[i] / 255)); any = true; }
    else if (t === T.ICE) { setTile(w, x, y, T.SHALLOW); any = true; }
  }
  if (!any) return;
  game.changed(...bounds(list));
  game.particles.burst(cx * 8 + 4, cy * 8 + 4, 6, { color: ['#ffffff', '#ffd6e0'], speed: 18, life: 0.4, up: 8 });
  sfx.paint('land');
}

function plantTree(game, tool, cx, cy) {
  const w = game.world;
  const list = brushTiles(w, cx, cy, game.brush.size, game.brush.shape);
  const density = list.length <= 2 ? 1 : 0.35;
  let any = false;
  for (let k = 0; k < list.length; k += 2) {
    const x = list[k], y = list[k + 1];
    const i = y * w.w + x;
    const d = w.deco[i];
    if (d && DECO_DEFS[d].kind !== 'flower' && d !== D.SAPLING) continue;
    if (!canPlantTree(tool.deco, w.tiles[i])) continue;
    if (Math.random() > density) continue;
    w.deco[i] = tool.deco;
    any = true;
  }
  if (!any) return;
  game.changed(...bounds(list));
  game.particles.burst(cx * 8 + 4, cy * 8 + 2, 6, { color: ['#8fe060', '#ffffff', '#4fae37'], speed: 18, life: 0.6, up: 18, gravity: 20 });
  sfx.plant();
}

function scatter(game, cx, cy, chance, pick, color) {
  const w = game.world;
  const list = brushTiles(w, cx, cy, game.brush.size, game.brush.shape);
  let any = false;
  for (let k = 0; k < list.length; k += 2) {
    const x = list[k], y = list[k + 1];
    const i = y * w.w + x;
    if (w.deco[i] || Math.random() > (list.length <= 2 ? 1 : chance)) continue;
    const d = pick(w.tiles[i], i);
    if (!d) continue;
    w.deco[i] = d;
    any = true;
  }
  if (!any) return;
  game.changed(...bounds(list));
  game.particles.burst(cx * 8 + 4, cy * 8 + 2, 5, { color, speed: 16, life: 0.6, up: 14, gravity: 20 });
  sfx.plant();
}

function growForest(game, tool, cx, cy) {
  scatter(game, cx, cy, 0.3, (tile) => treeForTile(tile, Math.random()), ['#8fe060', '#ffe14a', '#4fae37']);
}

function plantBush(game, tool, cx, cy) {
  scatter(game, cx, cy, 0.3, (tile) => (TILE_DEFS[tile].fertile > 0 ? (Math.random() < 0.6 ? D.BERRY : D.BUSH) : 0), ['#e8304a', '#8fe060']);
}

function plantFlowers(game, tool, cx, cy) {
  scatter(game, cx, cy, 0.35, (tile) => {
    if (TILE_DEFS[tile].fertile <= 0) return 0;
    const r = Math.random();
    return r < 0.4 ? D.FLOWER_RED : r < 0.75 ? D.FLOWER_YELLOW : D.FLOWER_BLUE;
  }, ['#ff4a5a', '#ffe14a', '#8aa8ff']);
}

const GRASSABLE = new Set([T.SOIL, T.BURNT, T.SAND, T.DESERT, T.TUNDRA, T.SAVANNA, T.SWAMP]);
function grassSeed(game, tool, cx, cy) {
  const w = game.world;
  const list = brushTiles(w, cx, cy, game.brush.size, game.brush.shape);
  let any = false;
  for (let k = 0; k < list.length; k += 2) {
    const x = list[k], y = list[k + 1];
    if (GRASSABLE.has(w.tiles[y * w.w + x]) && setTile(w, x, y, T.GRASS)) any = true;
  }
  if (!any) return;
  game.changed(...bounds(list));
  game.particles.burst(cx * 8 + 4, cy * 8 + 2, 6, { color: ['#c8a070', '#8fe060'], speed: 16, life: 0.5, up: 10, gravity: 40 });
  sfx.plant();
}

const NOT_FERTILE = new Set([T.MOUNTAIN, T.SNOW, T.LAVA, T.ICE, T.DEEP, T.SHALLOW]);
function fertileSoil(game, tool, cx, cy) {
  const w = game.world;
  const list = brushTiles(w, cx, cy, game.brush.size, game.brush.shape);
  let any = false;
  for (let k = 0; k < list.length; k += 2) {
    const x = list[k], y = list[k + 1];
    if (!NOT_FERTILE.has(w.tiles[y * w.w + x]) && setTile(w, x, y, T.SOIL)) any = true;
  }
  if (!any) return;
  game.changed(...bounds(list));
  puff(game, cx, cy, T.SOIL);
  sfx.paint('land');
}

function rainCloud(game, tool, cx, cy, stroke) {
  const now = performance.now();
  if (stroke && stroke.lastSpawn && now - stroke.lastSpawn < 450) return;
  if (stroke) stroke.lastSpawn = now;
  game.spawnRainCloud(cx * 8 + 4, cy * 8 + 4);
}

/** What rain does to one tile. Used by rain clouds (and weather later). */
export function rainOnTile(game, x, y) {
  const w = game.world;
  const i = y * w.w + x;
  const t = w.tiles[i];
  const r = Math.random();
  let changed = false;
  if (t === T.LAVA) {
    if (r < 0.1) { setTile(w, x, y, T.MOUNTAIN); changed = true; }
    game.particles.burst(x * 8 + 4, y * 8 + 2, 2, { color: ['#e8e8e8', '#bbbbbb'], speed: 6, life: 1, up: 14, drag: 1, size: 2 });
  } else if (t === T.BURNT) { if (r < 0.25) { setTile(w, x, y, T.SOIL); changed = true; } }
  else if (t === T.SOIL) { if (r < 0.05) { setTile(w, x, y, T.GRASS); changed = true; } }
  else if (t === T.DESERT) { if (r < 0.01) { setTile(w, x, y, T.SAVANNA); changed = true; } }
  else if (TILE_DEFS[t].fertile > 0) {
    const d = w.deco[i];
    if (d === D.SAPLING && r < 0.3) { w.deco[i] = treeForTile(t, Math.random()) || D.OAK; changed = true; }
    else if (!d && r < 0.012) { w.deco[i] = [D.FLOWER_RED, D.FLOWER_YELLOW, D.FLOWER_BLUE][(Math.random() * 3) | 0]; changed = true; }
    else if (!d && r < 0.02) { w.deco[i] = D.SAPLING; changed = true; }
  }
  if (changed) game.changed(x, y, x, y);
}

/** tool id -> handler(game, tool, tx, ty, stroke) */
export function terrainHandler(tool) {
  if (tool.tab === 'terrain') {
    if (tool.tile !== undefined) return paintTile;
    if (tool.id === 't_raise') return (g, tl, x, y, s) => shiftBand(g, tl, x, y, s, +1);
    if (tool.id === 't_lower') return (g, tl, x, y, s) => shiftBand(g, tl, x, y, s, -1);
    if (tool.id === 't_eraser') return erase;
  }
  if (tool.tab === 'nature') {
    if (tool.deco) return plantTree;
    return { n_forest: growForest, n_bush: plantBush, n_flowers: plantFlowers, n_grass: grassSeed, n_fertile: fertileSoil, n_rain: rainCloud }[tool.id] || null;
  }
  return null;
}

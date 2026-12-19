// Climate -> biome helpers.
import { BIOMES, BIOME_TABLE, TEMP_BANDS, MOIST_BANDS, TILE_TREES, TREE_GROUNDS } from '../data/biomeDefs.js';
import { T, TILE_DEFS } from './tiles.js';

export function band(v, cuts) {
  let i = 0;
  while (i < cuts.length && v >= cuts[i]) i++;
  return i;
}

/** temp, moist in 0..1 -> biome key for lowland. */
export function climateBiome(temp, moist) {
  return BIOME_TABLE[band(temp, TEMP_BANDS)][band(moist, MOIST_BANDS)];
}

/** Ground tile used when land is raised from sand / painted generically. */
export function landTileFor(temp, moist) {
  const b = climateBiome(temp, moist);
  return BIOMES[b].ground === T.FOREST ? T.GRASS : BIOMES[b].ground;
}

/** Pick a tree type suited to a ground tile. r in 0..1. Returns 0 if nothing grows. */
export function treeForTile(tile, r) {
  const list = TILE_TREES[tile];
  if (!list || !list.length) return 0;
  let total = 0;
  for (const [, w] of list) total += w;
  let x = r * total;
  for (const [d, w] of list) { x -= w; if (x <= 0) return d; }
  return list[list.length - 1][0];
}

/** Can this tree be planted on this ground? */
export function canPlantTree(deco, tile) {
  const td = TILE_DEFS[tile];
  if (td.water || tile === T.LAVA || tile === T.ICE) return false;
  const allowed = TREE_GROUNDS[deco];
  return !allowed || allowed.includes(tile);
}

// Biomes, the climate lookup table, and world type presets.
import { T, D } from '../world/tiles.js';

// Densities are probabilities per land tile. trees: weighted [deco, weight].
export const BIOMES = {
  tundra:    { ground: T.TUNDRA,  trees: [[D.SNOWPINE, 1]], tree: 0.05, bush: 0.0, flower: 0.0, rock: 0.025, reeds: 0 },
  taiga:     { ground: T.FOREST,  trees: [[D.PINE, 0.6], [D.SNOWPINE, 0.4]], tree: 0.42, bush: 0.02, flower: 0.0, rock: 0.01 },
  grassland: { ground: T.GRASS,   trees: [[D.OAK, 0.85], [D.AUTUMN, 0.15]], tree: 0.05, bush: 0.02, berry: 0.01, flower: 0.06, rock: 0.006 },
  forest:    { ground: T.FOREST,  trees: [[D.OAK, 0.6], [D.AUTUMN, 0.25], [D.PINE, 0.15]], tree: 0.5, bush: 0.03, berry: 0.01, flower: 0.01, rock: 0.004 },
  savanna:   { ground: T.SAVANNA, trees: [[D.ACACIA, 1]], tree: 0.035, bush: 0.02, flower: 0.006, rock: 0.008 },
  desert:    { ground: T.DESERT,  trees: [[D.CACTUS, 1]], tree: 0.02, rock: 0.012 },
  jungle:    { ground: T.JUNGLE,  trees: [[D.JUNGLE, 0.7], [D.PALM, 0.3]], tree: 0.55, bush: 0.05, berry: 0.02, flower: 0.02 },
  swamp:     { ground: T.SWAMP,   trees: [[D.DEAD, 0.45], [D.OAK, 0.35], [D.MUSHROOM, 0.2]], tree: 0.12, reeds: 0.16, bush: 0.02 },
  mushroom:  { ground: T.FOREST,  trees: [[D.MUSHROOM, 1]], tree: 0.3, flower: 0.02, bush: 0.02 },
  beach:     { ground: T.SAND,    trees: [[D.PALM, 1]], tree: 0.02, rock: 0.006 },
  coldbeach: { ground: T.TUNDRA,  trees: [], tree: 0, rock: 0.02 },
  hills:     { ground: T.HILLS,   trees: [[D.PINE, 0.6], [D.OAK, 0.4]], tree: 0.07, rock: 0.04, ore: 0.008, flower: 0.01 },
  dunes:     { ground: T.DESERT,  trees: [[D.CACTUS, 1]], tree: 0.01, rock: 0.04, boulder: 0.015, ore: 0.006 },
  mountain:  { ground: T.MOUNTAIN, trees: [], tree: 0, rock: 0.07, boulder: 0.03, ore: 0.03 },
  snow:      { ground: T.SNOW,    trees: [[D.SNOWPINE, 1]], tree: 0.01, rock: 0.02 },
  ash:       { ground: T.BURNT,   trees: [[D.DEAD, 1]], tree: 0.03, rock: 0.05, boulder: 0.02 },
};

// [temperature band][moisture band]. Bands: cold, cool, warm, hot / dry, semi, wet, soaked.
export const BIOME_TABLE = [
  ['tundra', 'tundra', 'taiga', 'taiga'],
  ['grassland', 'grassland', 'forest', 'forest'],
  ['savanna', 'grassland', 'forest', 'swamp'],
  ['desert', 'savanna', 'jungle', 'jungle'],
];
export const TEMP_BANDS = [0.28, 0.48, 0.68];
export const MOIST_BANDS = [0.3, 0.5, 0.68];

// Trees that "Grow Forest" plants on each ground tile.
export const TILE_TREES = {
  [T.GRASS]: [[D.OAK, 0.8], [D.AUTUMN, 0.2]],
  [T.SOIL]: [[D.OAK, 1]],
  [T.FOREST]: [[D.OAK, 0.55], [D.AUTUMN, 0.25], [D.PINE, 0.2]],
  [T.HILLS]: [[D.PINE, 0.7], [D.OAK, 0.3]],
  [T.SAVANNA]: [[D.ACACIA, 1]],
  [T.DESERT]: [[D.CACTUS, 1]],
  [T.JUNGLE]: [[D.JUNGLE, 0.7], [D.PALM, 0.3]],
  [T.SWAMP]: [[D.DEAD, 0.4], [D.MUSHROOM, 0.3], [D.OAK, 0.3]],
  [T.TUNDRA]: [[D.SNOWPINE, 1]],
  [T.SNOW]: [[D.SNOWPINE, 1]],
  [T.SAND]: [[D.PALM, 1]],
};

// Which ground tiles each tree may be planted on (null = any land but lava).
export const TREE_GROUNDS = {
  [D.CACTUS]: [T.DESERT, T.SAND, T.SAVANNA],
  [D.PALM]: [T.SAND, T.JUNGLE, T.GRASS, T.SAVANNA, T.DESERT],
};

// World type presets. Values are added on top of the sliders.
export const WORLD_PRESETS = {
  continents:  { shape: 'continents',  water: 0.56, mtn: 1.0, temp: 0, moist: 0, rivers: 1.0, forest: 1.0 },
  archipelago: { shape: 'archipelago', water: 0.70, mtn: 0.5, temp: 0.06, moist: 0.08, rivers: 0.35, forest: 1.0, beach: 2 },
  pangaea:     { shape: 'pangaea',     water: 0.36, mtn: 1.1, temp: 0, moist: 0, rivers: 1.3, forest: 1.0 },
  island:      { shape: 'island',      water: 0.82, mtn: 0.8, temp: 0.06, moist: 0.05, rivers: 0.5, forest: 1.0, beach: 1.5 },
  desert:      { shape: 'continents',  water: 0.42, mtn: 0.9, temp: 0.42, moist: -0.45, rivers: 0.35, forest: 0.4 },
  frozen:      { shape: 'continents',  water: 0.50, mtn: 1.0, temp: -0.6, moist: 0.05, rivers: 0.7, forest: 0.8, iceSea: true },
  volcanic:    { shape: 'continents',  water: 0.45, mtn: 1.7, temp: 0.12, moist: -0.15, rivers: 0.8, forest: 0.35, lavaRivers: true, ash: true },
  jungle:      { shape: 'continents',  water: 0.50, mtn: 0.9, temp: 0.32, moist: 0.5, rivers: 1.4, forest: 1.5 },
  ocean:       { shape: 'ocean' },
  flat:        { shape: 'flat' },
};
export const PRESET_ORDER = ['continents', 'archipelago', 'pangaea', 'island', 'desert', 'frozen', 'volcanic', 'jungle', 'ocean', 'flat'];

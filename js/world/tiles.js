// Terrain tile types and decoration types. Data-driven: add a tile by adding
// an entry here (and a tool in powerDefs.js if you want to paint it).

export const T = {
  DEEP: 0, SHALLOW: 1, SAND: 2, GRASS: 3, SOIL: 4, FOREST: 5, HILLS: 6, MOUNTAIN: 7,
  SNOW: 8, DESERT: 9, SAVANNA: 10, TUNDRA: 11, SWAMP: 12, LAVA: 13, BURNT: 14, ICE: 15, JUNGLE: 16,
};

// band: height step used by raise/lower land. 0 deep .. 6 snow peak.
// ramp: colours dark -> light used by the pixel shader. base: resting index.
// light: how strongly slopes are lit. tex: texture style.
// colors (4 shades: base, dark, light, accent) are derived for icons/minimap.
export const TILE_DEFS = [];
function def(id, d) {
  const o = Object.assign({ id, water: false, walkable: true, band: 3, flammable: 0, fertile: 0, tex: 'plain', light: 0.6 }, d);
  const r = o.ramp, b = Math.round(o.base);
  const at = (k) => r[Math.max(0, Math.min(r.length - 1, k))];
  o.colors = [at(b), at(b - 1), at(b + 1), at(b - 2)];
  TILE_DEFS[id] = o;
}

const WATER = ['#0f2658', '#14306c', '#1a3c82', '#204a98', '#2759ac', '#2f6bbd', '#3a80ca', '#4996d3', '#5cadda', '#77c4e0'];
def(T.DEEP,     { key: 'deep',     band: 0, water: true, walkable: false, tex: 'water', light: 0, ramp: WATER, base: 3 });
def(T.SHALLOW,  { key: 'shallow',  band: 1, water: true, walkable: false, tex: 'water', light: 0, ramp: WATER, base: 7 });
def(T.SAND,     { key: 'sand',     band: 2, tex: 'sand', light: 0.5, ramp: ['#a8864e', '#bf9d5e', '#d2b270', '#e0c588', '#ebd59f', '#f4e4b8', '#fbf0d0'], base: 3.4 });
def(T.GRASS,    { key: 'grass',    flammable: 0.5, fertile: 0.6, tex: 'grass', ramp: ['#2a5e2a', '#336f2f', '#3d8135', '#48933b', '#55a542', '#64b64a', '#79c656', '#94d668'], base: 3.6 });
def(T.SOIL,     { key: 'soil',     fertile: 1, tex: 'soil', ramp: ['#40261a', '#523020', '#643c27', '#774a30', '#8a5939', '#9c6943', '#ad7a50'], base: 3.2 });
def(T.FOREST,   { key: 'forest',   flammable: 0.7, fertile: 0.4, tex: 'forest', ramp: ['#1d4520', '#245325', '#2c622b', '#357232', '#3f8239', '#4b9342', '#5aa44c'], base: 3 });
def(T.HILLS,    { key: 'hills',    band: 4, flammable: 0.3, fertile: 0.2, tex: 'grass', light: 0.9, ramp: ['#46582a', '#556a30', '#657d37', '#77903f', '#89a249', '#9db455', '#b2c564', '#c6d478'], base: 3.4 });
def(T.MOUNTAIN, { key: 'mountain', band: 5, tex: 'rock', light: 1.15, ramp: ['#2c2b33', '#393841', '#47474f', '#57575f', '#686970', '#7b7d84', '#909299', '#a7a9ae', '#c0c1c5'], base: 4 });
def(T.SNOW,     { key: 'snow',     band: 6, tex: 'snow', light: 1.0, ramp: ['#7d8fb2', '#93a6c6', '#a9bcd8', '#c0d1e6', '#d6e3f1', '#e9f1f9', '#f8fbfe', '#ffffff'], base: 5 });
def(T.DESERT,   { key: 'desert',   tex: 'dune', light: 0.6, ramp: ['#ad7134', '#c0833d', '#d09647', '#dea953', '#e9bb62', '#f1cc75', '#f7dc8f', '#fce9ad'], base: 3.8 });
def(T.SAVANNA,  { key: 'savanna',  flammable: 0.8, fertile: 0.3, tex: 'dry', ramp: ['#6f7228', '#82842f', '#959737', '#a8a940', '#bab94b', '#cbc85a', '#d9d66e', '#e6e388'], base: 3.6 });
def(T.TUNDRA,   { key: 'tundra',   fertile: 0.1, tex: 'tundra', ramp: ['#5b6866', '#6b7976', '#7d8b87', '#909e99', '#a4b1ac', '#b9c6c1', '#d0dbd7', '#e8f0ee'], base: 3.2 });
def(T.SWAMP,    { key: 'swamp',    fertile: 0.2, tex: 'swamp', ramp: ['#263826', '#2e442c', '#375133', '#415e3a', '#4c6c42', '#597a4b', '#678955'], base: 3 });
def(T.LAVA,     { key: 'lava',     walkable: false, tex: 'lava', light: 0, ramp: ['#4a1006', '#781a08', '#a8280a', '#d33f0e', '#ef5d16', '#fb8020', '#ffa532', '#ffc955', '#ffe68c', '#fff6c8'], base: 5 });
def(T.BURNT,    { key: 'burnt',    tex: 'ash', ramp: ['#18161a', '#211e21', '#2b2729', '#363032', '#423a3a', '#4f4542', '#5d514c'], base: 2.6 });
def(T.ICE,      { key: 'ice',      band: 1, tex: 'ice', light: 0.4, ramp: ['#6aa2c6', '#82b6d6', '#9bc9e3', '#b4daee', '#cae7f5', '#def1fa', '#f0f9fd', '#ffffff'], base: 4 });
def(T.JUNGLE,   { key: 'jungle',   flammable: 0.4, fertile: 0.5, tex: 'forest', ramp: ['#163f1f', '#1b4e25', '#215e2b', '#286f31', '#2f8038', '#389240', '#43a449', '#52b555'], base: 3.2 });

export const TILE_COUNT = TILE_DEFS.length;

// Band -> default tile when raising/lowering, and elevation centre per band.
export const BAND_ELEV = [40, 90, 106, 135, 178, 210, 240];
export const LAND_BAND = 3;

export function isWater(type) { return type === T.DEEP || type === T.SHALLOW; }
export function isLand(type) { return !TILE_DEFS[type].water; }

// ---- Decorations: trees, bushes, flowers, rocks... ----
export const D = {
  NONE: 0,
  OAK: 1, AUTUMN: 2, PINE: 3, SNOWPINE: 4, PALM: 5, CACTUS: 6, ACACIA: 7, JUNGLE: 8, DEAD: 9, MUSHROOM: 10,
  BUSH: 11, BERRY: 12, FLOWER_RED: 13, FLOWER_YELLOW: 14, FLOWER_BLUE: 15,
  ROCK: 16, BOULDER: 17, ORE: 18, SAPLING: 19, REEDS: 20,
};

// kind: tree | bush | flower | rock | ore | plant. wood/stone/gold/food: resources (Phase 5).
export const DECO_DEFS = [];
function ddef(id, d) { DECO_DEFS[id] = Object.assign({ id, flammable: 0, blocks: false, wood: 0, stone: 0, gold: 0, food: 0 }, d); }
ddef(D.OAK,       { key: 'oak',      kind: 'tree', flammable: 0.8, wood: 3, mini: '#2e7a25' });
ddef(D.AUTUMN,    { key: 'autumn',   kind: 'tree', flammable: 0.9, wood: 3, mini: '#c4541a' });
ddef(D.PINE,      { key: 'pine',     kind: 'tree', flammable: 0.9, wood: 3, mini: '#1c5a2d' });
ddef(D.SNOWPINE,  { key: 'snowpine', kind: 'tree', flammable: 0.6, wood: 3, mini: '#2e5e45' });
ddef(D.PALM,      { key: 'palm',     kind: 'tree', flammable: 0.7, wood: 2, food: 1, mini: '#3f9a2e' });
ddef(D.CACTUS,    { key: 'cactus',   kind: 'tree', flammable: 0.2, wood: 1, mini: '#2b6b2e' });
ddef(D.ACACIA,    { key: 'acacia',   kind: 'tree', flammable: 0.9, wood: 2, mini: '#5e7d24' });
ddef(D.JUNGLE,    { key: 'jungle',   kind: 'tree', flammable: 0.6, wood: 4, mini: '#137a2e' });
ddef(D.DEAD,      { key: 'dead',     kind: 'tree', flammable: 1.0, wood: 1, mini: '#4a3a30' });
ddef(D.MUSHROOM,  { key: 'mushroom', kind: 'tree', flammable: 0.3, wood: 1, food: 2, mini: '#8a4ad8', glow: true });
ddef(D.BUSH,      { key: 'bush',     kind: 'bush', flammable: 0.9, wood: 1, mini: null });
ddef(D.BERRY,     { key: 'berry',    kind: 'bush', flammable: 0.9, food: 3, mini: null });
ddef(D.FLOWER_RED,    { key: 'flowerRed',    kind: 'flower', flammable: 1, mini: null });
ddef(D.FLOWER_YELLOW, { key: 'flowerYellow', kind: 'flower', flammable: 1, mini: null });
ddef(D.FLOWER_BLUE,   { key: 'flowerBlue',   kind: 'flower', flammable: 1, mini: null });
ddef(D.ROCK,      { key: 'rock',     kind: 'rock', stone: 2, mini: null });
ddef(D.BOULDER,   { key: 'boulder',  kind: 'rock', stone: 5, blocks: true, mini: '#55575d' });
ddef(D.ORE,       { key: 'ore',      kind: 'ore', stone: 2, gold: 4, blocks: true, mini: '#d8b23a' });
ddef(D.SAPLING,   { key: 'sapling',  kind: 'plant', flammable: 1, mini: null });
ddef(D.REEDS,     { key: 'reeds',    kind: 'plant', flammable: 0.6, mini: null });

export function isTree(d) { return d > 0 && DECO_DEFS[d] && DECO_DEFS[d].kind === 'tree'; }

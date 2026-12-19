// Terrain tile types and decoration types. Data-driven: add a tile by adding
// an entry here (and a tool in powerDefs.js if you want to paint it).

export const T = {
  DEEP: 0, SHALLOW: 1, SAND: 2, GRASS: 3, SOIL: 4, FOREST: 5, HILLS: 6, MOUNTAIN: 7,
  SNOW: 8, DESERT: 9, SAVANNA: 10, TUNDRA: 11, SWAMP: 12, LAVA: 13, BURNT: 14, ICE: 15, JUNGLE: 16,
};

// band: height step used by raise/lower land. 0 deep .. 6 snow peak.
// tex: texture style. block: dither block size. colors: 4 shades (base, dark, light, accent).
export const TILE_DEFS = [];
function def(id, d) { TILE_DEFS[id] = Object.assign({ id, water: false, walkable: true, band: 3, flammable: 0, fertile: 0, block: 2, tex: 'plain' }, d); }

def(T.DEEP,     { key: 'deep',     band: 0, water: true, walkable: false, tex: 'water', colors: ['#1f4594', '#1a3b84', '#2550a4', '#1c3f8c'] });
def(T.SHALLOW,  { key: 'shallow',  band: 1, water: true, walkable: false, tex: 'water', colors: ['#3d8ad8', '#357cc8', '#4a9ae6', '#58a8ee'] });
def(T.SAND,     { key: 'sand',     band: 2, tex: 'speck', colors: ['#ecd9a2', '#dcc68c', '#f6e7b9', '#cdb67a'] });
def(T.GRASS,    { key: 'grass',    flammable: 0.5, fertile: 0.6, tex: 'grass', colors: ['#5fbb3c', '#52a833', '#6fcd49', '#47992c'] });
def(T.SOIL,     { key: 'soil',     fertile: 1, tex: 'speck', colors: ['#8d5d36', '#7c502d', '#9e6c41', '#6d4527'] });
def(T.FOREST,   { key: 'forest',   flammable: 0.7, fertile: 0.4, tex: 'grass', colors: ['#3f8f2e', '#357f27', '#4a9e37', '#2d7022'] });
def(T.HILLS,    { key: 'hills',    band: 4, flammable: 0.3, fertile: 0.2, tex: 'grass', colors: ['#8c9b45', '#7c8a3c', '#9dad52', '#6e7c34'] });
def(T.MOUNTAIN, { key: 'mountain', band: 5, block: 3, tex: 'rock', colors: ['#6e7077', '#5c5e65', '#868990', '#4c4e55'] });
def(T.SNOW,     { key: 'snow',     band: 6, tex: 'speck', colors: ['#f2f6fb', '#dde5ef', '#ffffff', '#c9d5e3'] });
def(T.DESERT,   { key: 'desert',   tex: 'dune', colors: ['#f0c95a', '#e2b84a', '#f8d97a', '#d6a83e'] });
def(T.SAVANNA,  { key: 'savanna',  flammable: 0.8, fertile: 0.3, tex: 'grass', colors: ['#bcc451', '#aab444', '#ccd462', '#9aa33a'] });
def(T.TUNDRA,   { key: 'tundra',   fertile: 0.1, tex: 'speck', colors: ['#a9b9bf', '#98a9b1', '#bccbd0', '#8a9ba3'] });
def(T.SWAMP,    { key: 'swamp',    fertile: 0.2, tex: 'swamp', colors: ['#516d3b', '#465f33', '#5d7a44', '#3a5a4a'] });
def(T.LAVA,     { key: 'lava',     walkable: false, tex: 'lava', block: 2, colors: ['#ff7a1a', '#e6500e', '#ffb02e', '#ffe066'] });
def(T.BURNT,    { key: 'burnt',    tex: 'speck', colors: ['#3b3633', '#322d2a', '#48413c', '#5a4a40'] });
def(T.ICE,      { key: 'ice',      band: 1, tex: 'ice', colors: ['#bfe5f4', '#a9d6ea', '#dff4fc', '#ffffff'] });
def(T.JUNGLE,   { key: 'jungle',   flammable: 0.4, fertile: 0.5, tex: 'grass', colors: ['#2f9a3a', '#278632', '#3cae48', '#1f7429'] });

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

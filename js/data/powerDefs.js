// Every god tool, grouped by toolbar tab. Data-driven: add a tool here, give
// it a name in strings.js and a handler in powers.js.
//
// kind:  brush  - paint while dragging (uses brush size/shape if brush:true)
//        spawn  - tap/drag to place things
//        single - tap a target
//        toggle - flips a view option (key)
//        panel  - opens an info window (panel)
// icon:  { tile, glyph } | { deco } | { unit } | { art }
// repeat: ms between re-applications while the finger is held still.
import { T, D } from '../world/tiles.js';

export const TABS = ['terrain', 'civ', 'animals', 'nature', 'creatures', 'disasters', 'powers', 'world'];

const paint = (id, tile, extra = {}) => ({ id, tab: 'terrain', kind: 'brush', brush: true, tile, icon: { tile }, sound: 'land', ...extra });

export const TOOLS = [
  // ---- Terrain ----
  paint('t_deep', T.DEEP, { sound: 'water' }),
  paint('t_shallow', T.SHALLOW, { sound: 'water' }),
  paint('t_sand', T.SAND),
  paint('t_grass', T.GRASS),
  paint('t_soil', T.SOIL),
  paint('t_forest', T.FOREST),
  paint('t_hills', T.HILLS),
  paint('t_mountain', T.MOUNTAIN),
  paint('t_snow', T.SNOW),
  paint('t_desert', T.DESERT),
  paint('t_savanna', T.SAVANNA),
  paint('t_tundra', T.TUNDRA),
  paint('t_jungle', T.JUNGLE),
  paint('t_swamp', T.SWAMP),
  paint('t_ice', T.ICE),
  paint('t_lava', T.LAVA, { sound: 'lava' }),
  { id: 't_raise', tab: 'terrain', kind: 'brush', brush: true, icon: { tile: T.HILLS, glyph: 'up' }, repeat: 260, sound: 'rumble' },
  { id: 't_lower', tab: 'terrain', kind: 'brush', brush: true, icon: { tile: T.SHALLOW, glyph: 'down' }, repeat: 260, sound: 'rumble' },
  { id: 't_eraser', tab: 'terrain', kind: 'brush', brush: true, icon: { art: 'eraser' }, sound: 'land' },

  // ---- Civilizations ----
  { id: 'c_human', tab: 'civ', kind: 'spawn', race: 'human', icon: { unit: 'human' } },
  { id: 'c_elf', tab: 'civ', kind: 'spawn', race: 'elf', icon: { unit: 'elf' } },
  { id: 'c_dwarf', tab: 'civ', kind: 'spawn', race: 'dwarf', icon: { unit: 'dwarf' } },
  { id: 'c_orc', tab: 'civ', kind: 'spawn', race: 'orc', icon: { unit: 'orc' } },
  { id: 'c_puffcap', tab: 'civ', kind: 'spawn', race: 'puffcap', icon: { unit: 'puffcap' } },

  // ---- Animals ----
  ...['sheep', 'cow', 'chicken', 'rabbit', 'deer', 'cat', 'dog', 'wolf', 'bear', 'fox', 'fish', 'crab'].map((a) => (
    { id: 'a_' + a, tab: 'animals', kind: 'spawn', animal: a, icon: { art: a } })),

  // ---- Nature ----
  { id: 'n_oak', tab: 'nature', kind: 'brush', brush: true, deco: D.OAK, icon: { deco: D.OAK } },
  { id: 'n_autumn', tab: 'nature', kind: 'brush', brush: true, deco: D.AUTUMN, icon: { deco: D.AUTUMN } },
  { id: 'n_pine', tab: 'nature', kind: 'brush', brush: true, deco: D.PINE, icon: { deco: D.PINE } },
  { id: 'n_palm', tab: 'nature', kind: 'brush', brush: true, deco: D.PALM, icon: { deco: D.PALM } },
  { id: 'n_cactus', tab: 'nature', kind: 'brush', brush: true, deco: D.CACTUS, icon: { deco: D.CACTUS } },
  { id: 'n_acacia', tab: 'nature', kind: 'brush', brush: true, deco: D.ACACIA, icon: { deco: D.ACACIA } },
  { id: 'n_jungle', tab: 'nature', kind: 'brush', brush: true, deco: D.JUNGLE, icon: { deco: D.JUNGLE } },
  { id: 'n_dead', tab: 'nature', kind: 'brush', brush: true, deco: D.DEAD, icon: { deco: D.DEAD } },
  { id: 'n_mushroom', tab: 'nature', kind: 'brush', brush: true, deco: D.MUSHROOM, icon: { deco: D.MUSHROOM } },
  { id: 'n_forest', tab: 'nature', kind: 'brush', brush: true, icon: { art: 'grow' }, repeat: 200 },
  { id: 'n_bush', tab: 'nature', kind: 'brush', brush: true, icon: { deco: D.BERRY } },
  { id: 'n_flowers', tab: 'nature', kind: 'brush', brush: true, icon: { deco: D.FLOWER_RED }, repeat: 200 },
  { id: 'n_grass', tab: 'nature', kind: 'brush', brush: true, icon: { art: 'seed' } },
  { id: 'n_fertile', tab: 'nature', kind: 'brush', brush: true, icon: { tile: T.SOIL } },
  { id: 'n_rain', tab: 'nature', kind: 'spawn', icon: { art: 'rain' }, repeat: 500 },

  // ---- Creatures ----
  ...['dragon', 'sandworm', 'slime', 'skeleton', 'ghost', 'bramble', 'skyjelly'].map((m) => (
    { id: 'm_' + m, tab: 'creatures', kind: 'spawn', monster: m, icon: { art: m } })),

  // ---- Disasters ----
  ...['fire', 'meteor', 'lightning', 'earthquake', 'tornado', 'flood', 'volcano', 'acidrain', 'plague', 'blizzard'].map((d) => (
    { id: 'd_' + d, tab: 'disasters', kind: 'single', icon: { art: d } })),

  // ---- Powers ----
  ...['bless', 'curse', 'heal', 'madness', 'friends', 'enemies', 'shield', 'rain', 'freeze', 'speed', 'age', 'gold'].map((p) => (
    { id: 'p_' + p, tab: 'powers', kind: 'brush', brush: true, icon: { art: 'p_' + p } })),

  // ---- World ----
  { id: 'w_inspect', tab: 'world', kind: 'single', icon: { art: 'inspect' } },
  { id: 'w_kingdoms', tab: 'world', kind: 'panel', panel: 'kingdoms', icon: { art: 'crown' } },
  { id: 'w_history', tab: 'world', kind: 'panel', panel: 'history', icon: { art: 'scroll' } },
  { id: 'w_graph', tab: 'world', kind: 'panel', panel: 'graph', icon: { art: 'graph' } },
  { id: 'w_territory', tab: 'world', kind: 'toggle', key: 'territory', icon: { art: 'flag' } },
  { id: 'w_names', tab: 'world', kind: 'toggle', key: 'names', icon: { art: 'nametag' } },
  { id: 'w_weather', tab: 'world', kind: 'toggle', key: 'weather', icon: { art: 'weather' } },
];

export const TOOL_BY_ID = Object.fromEntries(TOOLS.map((t) => [t.id, t]));
export function toolsForTab(tab) { return TOOLS.filter((t) => t.tab === tab); }

// Pixel-art sprites defined as strings and built into canvases at runtime.
import { D } from '../world/tiles.js';
import { PAL, RACE_PAL } from './palettes.js';

// ---------- Decoration art (max 8 px wide = one tile) ----------
const ART = {
  oak: [
    '..oooo..',
    '.oLLGGo.',
    'oLLGGGGo',
    'oLGGGGgo',
    'oGGGGggo',
    'oGGgggGo',
    '.ogggggo',
    '..ooTto.',
    '...Tt...',
    '...Tt...',
    '..TTtt..',
  ],
  pine: [
    '...oo...',
    '..oLGo..',
    '..oLgo..',
    '.oLGGgo.',
    '.ooGgoo.',
    '.oLGGgo.',
    'oLGGGggo',
    'ooGGggoo',
    'oLGGGggo',
    'oGGGgggo',
    '.oooooo.',
    '...Tt...',
    '..TTtt..',
  ],
  palm: [
    '..oo.oo.',
    '.oGGoGGo',
    'oGLLGLLG',
    'GGgLLgGg',
    'g.oCCo.g',
    '...Tt...',
    '...tT...',
    '....Tt..',
    '....Tt..',
    '...Tt...',
    '...Tt...',
    '..TTtt..',
  ],
  cactus: [
    '...gp...',
    '..gLGg..',
    'g.gLGg..',
    'LggLGg.g',
    'LGgLGggG',
    '.ggLGgGg',
    '..gLGgg.',
    '..gLGg..',
    '..gLGg..',
    '..oggo..',
  ],
  acacia: [
    '.oooooo.',
    'oLLLGGGo',
    'oGGGGggo',
    '.ooggoo.',
    '..T..t..',
    '...TtT..',
    '....T...',
    '...Tt...',
    '...Tt...',
    '..TTtt..',
  ],
  jungle: [
    '..oooo..',
    '.oLLGGo.',
    'oLLGGGGo',
    'oLGGGGgo',
    'ogGGGggo',
    'oLgggGgo',
    'oLLGGGgo',
    'oGGGGggo',
    '.oggggo.',
    '..oTto..',
    '...Tt...',
    '..vTt...',
    '...Ttv..',
    '...Tt...',
    '..TTtt..',
  ],
  dead: [
    '.k....k.',
    '.k.k..k.',
    '..kk.k..',
    'k..kk..k',
    '.k.Tk.k.',
    '..kTtk..',
    '...Tt...',
    '...Tt...',
    '...Tt...',
    '...Tt...',
    '..TTtt..',
  ],
  mushroom: [
    '..oooo..',
    '.oMMmMo.',
    'oMwMMmMo',
    'oMMMwMmo',
    'ommmmmmo',
    '.oooooo.',
    '...Ss...',
    '...Ss...',
    '..wSs...',
    '...Ss...',
    '..SSss..',
  ],
  bush: [
    '..oooo..',
    '.oLGGgo.',
    'oLGGGggo',
    'oGGggggo',
    '.oooooo.',
  ],
  berry: [
    '..oooo..',
    '.oLGrgo.',
    'oLrGGggo',
    'oGGgrggo',
    '.oooooo.',
  ],
  flower: [
    '.P...P..',
    'PyP.PyP.',
    '.P.g.P..',
    '.g.P.g..',
    '..PyP...',
    '...P....',
  ],
  rock: [
    '..ooo...',
    '.oLLGo..',
    'oLGGGgo.',
    'oGGgggo.',
    '.ooooo..',
  ],
  boulder: [
    '..oooo..',
    '.oLLGGo.',
    'oLLGGGgo',
    'oLGGGggo',
    'oGGGgggo',
    '.oggggo.',
    '..oooo..',
  ],
  ore: [
    '..oooo..',
    '.oLLGGo.',
    'oLYyGGgo',
    'oLGGYygo',
    'oyGGggYo',
    '.oggygo.',
    '..oooo..',
  ],
  sapling: [
    '..GL....',
    '...LG...',
    '..GtG...',
    '...t....',
  ],
  reeds: [
    '.b..b...',
    '.g.bg..b',
    'Gg.gG.bg',
    'g.gg.Gg.',
    '.g.g..g.',
  ],
};

// deco id -> [art key, palette key]
const DECO_ART = {
  [D.OAK]: ['oak', 'oak'],
  [D.AUTUMN]: ['oak', 'autumn'],
  [D.PINE]: ['pine', 'pine'],
  [D.SNOWPINE]: ['pine', 'snowpine'],
  [D.PALM]: ['palm', 'palm'],
  [D.CACTUS]: ['cactus', 'cactus'],
  [D.ACACIA]: ['acacia', 'acacia'],
  [D.JUNGLE]: ['jungle', 'jungle'],
  [D.DEAD]: ['dead', 'dead'],
  [D.MUSHROOM]: ['mushroom', 'mushroom'],
  [D.BUSH]: ['bush', 'bush'],
  [D.BERRY]: ['berry', 'bush'],
  [D.FLOWER_RED]: ['flower', 'flowerRed'],
  [D.FLOWER_YELLOW]: ['flower', 'flowerYellow'],
  [D.FLOWER_BLUE]: ['flower', 'flowerBlue'],
  [D.ROCK]: ['rock', 'rock'],
  [D.BOULDER]: ['boulder', 'rock'],
  [D.ORE]: ['ore', 'rock'],
  [D.SAPLING]: ['sapling', 'sapling'],
  [D.REEDS]: ['reeds', 'reeds'],
};

// ---------- Units (5 px wide). Two walk frames each. ----------
const UNIT_ART = {
  human: [[
    '.hhh.', '.ese.', '.sss.', 'sCCCs', 'sCcCs', '.CCC.', '.p.p.', '.f.f.',
  ], [
    '.hhh.', '.ese.', '.sss.', 'sCCC.', '.CcCs', '.CCC.', '..p..', '..f..',
  ]],
  elf: [[
    '.hhh.', 'seses', 'hsssh', 'sCCCs', '.CcC.', '.CCC.', '.CCC.', '.p.p.', '.f.f.',
  ], [
    '.hhh.', 'seses', 'hsssh', 'sCCC.', '.CcCs', '.CCC.', '.CCC.', '..p..', '..f..',
  ]],
  dwarf: [[
    '.hhh.', '.ese.', 'bbbbb', 'sbbbs', 'CCcCC', '.p.p.', 'ff.ff',
  ], [
    '.hhh.', '.ese.', 'bbbbb', 'sbbb.', 'CCcCs', '..p..', '.fff.',
  ]],
  orc: [[
    '.hhh.', '.ese.', '.wsw.', 'sCCCs', 'sCcCs', 'SCCCS', '.p.p.', '.f.f.',
  ], [
    '.hhh.', '.ese.', '.wsw.', 'sCCC.', 'sCcCs', '.CCCS', '..p..', '..f..',
  ]],
  puffcap: [[
    '.RWR.', 'RRRWR', 'WRRRR', '.ese.', '.CcC.', '.p.p.', '.f.f.',
  ], [
    '.RWR.', 'RRRWR', 'WRRRR', '.ese.', '.CcC.', '..p..', '..f..',
  ]],
};

const cache = new Map();

function hexToRgba(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
}

export function shade(hex, f) {
  const [r, g, b] = hexToRgba(hex);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return '#' + ((1 << 24) | (c(r) << 16) | (c(g) << 8) | c(b)).toString(16).slice(1);
}

/** Build a canvas from string rows and a palette. */
export function buildSprite(rows, pal) {
  const h = rows.length;
  const w = rows[0].length;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch === '.' || ch === undefined) continue;
      const col = pal[ch];
      if (!col) continue;
      const [r, g, b, a] = hexToRgba(col);
      const i = (y * w + x) * 4;
      img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = a;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

const decoSprites = [];
let shadowCache = {};

export function initSprites() {
  if (decoSprites.length) return;
  for (const id in DECO_ART) {
    const [art, pal] = DECO_ART[id];
    decoSprites[id] = buildSprite(ART[art], PAL[pal]);
  }
}

export function decoSprite(id) { return decoSprites[id]; }

/** Soft oval shadow, w art pixels wide. */
export function shadowSprite(w) {
  if (shadowCache[w]) return shadowCache[w];
  const c = document.createElement('canvas');
  c.width = w; c.height = 3;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(1, 0, w - 2, 3);
  ctx.fillRect(0, 1, w, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(2, 1, w - 4, 1);
  shadowCache[w] = c;
  return c;
}

/** Unit sprite with kingdom colour swapped in. frame 0/1. */
export function unitSprite(race, color, frame = 0) {
  const key = race + color + frame;
  let s = cache.get(key);
  if (!s) {
    const base = RACE_PAL[race] || RACE_PAL.human;
    const pal = Object.assign({}, base, { C: color, c: shade(color, 0.72) });
    s = buildSprite(UNIT_ART[race][frame], pal);
    cache.set(key, s);
  }
  return s;
}

export const RACES = Object.keys(UNIT_ART);
export { ART, DECO_ART };

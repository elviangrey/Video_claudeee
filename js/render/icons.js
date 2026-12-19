// UI icons drawn in code as pixel art. Each icon is a 16x16 canvas turned into
// a data URL for CSS. Icons are built from string art, tile swatches, sprites,
// or small procedural drawings.
import { TILE_DEFS, T, D } from '../world/tiles.js';
import { buildSprite, decoSprite, unitSprite, shade } from './sprites.js';
import { ICON_ART } from './iconArt.js';
import { KINGDOM_COLORS } from './palettes.js';

const cache = new Map();
const S = 16;

function canvas16() {
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function centered(ctx, spr, yOff = 0) {
  ctx.drawImage(spr, Math.floor((S - spr.width) / 2), Math.floor((S - spr.height) / 2) + yOff);
}

/** Scale a small sprite up by an integer factor to fill the icon. */
function bigSprite(ctx, spr, maxScale = 2) {
  const sc = Math.max(1, Math.min(maxScale, Math.floor(14 / Math.max(spr.width, spr.height))));
  const w = spr.width * sc, h = spr.height * sc;
  ctx.drawImage(spr, Math.floor((S - w) / 2), Math.floor((S - h) / 2), w, h);
}

const ART = {
  dice: { pal: { o: '#2a2220', W: '#f4efe6', S: '#bdb3a3', k: '#c0392b' }, rows: [
    '.oooooooooo.', 'oWWWWWWWWWWo', 'oWkkWWWWkkWo', 'oWkkWWWWkkWo', 'oWWWWWWWWWWo', 'oWWWWkkWWWWo',
    'oWWWWkkWWWWo', 'oWWWWWWWWWWo', 'oWkkWWWWkkWo', 'oWkkWWWWkkWo', 'oSSSSSSSSSSo', '.oooooooooo.'] },
  menu: { pal: { o: '#1a1a1a', W: '#f3ecda' }, rows: [
    '............', '.oooooooooo.', '.oWWWWWWWWo.', '.oooooooooo.', '............', '.oooooooooo.',
    '.oWWWWWWWWo.', '.oooooooooo.', '............', '.oooooooooo.', '.oWWWWWWWWo.', '.oooooooooo.'] },
  pause: { pal: { o: '#1a1a1a', W: '#f3ecda' }, rows: [
    '..oooo.oooo.', '..oWWo.oWWo.', '..oWWo.oWWo.', '..oWWo.oWWo.', '..oWWo.oWWo.', '..oWWo.oWWo.',
    '..oWWo.oWWo.', '..oWWo.oWWo.', '..oWWo.oWWo.', '..oWWo.oWWo.', '..oooo.oooo.', '............'] },
  play: { pal: { o: '#1a1a1a', W: '#9be07f' }, rows: [
    '..oo........', '..oWoo......', '..oWWWoo....', '..oWWWWWoo..', '..oWWWWWWWo.', '..oWWWWWWWWo',
    '..oWWWWWWWo.', '..oWWWWWoo..', '..oWWWoo....', '..oWoo......', '..oo........', '............'] },
  speed: { pal: { o: '#1a1a1a', W: '#ffd25a' }, rows: [
    'oo....oo....', 'oWo...oWo...', 'oWWo..oWWo..', 'oWWWo.oWWWo.', 'oWWWWooWWWWo', 'oWWWWWoWWWWW',
    'oWWWWooWWWWo', 'oWWWo.oWWWo.', 'oWWo..oWWo..', 'oWo...oWo...', 'oo....oo....', '............'] },
  close: { pal: { o: '#1a1a1a', W: '#ff8d7f' }, rows: [
    'oo......oo', 'oWo....oWo', '.oWo..oWo.', '..oWooWo..', '...oWWo...', '...oWWo...', '..oWooWo..', '.oWo..oWo.', 'oWo....oWo', 'oo......oo'] },
  people: { pal: { o: '#1a1a1a', s: '#f2c49b', C: '#5aa0e6', c: '#3a78c0' }, rows: [
    '...oo....oo.', '..osso..osso', '..osso..osso', '...oo....oo.', '..oCCo..oCCo', '.oCCCCooCCCC', '.oCccCooCccC', '.oCCCCooCCCC', '..oooo..oooo'] },
  // ---- toolbar tabs ----
  tabTerrain: { pal: { o: '#1e2a10', G: '#5fbb3c', g: '#3f8f2e', M: '#8a8e96', m: '#5c5e65', W: '#ffffff', B: '#3d8ad8', b: '#2a6ab8' }, rows: [
    '.....oo.....', '....oWWo....', '...oMWMmo...', '..oMMMmmmo..', '.oMMMMmmmmo.', 'oGGGMMmmmGGo', 'oGGGGGGgggGo', 'oGGgGGGGgGGo', 'oBBBBBbBBBBo', 'oBbBBBBBBbBo', 'oooooooooooo'] },
  tabCiv: { pal: { o: '#2a1a10', R: '#c0392b', r: '#8a2a20', W: '#e8dcc0', w: '#b8a888', D: '#6b4423' }, rows: [
    '.....oo.....', '....oRRo....', '...oRRRRo...', '..oRRRRrro..', '.oRRRRRrrro.', 'oooooooooooo', '.oWWWWWWwwo.', '.oWWoooWwwo.', '.oWWoDoWwwo.', '.oWWoDoWwwo.', '.oooooooooo.'] },
  tabAnimals: { pal: { o: '#1a1a1a', W: '#f6f2ea', w: '#cfc8b8', k: '#2a2a2a', p: '#f2a0a0' }, rows: [
    '............', '..oooooo....', '.oWWWWWWo...', 'oWWWWWWWWooo', 'oWWwWWWWokWo', 'oWWWWWWWoWpo', 'oWWWwWWWWooo', '.oWWWWWWo...', '..okok.ok...', '..ok.k..ok..', '............'] },
  tabNature: null, // built from tree sprite
  tabCreatures: { pal: { o: '#1a0a0a', R: '#d8402a', r: '#a02a1a', Y: '#ffd25a', W: '#ffffff', k: '#1a1a1a' }, rows: [
    'o..........o', 'oo........oo', 'oRo.oooo.oRo', '.oRoRRRRoRo.', '..oRRRRRRo..', '.oRWkRRkWRo.', '.oRRRRRRRRo.', '.oRRYYYYRRo.', '..oRYoYoRo..', '...oRRRRo...', '....oooo....'] },
  tabDisasters: { pal: { o: '#2a0a00', R: '#e8401a', Y: '#ffd23a', W: '#fff6c0' }, rows: [
    '.....o......', '....oRo.....', '...oRRo..o..', '...oRYRooRo.', '..oRRYRoRRo.', '.oRRYYRRRYo.', '.oRYYWYRYYRo', 'oRYYWWWYYYRo', 'oRYWWWWWYYRo', 'oRYYWWWYYRo.', '.ooooooooo..'] },
  tabPowers: { pal: { o: '#3a2a80', P: '#b48cff', W: '#ffffff', Y: '#ffe14a' }, rows: [
    '.....o......', '....oPo.....', '....oPo...Y.', '.ooooWooo.YW', 'oPPPWWWPPPo.', '.ooooWooo...', '....oPo.....', '..Y.oPo.....', '.YWY.o......', '..Y.........'] },
  tabWorld: { pal: { o: '#0a1a30', B: '#3d8ad8', b: '#2a6ab8', G: '#5fbb3c', g: '#3f8f2e' }, rows: [
    '...oooooo...', '..oBBGGBBo..', '.oBGGGGBBbo.', 'oBBGGGBBBbbo', 'oBBBGBBGGbbo', 'oBBBBBGGGGbo', 'oBGGBBBGGbbo', 'oBGGGBBBbbbo', '.oBGBBBBbbo.', '..obbbbbbo..', '...oooooo...'] },
};

Object.assign(ART, ICON_ART);
ART.grow.pal.W = '#ffffff';

const artCache = {};
function art(name) {
  if (!artCache[name]) { const a = ART[name]; artCache[name] = buildSprite(a.rows, a.pal); }
  return artCache[name];
}

/** Icon from string art. */
export function artIcon(name, scale = 1) {
  const key = 'art:' + name + scale;
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = canvas16();
  const spr = art(name);
  if (scale > 1) {
    ctx.drawImage(spr, Math.floor((S - spr.width * scale) / 2), Math.floor((S - spr.height * scale) / 2), spr.width * scale, spr.height * scale);
  } else centered(ctx, spr);
  const url = c.toDataURL();
  cache.set(key, url);
  return url;
}

/** Preset icon: tiny procedural map. */
export function presetIcon(preset) {
  const key = 'preset:' + preset;
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = canvas16();
  const blobs = {
    continents: [[4, 5, 3.2], [11, 10, 4], [12, 3.5, 2]],
    archipelago: [[3, 3, 1.4], [8, 4, 1.6], [12, 3, 1.2], [4, 9, 1.5], [10, 9, 1.8], [13, 13, 1.3], [6, 13, 1.4]],
    pangaea: [[8, 8, 6.2], [5, 6, 3]],
    island: [[8, 8, 3.4]],
    desert: [[5, 6, 4], [11, 10, 4]],
    frozen: [[5, 6, 4], [11, 10, 4]],
    volcanic: [[5, 6, 4], [11, 10, 4]],
    jungle: [[5, 6, 4], [11, 10, 4]],
    ocean: [],
    flat: [[8, 8, 20]],
  }[preset] || [];
  const land = { desert: '#f0c95a', frozen: '#eef3f8', volcanic: '#6e7077', jungle: '#2f9a3a', flat: '#5fbb3c' }[preset] || '#5fbb3c';
  const sea = preset === 'frozen' ? '#9fd2ea' : '#2f6fc0';
  const mask = (x, y) => blobs.some(([bx, by, r]) => Math.hypot(x + 0.5 - bx, y + 0.5 - by) < r);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const m = mask(x, y);
    if (m) ctx.fillStyle = land;
    else if (mask(x - 1, y) || mask(x + 1, y) || mask(x, y - 1) || mask(x, y + 1)) ctx.fillStyle = preset === 'frozen' ? '#ffffff' : '#7fb8ee';
    else ctx.fillStyle = ((x * 7 + y * 3) % 11 === 0) ? shade(sea, 1.15) : sea;
    ctx.fillRect(x, y, 1, 1);
  }
  if (preset === 'volcanic') { ctx.fillStyle = '#ff7a1a'; ctx.fillRect(4, 5, 2, 2); ctx.fillRect(11, 9, 2, 2); ctx.fillStyle = '#ffe066'; ctx.fillRect(4, 5, 1, 1); }
  if (preset === 'jungle') { ctx.fillStyle = '#1f7429'; [[4, 4], [6, 7], [10, 9], [12, 11], [9, 12]].forEach(([x, y]) => ctx.fillRect(x, y, 1, 1)); }
  if (preset === 'flat') { ctx.fillStyle = '#ffe14a'; [[3, 4], [11, 3], [7, 10], [13, 12], [4, 13]].forEach(([x, y]) => ctx.fillRect(x, y, 1, 1)); }
  if (preset === 'continents' || preset === 'pangaea') { ctx.fillStyle = '#8a8e96'; ctx.fillRect(11, 9, 2, 1); ctx.fillRect(7, 8, 1, 2); }
  ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeRect(0.5, 0.5, 15, 15);
  const url = c.toDataURL();
  cache.set(key, url);
  return url;
}

/** Terrain swatch icon from a tile's palette, with bevel and optional glyph. */
export function tileIcon(tileId, glyph = null) {
  const key = 'tile:' + tileId + ':' + glyph;
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = canvas16();
  const cols = TILE_DEFS[tileId].colors;
  for (let y = 1; y < 15; y++) for (let x = 1; x < 15; x++) {
    const h = (x * 73856093 ^ y * 19349663) >>> 0;
    const v = h % 9;
    ctx.fillStyle = v < 5 ? cols[0] : v < 7 ? cols[1] : v < 8 ? cols[2] : cols[3];
    ctx.fillRect(x, y, 1, 1);
  }
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(1, 1, 14, 1); ctx.fillRect(1, 1, 1, 14);
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(1, 14, 14, 1); ctx.fillRect(14, 1, 1, 14);
  ctx.strokeStyle = '#111'; ctx.strokeRect(0.5, 0.5, 15, 15);
  if (tileId === T.SHALLOW || tileId === T.DEEP) { ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(3, 5, 4, 1); ctx.fillRect(8, 10, 4, 1); }
  if (tileId === T.MOUNTAIN || tileId === T.SNOW || tileId === T.HILLS) {
    ctx.fillStyle = shade(cols[0], 0.7);
    for (let i = 0; i < 6; i++) ctx.fillRect(8 - i, 4 + i, 1 + i * 2, 1);
    ctx.fillStyle = tileId === T.HILLS ? shade(cols[0], 1.2) : '#ffffff';
    ctx.fillRect(7, 4, 2, 1); ctx.fillRect(6, 5, 2, 1);
  }
  if (tileId === T.FOREST) { const spr = decoSprite(D.PINE); if (spr) ctx.drawImage(spr, 4, 2); }
  if (tileId === T.LAVA) { ctx.fillStyle = '#ffe066'; ctx.fillRect(4, 4, 2, 2); ctx.fillRect(10, 9, 2, 2); }
  if (glyph === 'up' || glyph === 'down') {
    const up = glyph === 'up';
    ctx.fillStyle = '#111';
    for (let i = 0; i < 5; i++) ctx.fillRect(8 - i - 1, (up ? 3 + i : 12 - i) , (i + 1) * 2 + 2, 1);
    ctx.fillRect(6, up ? 8 : 4, 4, 5);
    ctx.fillStyle = up ? '#9be07f' : '#ff9d8f';
    for (let i = 0; i < 4; i++) ctx.fillRect(8 - i - 1 + 1, (up ? 4 + i : 11 - i), (i + 1) * 2, 1);
    ctx.fillRect(7, up ? 8 : 5, 2, 4);
  }
  const url = c.toDataURL();
  cache.set(key, url);
  return url;
}

/** Icon from a decoration sprite (trees etc.), scaled up when small. */
export function decoIcon(decoId, bg = null) {
  const key = 'deco:' + decoId + bg;
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = canvas16();
  if (bg) { ctx.fillStyle = bg; ctx.fillRect(2, 12, 12, 3); }
  const spr = decoSprite(decoId);
  if (spr) bigSprite(ctx, spr, spr.height <= 7 ? 2 : 1);
  const url = c.toDataURL();
  cache.set(key, url);
  return url;
}

/** Icon from a unit sprite (races). */
export function unitIcon(race, color) {
  const key = 'unit:' + race + color;
  if (cache.has(key)) return cache.get(key);
  const [c, ctx] = canvas16();
  bigSprite(ctx, unitSprite(race, color, 0), 2);
  const url = c.toDataURL();
  cache.set(key, url);
  return url;
}

/** Generic icon from a drawing function(ctx). */
export function drawnIcon(key, fn) {
  const k = 'drawn:' + key;
  if (cache.has(k)) return cache.get(k);
  const [c, ctx] = canvas16();
  fn(ctx);
  const url = c.toDataURL();
  cache.set(k, url);
  return url;
}

/** Icon for a tool definition from powerDefs.js. */
export function toolIcon(tool) {
  const ic = tool.icon || {};
  if (ic.tile !== undefined) return tileIcon(ic.tile, ic.glyph || null);
  if (ic.deco) return decoIcon(ic.deco);
  if (ic.unit) return unitIcon(ic.unit, KINGDOM_COLORS[{ human: 1, elf: 4, dwarf: 2, orc: 0, puffcap: 3 }[ic.unit] || 0]);
  if (ic.art && ART[ic.art]) return artIcon(ic.art);
  return artIcon('menu');
}

export function tabIcon(tab) {
  if (tab === 'nature') return decoIcon(D.OAK);
  const name = 'tab' + tab[0].toUpperCase() + tab.slice(1);
  return ART[name] ? artIcon(name) : artIcon('menu');
}

export { ART as ICON_ART, art as iconArt };

// Chunked, cached world renderer. Terrain is painted per pixel into
// offscreen chunk canvases (with dithered edge blending, coastal foam and
// relief shading); decorations are y-sorted sprites baked on top.
// Only dirty regions are repainted; only visible chunks are drawn.
import { CONFIG } from '../config.js';
import { T, TILE_DEFS, DECO_DEFS } from '../world/tiles.js';
import { ChunkGrid } from '../world/chunks.js';
import { initSprites, decoSprite, shadowSprite } from './sprites.js';

const TS = CONFIG.TILE;
const CS = CONFIG.CHUNK;
const CPX = TS * CS;
const PAD = CONFIG.CHUNK_PAD_TOP;
const OVER = CONFIG.DECO_OVERFLOW_ROWS;
const FOAM = rgbaU32(0xe4, 0xf0, 0xff);
const FOAM2 = rgbaU32(0xb8, 0xdc, 0xfa);

function rgbaU32(r, g, b) { return (255 << 24 | b << 16 | g << 8 | r) >>> 0; }
function hexU32(hex, f = 1) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return rgbaU32(c((n >> 16) & 255), c((n >> 8) & 255), c(n & 255));
}
function ph(x, y) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

export class Renderer {
  constructor(world) {
    this.world = world;
    this.grid = new ChunkGrid(world.w, world.h);
    this.tint = null;
    this.buildColorTable();
    initSprites();
    this.redrawsThisFrame = 0;
    this.chunksDrawn = 0;
  }

  /** colors[type] = Uint32Array(5 brightness * 4 shades). tint: optional fn(type, hex) -> hex */
  buildColorTable(tint = null) {
    this.tint = tint;
    this.colors = TILE_DEFS.map((d) => {
      const arr = new Uint32Array(20);
      for (let b = -2; b <= 2; b++) for (let s = 0; s < 4; s++) {
        const hex = tint ? tint(d.id, d.colors[s]) : d.colors[s];
        arr[(b + 2) * 4 + s] = hexU32(hex, 1 + b * 0.075);
      }
      return arr;
    });
  }

  markTiles(x0, y0, x1, y1) { this.grid.markTiles(x0, y0, x1, y1); }
  markTile(x, y) { this.grid.markTiles(x, y, x, y); }
  markAll() { this.grid.markAll(); }

  // ---------- Chunk painting ----------
  renderChunk(ch) {
    if (!ch.canvas) {
      ch.canvas = document.createElement('canvas');
      ch.canvas.width = CPX; ch.canvas.height = CPX + PAD;
      ch.ctx = ch.canvas.getContext('2d');
      ch.ctx.imageSmoothingEnabled = false;
      ch.dirty = { c0: 0, r0: 0, c1: CS - 1, r1: CS - 1 };
    }
    const d = ch.dirty;
    ch.dirty = null;
    if (!d) return;
    const ctx = ch.ctx;
    const { w, h } = this.world;
    const bx = ch.cx * CS, by = ch.cy * CS;
    const c0 = d.c0, c1 = Math.min(d.c1, w - bx - 1);
    const r1 = Math.min(d.r1, h - by - 1);
    const rs = Math.max(0, d.r0 - OVER);
    if (c1 < c0 || r1 < rs) return;

    // 1) terrain pixels for rows rs..r1
    const pw = (c1 - c0 + 1) * TS, phh = (r1 - rs + 1) * TS;
    const img = ctx.createImageData(pw, phh);
    this.paintTerrain(new Uint32Array(img.data.buffer), pw, bx + c0, by + rs, bx + c1, by + r1);
    ctx.putImageData(img, c0 * TS, PAD + rs * TS);
    if (rs === 0) ctx.clearRect(c0 * TS, 0, pw, PAD);

    // 2) decorations for rows rs..r1+OVER, clipped to the repainted area
    const clipY0 = rs === 0 ? 0 : PAD + rs * TS;
    ctx.save();
    ctx.beginPath();
    ctx.rect(c0 * TS, clipY0, pw, PAD + (r1 + 1) * TS - clipY0);
    ctx.clip();
    const rEnd = Math.min(CS - 1, h - by - 1, r1 + OVER);
    for (let r = rs; r <= rEnd; r++) {
      for (let c = c0; c <= c1; c++) this.drawDeco(ctx, bx + c, by + r, c, r);
    }
    ctx.restore();
    ch.rendered = true;
  }

  drawDeco(ctx, x, y, c, r) {
    const world = this.world;
    const i = y * world.w + x;
    const d = world.deco[i];
    if (!d) return;
    const spr = decoSprite(d);
    if (!spr) return;
    const def = DECO_DEFS[d];
    const hsh = ph(x * 7 + 3, y * 13 + 1);
    const slack = TS - spr.width;
    const px = c * TS + (slack > 0 ? (hsh % (slack + 1)) : 0);
    let base = PAD + (r + 1) * TS - 1;
    if (def.kind === 'flower' || def.kind === 'plant' || def.kind === 'rock') base -= (hsh >>> 8) % 3;
    if (def.kind === 'tree' || def.kind === 'bush' || d === 17 || d === 18) {
      const sw = spr.width >= 7 ? 7 : spr.width;
      ctx.drawImage(shadowSprite(sw), c * TS + ((TS - sw) >> 1), base - 1);
    }
    ctx.drawImage(spr, px, base - spr.height + 1);
  }

  /** Paint tiles tx0..tx1, ty0..ty1 into a Uint32 pixel buffer of width bw. */
  paintTerrain(buf, bw, tx0, ty0, tx1, ty1) {
    const { w: W, h: H, tiles, elev } = this.world;
    const colors = this.colors;
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        const i = ty * W + tx;
        const t = tiles[i];
        const def = TILE_DEFS[t];
        const up = ty > 0 ? tiles[i - W] : t;
        const dn = ty < H - 1 ? tiles[i + W] : t;
        const lf = tx > 0 ? tiles[i - 1] : t;
        const rt = tx < W - 1 ? tiles[i + 1] : t;
        // Relief: brighter facing the top-left light; dithered between levels.
        let bf = 0;
        if (!def.water) {
          const eul = (ty > 0 && tx > 0) ? elev[i - W - 1] : elev[i];
          bf = (elev[i] - eul) / 9;
          if (bf > 2) bf = 2; else if (bf < -2) bf = -2;
        }
        const selfCols = colors[t];
        const isWaterSelf = def.water;
        const band = def.band;
        const tex = def.tex;
        const blk = def.block;
        const ox = (tx - tx0) * TS, oy = (ty - ty0) * TS;
        const allSame = up === t && dn === t && lf === t && rt === t;
        for (let py = 0; py < TS; py++) {
          const wy = ty * TS + py;
          let row = (oy + py) * bw + ox;
          for (let px = 0; px < TS; px++, row++) {
            const wx = tx * TS + px;
            const hsh = ph(wx, wy);
            let s = texShade(tex, wx, wy, hsh, blk);
            let cols = selfCols, bb = Math.floor(bf + ((hsh >>> 20) & 255) / 256);
            if (!allSame) {
              // nearest edge
              let dist = py, nt = up, side = 0;
              if (TS - 1 - py < dist) { dist = TS - 1 - py; nt = dn; side = 2; }
              if (px < dist) { dist = px; nt = lf; side = 3; }
              if (TS - 1 - px < dist) { dist = TS - 1 - px; nt = rt; side = 1; }
              if (dist <= 1 && nt !== t) {
                const ndef = TILE_DEFS[nt];
                const r2 = (hsh >>> 9) & 3;
                if (isWaterSelf) {
                  if (ndef.water) {
                    if (r2 < (dist === 0 ? 2 : 1)) { cols = colors[nt]; }
                  } else if (nt !== T.ICE) {
                    if (dist === 0) { buf[row] = (r2 & 1) ? FOAM : FOAM2; continue; }
                    if (r2 === 0) { buf[row] = FOAM2; continue; }
                  }
                } else if (ndef.water) {
                  if (dist === 0 && (r2 & 1)) bb -= 1;
                } else {
                  const nb = ndef.band;
                  const crisp = (band >= 5) !== (nb >= 5);
                  if (!crisp && r2 < (dist === 0 ? 2 : 1)) { cols = colors[nt]; s = texShade(ndef.tex, wx, wy, hsh, ndef.block); }
                  if (band > nb && band >= 4 && dist === 0) bb += (side === 0 || side === 3) ? 1 : -1;
                  else if (nb > band && nb >= 5 && dist === 0 && (side === 1 || side === 2)) bb += 0;
                }
              }
            }
            if (bb > 2) bb = 2; else if (bb < -2) bb = -2;
            buf[row] = cols[(bb + 2) * 4 + s];
          }
        }
      }
    }
  }

  // ---------- Frame drawing ----------
  draw(ctx, cam, time) {
    const z = cam.zoom;
    const ox = cam.originX(), oy = cam.originY();
    const vw = cam.viewW, vh = cam.viewH;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#16357a';
    ctx.fillRect(0, 0, vw, vh);

    const grid = this.grid;
    const cx0 = Math.max(0, Math.floor((-ox / z) / CPX));
    const cx1 = Math.min(grid.cw - 1, Math.floor(((vw - ox) / z) / CPX));
    const cy0 = Math.max(0, Math.floor((-oy / z) / CPX));
    const cy1 = Math.min(grid.ch - 1, Math.floor(((vh - oy) / z + PAD) / CPX));

    // Repaint dirty visible chunks (never-rendered ones always, others on a budget).
    let budget = CONFIG.MAX_CHUNK_REDRAWS_PER_FRAME;
    this.redrawsThisFrame = 0;
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      const ch = grid.get(cx, cy);
      if (!ch.canvas || (ch.dirty && budget > 0)) {
        this.renderChunk(ch);
        budget--; this.redrawsThisFrame++;
      }
    }

    ctx.imageSmoothingEnabled = z < 1;
    this.chunksDrawn = 0;
    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        const ch = grid.get(cx, cy);
        if (!ch.canvas) continue;
        const dx0 = Math.round(ox + cx * CPX * z);
        const dx1 = Math.round(ox + (cx + 1) * CPX * z);
        const dy0 = Math.round(oy + (cy * CPX - PAD) * z);
        const dy1 = Math.round(oy + (cy + 1) * CPX * z);
        ctx.drawImage(ch.canvas, dx0, dy0, dx1 - dx0, dy1 - dy0);
        this.chunksDrawn++;
      }
    }
    ctx.imageSmoothingEnabled = false;

    if (z >= CONFIG.ANIM_MIN_ZOOM) this.drawAnimated(ctx, cam, time);
  }

  /** Water glints and lava glow, drawn live over the cached chunks. */
  drawAnimated(ctx, cam, time) {
    const { w: W, h: H, tiles } = this.world;
    const z = cam.zoom, ox = cam.originX(), oy = cam.originY();
    const tx0 = Math.max(0, Math.floor(-ox / z / TS)), tx1 = Math.min(W - 1, Math.floor((cam.viewW - ox) / z / TS));
    const ty0 = Math.max(0, Math.floor(-oy / z / TS)), ty1 = Math.min(H - 1, Math.floor((cam.viewH - oy) / z / TS));
    if ((tx1 - tx0 + 1) * (ty1 - ty0 + 1) > 26000) return;
    ctx.setTransform(z, 0, 0, z, ox, oy);
    ctx.fillStyle = '#e8f6ff';
    for (let ty = ty0; ty <= ty1; ty++) {
      let i = ty * W + tx0;
      for (let tx = tx0; tx <= tx1; tx++, i++) {
        const t = tiles[i];
        if (t === T.SHALLOW || t === T.DEEP) {
          const hh = ph(tx * 3 + 11, ty * 5 + 7);
          const period = 2.5 + (hh & 3);
          const p = (time + ((hh >>> 4) & 255) / 40) % period;
          if (p < 0.7) {
            ctx.globalAlpha = Math.sin(p / 0.7 * Math.PI) * (t === T.DEEP ? 0.35 : 0.6);
            ctx.fillRect(tx * TS + 1 + ((hh >>> 12) & 3), ty * TS + 1 + ((hh >>> 14) & 5), 3, 1);
          }
        }
      }
    }
    // lava pulse
    ctx.fillStyle = '#ffe680';
    for (let ty = ty0; ty <= ty1; ty++) {
      let i = ty * W + tx0;
      for (let tx = tx0; tx <= tx1; tx++, i++) {
        if (tiles[i] !== T.LAVA) continue;
        const hh = ph(tx, ty);
        ctx.globalAlpha = 0.12 + 0.12 * Math.sin(time * 2.2 + (hh & 255) / 40);
        ctx.fillRect(tx * TS, ty * TS, TS, TS);
        if (((hh >>> 8) & 7) === 0) {
          const p = (time * 0.7 + (hh & 63) / 20) % 2;
          if (p < 0.6) { ctx.globalAlpha = 0.8 * Math.sin(p / 0.6 * Math.PI); ctx.fillRect(tx * TS + 3, ty * TS + 3, 2, 2); }
        }
      }
    }
    ctx.globalAlpha = 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  /** Set the context transform so you can draw in world art-pixel coords. */
  worldTransform(ctx, cam) {
    ctx.setTransform(cam.zoom, 0, 0, cam.zoom, cam.originX(), cam.originY());
  }
}

/** Texture shade 0..3 for a pixel. */
function texShade(tex, wx, wy, h, blk) {
  switch (tex) {
    case 'grass': {
      const v = ph(Math.floor(wx / blk), Math.floor(wy / blk)) & 255;
      if ((h & 63) === 0) return 2;
      return v < 150 ? 0 : v < 205 ? 1 : v < 240 ? 2 : 3;
    }
    case 'speck': {
      const v = h & 63;
      return v < 4 ? 1 : v < 7 ? 2 : v === 7 ? 3 : 0;
    }
    case 'water': {
      const v = ph(wx >> 2, wy) & 31;
      if (v === 0) return 2;
      const b = ph(Math.floor(wx / 4), Math.floor(wy / 2)) & 7;
      return b === 0 ? 1 : 0;
    }
    case 'rock': {
      const v = ph(Math.floor(wx / blk), Math.floor(wy / blk)) & 255;
      if ((h & 31) === 0) return 3;
      return v < 120 ? 0 : v < 190 ? 1 : 2;
    }
    case 'dune': {
      if (((wx + (wy << 1) + (ph(wx >> 3, wy >> 3) & 3)) % 9) === 0) return 2;
      const v = h & 63;
      return v < 4 ? 1 : v === 5 ? 3 : 0;
    }
    case 'swamp': {
      const v = ph(Math.floor(wx / 3), Math.floor(wy / 3)) & 255;
      if (v < 28) return 3;
      return v < 150 ? 0 : v < 210 ? 1 : 2;
    }
    case 'lava': {
      const v = ph(Math.floor(wx / 2), Math.floor(wy / 2)) & 255;
      return v < 130 ? 0 : v < 180 ? 1 : v < 235 ? 2 : 3;
    }
    case 'ice': {
      if (((wx - wy) & 15) === 0) return 3;
      const v = h & 63;
      return v < 3 ? 1 : v < 6 ? 2 : 0;
    }
    default: {
      const v = ph(Math.floor(wx / blk), Math.floor(wy / blk)) & 255;
      return v < 160 ? 0 : v < 210 ? 1 : 2;
    }
  }
}

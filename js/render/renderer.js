// Chunked, cached world renderer.
//  - Ground layer per chunk: terrain painted per pixel (terrainPaint.js),
//    small decorations (flowers, rocks, bushes) and soft tree shadows.
//  - Tree layer: zoomed in, trees are drawn live every frame so they sway in
//    the wind; zoomed out, a cached per-chunk tree layer is used instead.
//  - Animated overlays: water glints, surf pulses and lava glow.
// Only dirty regions are repainted; only visible chunks are drawn.
import { CONFIG } from '../config.js';
import { T, TILE_DEFS, DECO_DEFS } from '../world/tiles.js';
import { ChunkGrid } from '../world/chunks.js';
import { initSprites } from './sprites.js';
import { initPlants, plantSprite, plantShadow } from './plants.js';
import { TerrainPainter } from './terrainPaint.js';
import { ph } from './pixelNoise.js';

const TS = CONFIG.TILE;
const CS = CONFIG.CHUNK;
const CPX = TS * CS;
const PAD = CONFIG.CHUNK_PAD_TOP;
const OVER = CONFIG.DECO_OVERFLOW_ROWS;
const LIVE_MAX_TILES = 3600; // above this many visible tiles, use the cached tree layer

/** Where a decoration sits: { spr, x, y (top-left, art px), shadowX, shadowY, tree }. */
function placeDeco(d, x, y) {
  const def = DECO_DEFS[d];
  const hsh = ph(x * 7 + 3, y * 13 + 1);
  const rec = plantSprite(d, hsh >>> 5);
  if (!rec) return null;
  const tree = def.kind === 'tree';
  let left, bottom;
  if (tree) {
    left = x * TS + 4 - (rec.w >> 1) + ((hsh % 3) - 1);
    bottom = y * TS + 7;
  } else {
    const slack = TS - rec.w;
    left = x * TS + (slack > 0 ? hsh % (slack + 1) : Math.floor(slack / 2));
    bottom = y * TS + 7 - ((def.kind === 'flower' || def.kind === 'plant') ? (hsh >>> 8) % 3 : 0);
  }
  return { rec, left, top: bottom - rec.h + 1, bottom, tree, shadow: tree || def.kind === 'bush' || d === 17 || d === 18 };
}

export class Renderer {
  constructor(world) {
    this.world = world;
    this.grid = new ChunkGrid(world.w, world.h);
    this.painter = new TerrainPainter(world);
    initSprites();
    initPlants();
    this.redrawsThisFrame = 0;
    this.chunksDrawn = 0;
    this.live = false;
    this.wind = 1;
  }

  /** Rebuild colours (tint: optional fn(tileId, hex) -> hex, for seasons). */
  buildColorTable(tint = null) {
    this.painter.buildRamps(tint);
    this.grid.markAll();
  }

  markTiles(x0, y0, x1, y1) { this.grid.markTiles(x0, y0, x1, y1); }
  markTile(x, y) { this.grid.markTiles(x, y, x, y); }
  markAll() { this.grid.markAll(); }

  // ---------- Chunk painting ----------
  makeCanvas() {
    const c = document.createElement('canvas');
    c.width = CPX; c.height = CPX + PAD;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return [c, ctx];
  }

  /** Region to repaint for a dirty rect, or null. */
  region(ch, d) {
    const { w, h } = this.world;
    const bx = ch.cx * CS, by = ch.cy * CS;
    const c0 = d.c0, c1 = Math.min(d.c1, w - bx - 1);
    const r1 = Math.min(d.r1, h - by - 1);
    const rs = Math.max(0, d.r0 - OVER);
    if (c1 < c0 || r1 < rs) return null;
    return { bx, by, c0, c1, rs, r1, rEnd: Math.min(CS - 1, h - by - 1, r1 + OVER) };
  }

  renderGround(ch) {
    if (!ch.canvas) { [ch.canvas, ch.ctx] = this.makeCanvas(); ch.dirty = { c0: 0, r0: 0, c1: CS - 1, r1: CS - 1 }; }
    const d = ch.dirty; ch.dirty = null;
    if (!d) return;
    const g = this.region(ch, d);
    if (!g) return;
    const { bx, by, c0, c1, rs, r1 } = g;
    const ctx = ch.ctx;
    const pw = (c1 - c0 + 1) * TS, phh = (r1 - rs + 1) * TS;
    const img = ctx.createImageData(pw, phh);
    this.painter.paint(new Uint32Array(img.data.buffer), pw, bx + c0, by + rs, bx + c1, by + r1);
    ctx.putImageData(img, c0 * TS, PAD + rs * TS);
    if (rs === 0) ctx.clearRect(c0 * TS, 0, pw, PAD);

    ctx.save();
    ctx.beginPath();
    ctx.rect(c0 * TS, PAD + rs * TS, pw, (r1 - rs + 1) * TS);
    ctx.clip();
    const ox = -bx * TS, oy = PAD - by * TS;
    const { w, h, deco } = this.world;
    const yEnd = Math.min(h - 1, by + r1 + 1);
    for (let y = Math.max(0, by + rs - 1); y <= yEnd; y++) {
      for (let x = Math.max(0, bx + c0 - 1); x <= Math.min(w - 1, bx + c1 + 1); x++) {
        const dd = deco[y * w + x];
        if (!dd) continue;
        const p = placeDeco(dd, x, y);
        if (!p) continue;
        if (p.shadow) {
          const sw = Math.max(5, Math.round(p.rec.w * (p.tree ? 0.8 : 0.9)));
          const s = plantShadow(sw);
          ctx.drawImage(s, ox + p.left + Math.round(p.rec.w / 2 - sw / 2) + 1, oy + p.bottom - s.height + 2);
        }
        if (!p.tree) ctx.drawImage(p.rec.frames[1], ox + p.left, oy + p.top);
      }
    }
    ctx.restore();
    ch.rendered = true;
  }

  renderTrees(ch) {
    if (!ch.tcanvas) { [ch.tcanvas, ch.tctx] = this.makeCanvas(); ch.tdirty = { c0: 0, r0: 0, c1: CS - 1, r1: CS - 1 }; }
    const d = ch.tdirty; ch.tdirty = null;
    if (!d) return;
    const g = this.region(ch, d);
    if (!g) return;
    const { bx, by, c0, c1, rs, r1, rEnd } = g;
    const ctx = ch.tctx;
    const clipY0 = rs === 0 ? 0 : PAD + rs * TS;
    ctx.save();
    ctx.beginPath();
    ctx.rect(c0 * TS, clipY0, (c1 - c0 + 1) * TS, PAD + (r1 + 1) * TS - clipY0);
    ctx.clip();
    ctx.clearRect(c0 * TS, clipY0, (c1 - c0 + 1) * TS, PAD + (r1 + 1) * TS - clipY0);
    const ox = -bx * TS, oy = PAD - by * TS;
    const { w, deco } = this.world;
    for (let y = by + rs; y <= by + rEnd; y++) {
      for (let x = Math.max(0, bx + c0 - 1); x <= Math.min(w - 1, bx + c1 + 1); x++) {
        const dd = deco[y * w + x];
        if (!dd || DECO_DEFS[dd].kind !== 'tree') continue;
        const p = placeDeco(dd, x, y);
        if (p) ctx.drawImage(p.rec.frames[1], ox + p.left, oy + p.top);
      }
    }
    ctx.restore();
  }

  // ---------- Frame drawing ----------
  draw(ctx, cam, time) {
    const z = cam.zoom;
    const ox = cam.originX(), oy = cam.originY();
    const vw = cam.viewW, vh = cam.viewH;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#122c66';
    ctx.fillRect(0, 0, vw, vh);

    const grid = this.grid;
    const cx0 = Math.max(0, Math.floor((-ox / z) / CPX));
    const cx1 = Math.min(grid.cw - 1, Math.floor(((vw - ox) / z) / CPX));
    const cy0 = Math.max(0, Math.floor((-oy / z) / CPX));
    const cy1 = Math.min(grid.ch - 1, Math.floor(((vh - oy) / z + PAD) / CPX));

    const visTiles = (vw / z / TS) * (vh / z / TS);
    this.live = visTiles <= LIVE_MAX_TILES && z >= 1;

    // Repaint dirty visible chunks (never-rendered ones always, others on a budget).
    let budget = CONFIG.MAX_CHUNK_REDRAWS_PER_FRAME;
    this.redrawsThisFrame = 0;
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      const ch = grid.get(cx, cy);
      if (!ch.canvas || (ch.dirty && budget > 0)) { this.renderGround(ch); budget--; this.redrawsThisFrame++; }
      if (!this.live && (!ch.tcanvas || (ch.tdirty && budget > 0))) { this.renderTrees(ch); budget--; }
    }

    ctx.imageSmoothingEnabled = z < 1;
    this.chunksDrawn = 0;
    const blit = (key) => {
      for (let cy = cy0; cy <= cy1; cy++) {
        for (let cx = cx0; cx <= cx1; cx++) {
          const ch = grid.get(cx, cy);
          const cv = ch[key];
          if (!cv) continue;
          const dx0 = Math.round(ox + cx * CPX * z);
          const dx1 = Math.round(ox + (cx + 1) * CPX * z);
          const dy0 = Math.round(oy + (cy * CPX - PAD) * z);
          const dy1 = Math.round(oy + (cy + 1) * CPX * z);
          ctx.drawImage(cv, dx0, dy0, dx1 - dx0, dy1 - dy0);
          this.chunksDrawn++;
        }
      }
    };
    blit('canvas');
    ctx.imageSmoothingEnabled = false;

    if (z >= CONFIG.ANIM_MIN_ZOOM) this.drawAnimated(ctx, cam, time);

    if (this.live) this.drawLiveTrees(ctx, cam, time);
    else { ctx.imageSmoothingEnabled = z < 1; blit('tcanvas'); ctx.imageSmoothingEnabled = false; }
  }

  visibleTiles(cam, padX = 0, padTop = 0, padBottom = 0) {
    const { w: W, h: H } = this.world;
    const z = cam.zoom, ox = cam.originX(), oy = cam.originY();
    return {
      tx0: Math.max(0, Math.floor(-ox / z / TS) - padX),
      tx1: Math.min(W - 1, Math.floor((cam.viewW - ox) / z / TS) + padX),
      ty0: Math.max(0, Math.floor(-oy / z / TS) - padTop),
      ty1: Math.min(H - 1, Math.floor((cam.viewH - oy) / z / TS) + padBottom),
    };
  }

  /** Trees with wind sway; a gust wave rolls across the forest. */
  drawLiveTrees(ctx, cam, time) {
    const { w: W, deco } = this.world;
    const { tx0, tx1, ty0, ty1 } = this.visibleTiles(cam, 1, 0, OVER + 1);
    const wind = this.wind >= 0 ? 1 : -1;
    ctx.setTransform(cam.zoom, 0, 0, cam.zoom, cam.originX(), cam.originY());
    for (let y = ty0; y <= ty1; y++) {
      let i = y * W + tx0;
      for (let x = tx0; x <= tx1; x++, i++) {
        const d = deco[i];
        if (!d || DECO_DEFS[d].kind !== 'tree') continue;
        const p = placeDeco(d, x, y);
        if (!p) continue;
        let f = 1;
        if (p.rec.sway) {
          const phs = time * 1.5 - (x * wind) * 0.21 - y * 0.09;
          const s = Math.sin(phs) * 0.65 + Math.sin(phs * 0.43 + y * 0.07) * 0.55;
          f = s > 0.72 ? 1 + wind : s < -1.05 ? 1 - wind : 1;
        }
        ctx.drawImage(p.rec.frames[f], p.left, p.top);
      }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  /** Water glints, surf pulses and lava glow, drawn live over the cached chunks. */
  drawAnimated(ctx, cam, time) {
    const { w: W, h: H, tiles } = this.world;
    const { tx0, tx1, ty0, ty1 } = this.visibleTiles(cam);
    if ((tx1 - tx0 + 1) * (ty1 - ty0 + 1) > 26000) return;
    ctx.setTransform(cam.zoom, 0, 0, cam.zoom, cam.originX(), cam.originY());
    const solid = (x, y) => {
      if (x < 0 || y < 0 || x >= W || y >= H) return false;
      const t = tiles[y * W + x];
      return !TILE_DEFS[t].water && t !== T.ICE;
    };
    for (let ty = ty0; ty <= ty1; ty++) {
      let i = ty * W + tx0;
      for (let tx = tx0; tx <= tx1; tx++, i++) {
        const t = tiles[i];
        if (t !== T.SHALLOW && t !== T.DEEP) continue;
        const hh = ph(tx * 3 + 11, ty * 5 + 7);
        // sparkle glints
        const period = 5 + (hh & 7);
        const p = (time + ((hh >>> 4) & 255) / 37) % period;
        if (p < 0.9) {
          const a = Math.sin(p / 0.9 * Math.PI);
          ctx.globalAlpha = a * (t === T.DEEP ? 0.35 : 0.55);
          ctx.fillStyle = '#eaf8ff';
          const gx = tx * TS + 1 + ((hh >>> 12) & 3), gy = ty * TS + 1 + ((hh >>> 14) & 5);
          ctx.fillRect(gx, gy, a > 0.6 ? 3 : 2, 1);
          if (a > 0.92 && ((hh >>> 20) & 3) === 0) { ctx.fillRect(gx + 1, gy - 1, 1, 3); }
        }
        // surf: foam lines that wash in and out along the shore
        const up = solid(tx, ty - 1), dn = solid(tx, ty + 1), lf = solid(tx - 1, ty), rt = solid(tx + 1, ty);
        if (up || dn || lf || rt) {
          const wv = Math.sin(time * 1.4 - (tx * 0.55 + ty * 0.35));
          const off = 2.5 + wv * 1.5;
          ctx.globalAlpha = 0.28 + 0.22 * Math.max(0, wv);
          ctx.fillStyle = '#f4fbff';
          const gap = (hh >>> 7) & 7;
          if (up) { ctx.fillRect(tx * TS, ty * TS + off, gap, 1); ctx.fillRect(tx * TS + gap + 1, ty * TS + off, TS - gap - 1, 1); }
          if (dn) { ctx.fillRect(tx * TS, (ty + 1) * TS - off - 1, TS - gap, 1); }
          if (lf) { ctx.fillRect(tx * TS + off, ty * TS + 1, 1, TS - 2); }
          if (rt) { ctx.fillRect((tx + 1) * TS - off - 1, ty * TS + (gap & 3), 1, TS - 3); }
        }
      }
    }
    // lava pulse and bubbles
    for (let ty = ty0; ty <= ty1; ty++) {
      let i = ty * W + tx0;
      for (let tx = tx0; tx <= tx1; tx++, i++) {
        if (tiles[i] !== T.LAVA) continue;
        const hh = ph(tx, ty);
        ctx.fillStyle = '#ffe680';
        ctx.globalAlpha = 0.1 + 0.1 * Math.sin(time * 2.2 + (hh & 255) / 40 + tx * 0.4);
        ctx.fillRect(tx * TS, ty * TS, TS, TS);
        if (((hh >>> 8) & 3) === 0) {
          const p = (time * 0.7 + (hh & 63) / 20) % 2.2;
          if (p < 0.7) {
            const r = p / 0.7;
            ctx.globalAlpha = 0.9 * Math.sin(r * Math.PI);
            ctx.fillStyle = '#fff4b0';
            const bx = tx * TS + 2 + ((hh >>> 12) & 3), by = ty * TS + 2 + ((hh >>> 16) & 3);
            ctx.fillRect(bx, by, r < 0.6 ? 2 : 3, r < 0.6 ? 2 : 1);
          }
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

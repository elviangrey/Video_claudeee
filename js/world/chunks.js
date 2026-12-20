// Chunk bookkeeping: which 32x32 tile blocks need redrawing, and where.
import { CONFIG } from '../config.js';

function full() { return { c0: 0, r0: 0, c1: CONFIG.CHUNK - 1, r1: CONFIG.CHUNK - 1 }; }
function grow(d, c0, r0, c1, r1) {
  if (!d) return { c0, r0, c1, r1 };
  if (c0 < d.c0) d.c0 = c0; if (r0 < d.r0) d.r0 = r0;
  if (c1 > d.c1) d.c1 = c1; if (r1 > d.r1) d.r1 = r1;
  return d;
}

export class Chunk {
  constructor(cx, cy) {
    this.cx = cx; this.cy = cy;
    // Two cached layers: ground (terrain, small decorations, shadows) and
    // trees (used when zoomed out; zoomed in, trees are drawn live so they sway).
    this.canvas = null; this.ctx = null;
    this.tcanvas = null; this.tctx = null;
    this.dirty = full();
    this.tdirty = full();
    this.rendered = false;
  }
  addDirty(c0, r0, c1, r1) {
    this.dirty = grow(this.dirty, c0, r0, c1, r1);
    this.tdirty = grow(this.tdirty, c0, r0, c1, r1);
  }
}

export class ChunkGrid {
  constructor(w, h) {
    const CS = CONFIG.CHUNK;
    this.CS = CS;
    this.cw = Math.ceil(w / CS);
    this.ch = Math.ceil(h / CS);
    this.w = w; this.h = h;
    this.chunks = [];
    for (let cy = 0; cy < this.ch; cy++) for (let cx = 0; cx < this.cw; cx++) this.chunks.push(new Chunk(cx, cy));
  }
  get(cx, cy) { return this.chunks[cy * this.cw + cx]; }

  /** Mark tiles x0..x1, y0..y1 (inclusive) dirty, plus a 1-tile border for edge blending. */
  markTiles(x0, y0, x1, y1) {
    const CS = this.CS;
    x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1);
    x1 = Math.min(this.w - 1, x1 + 1); y1 = Math.min(this.h - 1, y1 + 1);
    const cx0 = Math.floor(x0 / CS), cx1 = Math.floor(x1 / CS);
    const cy0 = Math.floor(y0 / CS), cy1 = Math.floor(y1 / CS);
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      const bx = cx * CS, by = cy * CS;
      this.get(cx, cy).addDirty(
        Math.max(0, x0 - bx), Math.max(0, y0 - by),
        Math.min(CS - 1, x1 - bx), Math.min(CS - 1, y1 - by),
      );
    }
  }

  markAll() {
    for (const c of this.chunks) { c.dirty = full(); c.tdirty = full(); }
  }
}

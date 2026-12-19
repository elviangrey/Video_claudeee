// Minimap: one pixel per tile, updated incrementally.
import { TILE_DEFS, DECO_DEFS } from '../world/tiles.js';

function u32(hex, f = 1) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return (255 << 24 | c(n & 255) << 16 | c((n >> 8) & 255) << 8 | c((n >> 16) & 255)) >>> 0;
}

export class Minimap {
  constructor(world) {
    this.world = world;
    this.canvas = document.createElement('canvas');
    this.canvas.width = world.w;
    this.canvas.height = world.h;
    this.ctx = this.canvas.getContext('2d');
    this.img = this.ctx.createImageData(world.w, world.h);
    this.buf = new Uint32Array(this.img.data.buffer);
    this.tileCols = TILE_DEFS.map((d) => [0.86, 0.93, 1, 1.07].map((f) => u32(d.colors[0], f)));
    this.decoCols = DECO_DEFS.map((d) => (d && d.mini ? u32(d.mini) : 0));
    this.dirty = null;
    this.refreshAll();
  }

  colorAt(i) {
    const w = this.world;
    const d = w.deco[i];
    if (d && this.decoCols[d]) return this.decoCols[d];
    const t = w.tiles[i];
    const def = TILE_DEFS[t];
    const e = w.elev[i];
    const shadeIdx = def.water ? (e > 80 ? 2 : 1) : Math.min(3, Math.max(0, ((e - 100) / 40) | 0));
    return this.tileCols[t][shadeIdx];
  }

  refreshAll() {
    const n = this.world.w * this.world.h;
    for (let i = 0; i < n; i++) this.buf[i] = this.colorAt(i);
    this.ctx.putImageData(this.img, 0, 0);
    this.dirty = null;
  }

  updateRect(x0, y0, x1, y1) {
    const { w, h } = this.world;
    x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(w - 1, x1); y1 = Math.min(h - 1, y1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.buf[y * w + x] = this.colorAt(y * w + x);
    const d = this.dirty;
    if (!d) this.dirty = { x0, y0, x1, y1 };
    else { d.x0 = Math.min(d.x0, x0); d.y0 = Math.min(d.y0, y0); d.x1 = Math.max(d.x1, x1); d.y1 = Math.max(d.y1, y1); }
  }

  flush() {
    const d = this.dirty;
    if (!d) return;
    this.ctx.putImageData(this.img, 0, 0, d.x0, d.y0, d.x1 - d.x0 + 1, d.y1 - d.y0 + 1);
    this.dirty = null;
  }
}

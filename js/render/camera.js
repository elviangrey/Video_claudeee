// Camera: pan, eased zoom to integer levels, follow, shake.
// Coordinates: world = art pixels; screen = device pixels.
import { CONFIG } from '../config.js';

const LEVELS = CONFIG.ZOOM_LEVELS;

export class Camera {
  constructor(worldW, worldH) {
    this.ww = worldW; this.wh = worldH;
    this.x = worldW / 2; this.y = worldH / 2;
    this.zoom = 4; this.targetZoom = 4;
    this.anchorX = 0; this.anchorY = 0;
    this.viewW = 1; this.viewH = 1;
    this.minZoom = LEVELS[0]; this.maxZoom = LEVELS[LEVELS.length - 1];
    this.follow = null;
    this.shake = 0; this.shakeX = 0; this.shakeY = 0;
  }

  setView(w, h) {
    this.viewW = w; this.viewH = h;
    const fit = Math.min(w / this.ww, h / this.wh);
    let m = LEVELS[0];
    for (const l of LEVELS) if (l <= fit) m = l;
    this.minZoom = m;
    this.zoom = clamp(this.zoom, this.minZoom, this.maxZoom);
    this.targetZoom = clamp(this.targetZoom, this.minZoom, this.maxZoom);
    this.anchorX = w / 2; this.anchorY = h / 2;
    this.clamp();
  }

  /** Exact (unrounded) screen position of world origin. */
  get ox() { return this.viewW / 2 - this.x * this.zoom; }
  get oy() { return this.viewH / 2 - this.y * this.zoom; }
  /** Rounded origin used for drawing (pixel-perfect at integer zooms). */
  originX() { return Math.round(this.ox + this.shakeX); }
  originY() { return Math.round(this.oy + this.shakeY); }

  screenToWorld(sx, sy) { return { x: (sx - this.ox) / this.zoom, y: (sy - this.oy) / this.zoom }; }
  worldToScreen(wx, wy) { return { x: wx * this.zoom + this.originX(), y: wy * this.zoom + this.originY() }; }

  pan(dx, dy) {
    this.x -= dx / this.zoom;
    this.y -= dy / this.zoom;
    this.follow = null;
    this.clamp();
  }

  zoomAt(sx, sy, z) {
    z = clamp(z, this.minZoom * 0.8, this.maxZoom * 1.15);
    const w = this.screenToWorld(sx, sy);
    this.zoom = z;
    this.x = w.x - (sx - this.viewW / 2) / z;
    this.y = w.y - (sy - this.viewH / 2) / z;
    this.clamp();
  }

  setTargetZoom(z, sx, sy) {
    this.targetZoom = clamp(z, this.minZoom, this.maxZoom);
    this.anchorX = sx ?? this.viewW / 2;
    this.anchorY = sy ?? this.viewH / 2;
  }

  levels() { return LEVELS.filter((l) => l >= this.minZoom && l <= this.maxZoom); }

  stepZoom(dir, sx, sy) {
    const L = this.levels();
    let idx = 0, best = Infinity;
    L.forEach((l, i) => { const d = Math.abs(Math.log(l / this.targetZoom)); if (d < best) { best = d; idx = i; } });
    idx = clamp(idx + dir, 0, L.length - 1);
    this.setTargetZoom(L[idx], sx, sy);
  }

  snap(sx, sy) {
    const L = this.levels();
    let pick = L[0], best = Infinity;
    for (const l of L) { const d = Math.abs(Math.log(l / this.zoom)); if (d < best) { best = d; pick = l; } }
    this.setTargetZoom(pick, sx, sy);
  }

  centerOn(wx, wy) { this.x = wx; this.y = wy; this.clamp(); }

  addShake(amount) { this.shake = Math.min(30, this.shake + amount); }

  update(dt) {
    if (Math.abs(this.zoom - this.targetZoom) > 1e-4) {
      const k = 1 - Math.exp(-CONFIG.ZOOM_EASE * dt);
      let z = this.zoom + (this.targetZoom - this.zoom) * k;
      if (Math.abs(z - this.targetZoom) < this.targetZoom * 0.004) z = this.targetZoom;
      this.zoomAt(this.anchorX, this.anchorY, z);
    }
    if (this.follow) {
      const f = this.follow;
      if (f.dead) this.follow = null;
      else {
        const k = 1 - Math.exp(-6 * dt);
        this.x += (f.x - this.x) * k;
        this.y += (f.y - this.y) * k;
        this.clamp();
      }
    }
    if (this.shake > 0.1) {
      this.shakeX = (Math.random() * 2 - 1) * this.shake;
      this.shakeY = (Math.random() * 2 - 1) * this.shake;
      this.shake *= Math.exp(-6 * dt);
    } else { this.shake = 0; this.shakeX = 0; this.shakeY = 0; }
  }

  clamp() {
    this.x = clamp(this.x, 0, this.ww);
    this.y = clamp(this.y, 0, this.wh);
  }
}

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

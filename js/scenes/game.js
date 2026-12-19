// In-game scene: world view, camera controls, minimap.
import { Scene } from './scene.js';
import { CONFIG } from '../config.js';
import { Renderer } from '../render/renderer.js';
import { Camera } from '../render/camera.js';
import { Minimap } from '../render/minimap.js';
import { h } from '../ui/widgets.js';

const TS = CONFIG.TILE;

export class GameScene extends Scene {
  enter() {
    const world = this.world = this.params.world;
    this.renderer = new Renderer(world);
    this.camera = new Camera(world.w * TS, world.h * TS);
    this.minimap = new Minimap(world);
    this.makeRoot('game-screen');
    this.buildMinimap();
    this.onResize();
    const z = this.defaultZoom();
    this.camera.zoom = this.camera.targetZoom = z;
  }

  defaultZoom() {
    // Aim for tiles about 16 css px wide.
    const want = 2 * this.app.dpr;
    let best = CONFIG.ZOOM_LEVELS[0];
    for (const l of CONFIG.ZOOM_LEVELS) if (Math.abs(l - want) < Math.abs(best - want)) best = l;
    return Math.max(best, this.camera.minZoom);
  }

  buildMinimap() {
    const cv = this.mmCanvas = h('canvas', { width: this.world.w, height: this.world.h });
    const wrap = h('div', { class: 'panel minimap-wrap pe' }, cv);
    const jump = (e) => {
      const r = cv.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width * this.world.w * TS;
      const y = (e.clientY - r.top) / r.height * this.world.h * TS;
      this.camera.follow = null;
      this.camera.centerOn(x, y);
    };
    let down = false;
    cv.addEventListener('pointerdown', (e) => { down = true; cv.setPointerCapture(e.pointerId); jump(e); e.stopPropagation(); });
    cv.addEventListener('pointermove', (e) => { if (down) jump(e); });
    cv.addEventListener('pointerup', () => { down = false; });
    cv.addEventListener('pointercancel', () => { down = false; });
    this.el.appendChild(wrap);
  }

  onResize() { this.camera.setView(this.app.width, this.app.height); }

  // ---------- Input ----------
  onDragStart() {}
  onDragMove(x, y, dx, dy) { this.camera.pan(dx * this.app.dpr, dy * this.app.dpr); }
  onDragEnd() {}
  onPinch(cx, cy, scale, dx, dy) {
    const d = this.app.dpr;
    this.camera.pan(dx * d, dy * d);
    this.camera.zoomAt(cx * d, cy * d, this.camera.zoom * scale);
    this.camera.targetZoom = this.camera.zoom;
  }
  onPinchEnd(cx, cy) { this.camera.snap(cx * this.app.dpr, cy * this.app.dpr); }
  onWheel(x, y, dy) { this.camera.stepZoom(dy > 0 ? -1 : 1, x * this.app.dpr, y * this.app.dpr); }

  update(dt) {
    const k = this.app.input;
    const sp = CONFIG.KEY_PAN_SPEED * this.app.dpr * dt;
    let px = 0, py = 0;
    if (k.isDown('KeyA') || k.isDown('ArrowLeft')) px += sp;
    if (k.isDown('KeyD') || k.isDown('ArrowRight')) px -= sp;
    if (k.isDown('KeyW') || k.isDown('ArrowUp')) py += sp;
    if (k.isDown('KeyS') || k.isDown('ArrowDown')) py -= sp;
    if (px || py) this.camera.pan(px, py);
    this.camera.update(dt);
  }

  render(ctx) {
    this.renderer.draw(ctx, this.camera, this.app.time);
    this.drawMinimap();
  }

  drawMinimap() {
    this.minimap.flush();
    const c = this.mmCanvas.getContext('2d');
    const W = this.world.w, H = this.world.h;
    c.imageSmoothingEnabled = false;
    c.drawImage(this.minimap.canvas, 0, 0);
    const cam = this.camera;
    const a = cam.screenToWorld(0, 0), b = cam.screenToWorld(cam.viewW, cam.viewH);
    const lw = Math.max(1, Math.round(W / 70));
    c.strokeStyle = '#fff';
    c.lineWidth = lw;
    c.strokeRect(a.x / TS + lw / 2, a.y / TS + lw / 2, (b.x - a.x) / TS - lw, (b.y - a.y) / TS - lw);
  }

  debugText() { return `z${this.camera.zoom.toFixed(2)} ch${this.renderer.chunksDrawn} rd${this.renderer.redrawsThisFrame}`; }
}

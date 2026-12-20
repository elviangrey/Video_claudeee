// In-game scene: world view, HUD, toolbar, tools, simulation clock.
import { Scene } from './scene.js';
import { CONFIG } from '../config.js';
import { settings } from '../core/settings.js';
import { t } from '../data/strings.js';
import { Renderer } from '../render/renderer.js';
import { Camera } from '../render/camera.js';
import { Minimap } from '../render/minimap.js';
import { Particles } from '../render/particles.js';
import { Ambient } from '../render/ambient.js';
import { drawVignette } from '../render/vignette.js';
import { Simulation } from '../sim/simulation.js';
import { Effects, RainCloud } from '../sim/effects.js';
import { Hud } from '../ui/hud.js';
import { Toolbar } from '../ui/toolbar.js';
import { openPanel } from '../ui/panels.js';
import { toast } from '../ui/widgets.js';
import { hideTooltip } from '../ui/tooltips.js';
import { getHandler } from '../powers/powers.js';
import { brushTiles } from '../powers/terrainTools.js';
import { sfx } from '../audio/sfx.js';
import { music } from '../audio/music.js';
import { resetBackdrop } from './backdrop.js';

const TS = CONFIG.TILE;

export class GameScene extends Scene {
  enter() {
    const world = this.world = this.params.world;
    this.renderer = new Renderer(world);
    this.camera = new Camera(world.w * TS, world.h * TS);
    this.minimap = new Minimap(world);
    this.particles = new Particles();
    this.sim = new Simulation(world);
    this.effects = new Effects(this);
    this.sim.addSystem(this.effects);
    this.view = { territory: true, names: settings.showNames !== 'never', weather: true };
    this.brush = { size: 3, shape: 'round' };
    this.tool = null;
    this.stroke = null;
    this.hover = null;
    this.population = 0;
    this.langTick = 0;
    this.wind = (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 5);
    this.renderer.wind = this.wind;
    this.ambient = new Ambient(this);

    this.makeRoot('game-screen');
    this.hud = new Hud(this);
    this.toolbar = new Toolbar(this);
    this.onResize();
    this.camera.zoom = this.camera.targetZoom = this.defaultZoom();
    this.focusLand();
    resetBackdrop(); // fresh menu world next time
    music.start();
    setTimeout(() => toast(t('game.hint'), 2600), 400);
  }

  exit() { music.stop(); hideTooltip(); super.exit(); }

  defaultZoom() {
    const want = 2 * this.app.dpr; // tiles about 16 css px
    let best = CONFIG.ZOOM_LEVELS[0];
    for (const l of CONFIG.ZOOM_LEVELS) if (Math.abs(l - want) < Math.abs(best - want)) best = l;
    return Math.max(best, this.camera.minZoom);
  }

  /** Start the camera over land near the middle, if there is any. */
  focusLand() {
    const w = this.world;
    const cx = w.w >> 1, cy = w.h >> 1;
    for (let r = 0; r < w.w / 2; r += 2) {
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        const x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r);
        if (x < 0 || y < 0 || x >= w.w || y >= w.h) continue;
        const tt = w.tiles[y * w.w + x];
        if (tt >= 2 && tt !== 15) { this.camera.centerOn(x * TS + 4, y * TS + 4); return; }
      }
    }
  }

  onResize() { this.camera.setView(this.app.width, this.app.height); }

  onSettingsChanged(k) {
    if (k === 'language') { this.langTick++; this.hud.refresh(true); this.toolbar.relabel(); }
    if (k === 'showNames') this.view.names = settings.showNames !== 'never';
  }

  // ---------- Game actions ----------
  setTool(tool) {
    if (tool) sfx.select(); else if (this.tool) sfx.deselect();
    this.tool = tool;
    this.stroke = null;
    this.toolbar.refresh();
  }

  toggleView(tool) {
    this.view[tool.key] = !this.view[tool.key];
    toast(t(this.view[tool.key] ? 'game.toggle.on' : 'game.toggle.off', { name: t('tool.' + tool.id) }));
  }

  openPanel(kind) { openPanel(this, kind); }
  openPauseMenu() { this.stroke = null; this.app.push('pause'); }
  togglePause() { this.sim.paused = !this.sim.paused; this.hud.refresh(); }
  cycleSpeed() { this.sim.cycleSpeed(); if (this.sim.paused) this.sim.paused = false; this.hud.refresh(); }

  /** Call after changing tiles/decorations in a rectangle. */
  changed(x0, y0, x1, y1) {
    this.renderer.markTiles(x0, y0, x1, y1);
    this.minimap.updateRect(x0, y0, x1, y1);
  }

  spawnRainCloud(x, y) {
    this.effects.add(new RainCloud(x, y, this.wind));
    sfx.rain();
    sfx.pop();
  }

  // ---------- Input ----------
  tileAt(cssX, cssY) {
    const p = this.camera.screenToWorld(cssX * this.app.dpr, cssY * this.app.dpr);
    return { x: Math.floor(p.x / TS), y: Math.floor(p.y / TS) };
  }

  inWorld(p) { return p.x >= 0 && p.y >= 0 && p.x < this.world.w && p.y < this.world.h; }

  applyAt(x, y) {
    if (!this.tool || !this.inWorld({ x, y })) return;
    const fn = getHandler(this.tool);
    if (fn) fn(this, this.tool, x, y, this.stroke);
    if (this.stroke) this.stroke.lastApply = performance.now();
  }

  beginStroke(cssX, cssY) {
    const p = this.tileAt(cssX, cssY);
    this.stroke = { x: p.x, y: p.y, lastApply: 0, cool: new Map() };
    this.applyAt(p.x, p.y);
  }

  moveStroke(cssX, cssY) {
    const s = this.stroke;
    const p = this.tileAt(cssX, cssY);
    if (p.x === s.x && p.y === s.y) return;
    // Walk the line so fast strokes leave no gaps.
    let x0 = s.x, y0 = s.y;
    const dx = Math.abs(p.x - x0), dy = -Math.abs(p.y - y0);
    const sx = x0 < p.x ? 1 : -1, sy = y0 < p.y ? 1 : -1;
    let err = dx + dy;
    const step = Math.max(1, Math.floor(this.brush.size / 2));
    let n = 0;
    while (x0 !== p.x || y0 !== p.y) {
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
      if (++n % step === 0 || (x0 === p.x && y0 === p.y)) this.applyAt(x0, y0);
    }
    s.x = p.x; s.y = p.y;
  }

  wantsPaint(info) { return this.tool && this.tool.kind !== 'toggle' && this.tool.kind !== 'panel' && !(info.pointerType === 'mouse' && info.button !== 0); }

  onTap(x, y, info) {
    if (!this.wantsPaint(info)) return;
    this.beginStroke(x, y);
    this.stroke = null;
  }
  onDragStart(x, y, info) {
    this.panning = !this.wantsPaint(info);
    if (!this.panning) this.beginStroke(x, y);
  }
  onDragMove(x, y, dx, dy) {
    if (this.panning) this.camera.pan(dx * this.app.dpr, dy * this.app.dpr);
    else if (this.stroke) { this.moveStroke(x, y); this.hover = { x, y }; }
  }
  onDragEnd() { this.stroke = null; this.panning = false; }
  onPinch(cx, cy, scale, dx, dy) {
    const d = this.app.dpr;
    this.stroke = null;
    this.camera.pan(dx * d, dy * d);
    this.camera.zoomAt(cx * d, cy * d, this.camera.zoom * scale);
    this.camera.targetZoom = this.camera.zoom;
  }
  onPinchEnd(cx, cy) { this.camera.snap(cx * this.app.dpr, cy * this.app.dpr); }
  onWheel(x, y, dy) { this.camera.stepZoom(dy > 0 ? -1 : 1, x * this.app.dpr, y * this.app.dpr); }
  onHover(x, y) { this.hover = { x, y }; }

  onKeyDown(e) {
    const c = e.code;
    if (c === 'Space') { e.preventDefault(); this.togglePause(); }
    else if (c === 'Digit1' || c === 'Digit2' || c === 'Digit3' || c === 'Digit4') {
      this.sim.setSpeedIdx(+c.slice(5) - 1); this.sim.paused = false; this.hud.refresh();
    } else if (c === 'Escape') { if (this.tool) this.setTool(null); else this.openPauseMenu(); }
    else if (c === 'Equal' || c === 'NumpadAdd') this.camera.stepZoom(1);
    else if (c === 'Minus' || c === 'NumpadSubtract') this.camera.stepZoom(-1);
  }

  onCovered() { this.stroke = null; this.panning = false; }

  // ---------- Loop ----------
  update(dt) {
    const k = this.app.input;
    const sp = CONFIG.KEY_PAN_SPEED * this.app.dpr * dt;
    let px = 0, py = 0;
    if (k.isDown('KeyA') || k.isDown('ArrowLeft')) px += sp;
    if (k.isDown('KeyD') || k.isDown('ArrowRight')) px -= sp;
    if (k.isDown('KeyW') || k.isDown('ArrowUp')) py += sp;
    if (k.isDown('KeyS') || k.isDown('ArrowDown')) py -= sp;
    if (px || py) this.camera.pan(px, py);

    // Holding still with a repeating tool keeps applying it.
    if (this.stroke && this.tool && this.tool.repeat && performance.now() - this.stroke.lastApply > this.tool.repeat) {
      this.applyAt(this.stroke.x, this.stroke.y);
    }

    this.sim.update(dt);
    this.effects.frame(dt);
    this.particles.update(dt);
    this.camera.update(dt);
    this.ambient.setView(this.camera, this.app.dpr);
    this.ambient.update(dt);
    this.hudTimer = (this.hudTimer || 0) - dt;
    if (this.hudTimer <= 0) { this.hud.refresh(); this.hudTimer = 0.25; }
  }

  render(ctx) {
    const cam = this.camera;
    this.renderer.draw(ctx, cam, this.app.time);
    this.renderer.worldTransform(ctx, cam);
    this.ambient.drawLow(ctx, this.view.weather);
    this.particles.draw(ctx);
    this.effects.draw(ctx);
    this.ambient.drawHigh(ctx, this.view.weather);
    this.drawBrush(ctx);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawVignette(ctx, this.app.width, this.app.height);
    this.hud.drawMinimap();
  }

  drawBrush(ctx) {
    const tool = this.tool;
    if (!tool || !tool.brush) return;
    let p = null;
    if (this.stroke) p = { x: this.stroke.x, y: this.stroke.y };
    else if (this.hover) p = this.tileAt(this.hover.x, this.hover.y);
    if (!p || !this.inWorld(p)) return;
    const list = brushTiles(this.world, p.x, p.y, this.brush.size, this.brush.shape);
    const set = new Set();
    for (let k = 0; k < list.length; k += 2) set.add(list[k] + ',' + list[k + 1]);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (let k = 0; k < list.length; k += 2) ctx.fillRect(list[k] * TS, list[k + 1] * TS, TS, TS);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    const lw = Math.max(1 / this.camera.zoom, 0.5);
    for (let k = 0; k < list.length; k += 2) {
      const x = list[k], y = list[k + 1];
      if (!set.has(x + ',' + (y - 1))) ctx.fillRect(x * TS, y * TS, TS, lw);
      if (!set.has(x + ',' + (y + 1))) ctx.fillRect(x * TS, (y + 1) * TS - lw, TS, lw);
      if (!set.has((x - 1) + ',' + y)) ctx.fillRect(x * TS, y * TS, lw, TS);
      if (!set.has((x + 1) + ',' + y)) ctx.fillRect((x + 1) * TS - lw, y * TS, lw, TS);
    }
  }

  debugText() { return `z${this.camera.zoom.toFixed(2)} ch${this.renderer.chunksDrawn} rd${this.renderer.redrawsThisFrame} p${this.particles.list.length}`; }
}

// Animated menu backdrop: a small generated world drifting by, tiny folk
// wandering about, and the occasional lightning strike. Shared by the menu
// screens so it does not regenerate on every page change.
import { generateWorldSync } from '../world/worldGen.js';
import { Renderer } from '../render/renderer.js';
import { Ambient } from '../render/ambient.js';
import { Particles } from '../render/particles.js';
import { Camera } from '../render/camera.js';
import { unitSprite, RACES, shadowSprite } from '../render/sprites.js';
import { KINGDOM_COLORS } from '../render/palettes.js';
import { TILE_DEFS, T } from '../world/tiles.js';
import { randomSeed } from '../civ/names.js';
import { CONFIG } from '../config.js';

const TS = CONFIG.TILE;
let shared = null;

export function getBackdrop(app) {
  if (!shared) shared = new Backdrop(app);
  shared.app = app;
  return shared;
}
export function resetBackdrop() { shared = null; }

class Backdrop {
  constructor(app) {
    this.app = app;
    const presets = ['continents', 'archipelago', 'pangaea', 'jungle', 'island'];
    const preset = presets[Math.floor(Math.random() * presets.length)];
    this.world = generateWorldSync({ seed: randomSeed(), size: 'small', preset, forest: 60, water: preset === 'island' ? 30 : 45 });
    this.renderer = new Renderer(this.world);
    this.cam = new Camera(this.world.w * TS, this.world.h * TS);
    this.particles = new Particles();
    this.wind = 4;
    this.renderer.wind = this.wind;
    this.ambient = new Ambient(this);
    this.t = Math.random() * 100;
    this.walkers = [];
    this.bolt = null;
    this.flash = 0;
    this.nextBolt = 4 + Math.random() * 4;
    this.spawnWalkers(40);
  }

  walkable(tx, ty) {
    const w = this.world;
    if (tx < 0 || ty < 0 || tx >= w.w || ty >= w.h) return false;
    const t = w.tiles[ty * w.w + tx];
    return TILE_DEFS[t].walkable && !TILE_DEFS[t].water && t !== T.MOUNTAIN && t !== T.SNOW;
  }

  spawnWalkers(n) {
    const w = this.world;
    // Cluster folk into a few small groups so they look like tribes.
    for (let g = 0, tries = 0; g < 8 && tries < 3000; tries++) {
      const tx = Math.floor(Math.random() * w.w), ty = Math.floor(Math.random() * w.h);
      if (!this.walkable(tx, ty)) continue;
      const race = RACES[g % RACES.length];
      const color = KINGDOM_COLORS[(g * 3) % KINGDOM_COLORS.length];
      for (let k = 0; k < n / 8; k++) {
        this.walkers.push({ x: tx * TS + 4, y: ty * TS + 6, gx: tx, gy: ty, tx: tx * TS + 4, ty: ty * TS + 6, race, color, wait: Math.random() * 2, anim: Math.random() });
      }
      g++;
    }
  }

  update(dt) {
    this.t += dt;
    const cam = this.cam;
    cam.setView(this.app.width, this.app.height);
    const z = Math.max(2, Math.round(this.app.dpr * 2));
    cam.zoom = z; cam.targetZoom = z;
    const W = this.world.w * TS, H = this.world.h * TS;
    cam.x = W * (0.5 + 0.26 * Math.sin(this.t * 0.023));
    cam.y = H * (0.5 + 0.26 * Math.cos(this.t * 0.017));
    this.ambient.setView(cam, this.app.dpr);
    this.ambient.update(dt);
    this.particles.update(dt);

    for (const u of this.walkers) {
      const dx = u.tx - u.x, dy = u.ty - u.y;
      const d = Math.hypot(dx, dy);
      if (d < 0.5) {
        u.wait -= dt;
        if (u.wait <= 0) {
          for (let k = 0; k < 8; k++) {
            const nx = u.gx + Math.round(Math.random() * 8 - 4), ny = u.gy + Math.round(Math.random() * 8 - 4);
            if (this.walkable(nx, ny)) { u.tx = nx * TS + 1 + Math.random() * 6; u.ty = ny * TS + 3 + Math.random() * 4; break; }
          }
          u.wait = 0.5 + Math.random() * 2.5;
        }
      } else {
        const sp = 7 * dt;
        u.x += dx / d * Math.min(sp, d);
        u.y += dy / d * Math.min(sp, d);
        u.anim += dt * 4;
      }
    }

    this.nextBolt -= dt;
    if (this.nextBolt <= 0) {
      this.nextBolt = 5 + Math.random() * 7;
      const p = cam.screenToWorld(this.app.width * (0.15 + Math.random() * 0.7), this.app.height * (0.35 + Math.random() * 0.5));
      const pts = [];
      let x = p.x + (Math.random() * 40 - 20), y = p.y - 160;
      pts.push([x, y]);
      while (y < p.y) { y += 8 + Math.random() * 10; x += (p.x - x) * 0.25 + (Math.random() * 12 - 6); pts.push([x, Math.min(y, p.y)]); }
      pts[pts.length - 1] = [p.x, p.y];
      this.bolt = { pts, life: 0.35 };
      this.flash = 0.35;
    }
    if (this.bolt) { this.bolt.life -= dt; if (this.bolt.life <= 0) this.bolt = null; }
    this.flash = Math.max(0, this.flash - dt);
  }

  render(ctx) {
    const cam = this.cam;
    this.renderer.draw(ctx, cam, this.app.time);
    this.renderer.worldTransform(ctx, cam);
    this.ambient.drawLow(ctx);
    this.particles.draw(ctx);
    const sorted = this.walkers.slice().sort((a, b) => a.y - b.y);
    const sh = shadowSprite(5);
    for (const u of sorted) {
      const moving = Math.hypot(u.tx - u.x, u.ty - u.y) > 0.5;
      const spr = unitSprite(u.race, u.color, moving ? (Math.floor(u.anim) & 1) : 0);
      const x = Math.round(u.x - spr.width / 2), y = Math.round(u.y);
      ctx.drawImage(sh, x, y - 1);
      ctx.drawImage(spr, x, y - spr.height);
    }
    this.ambient.drawHigh(ctx);
    if (this.bolt) {
      const a = Math.min(1, this.bolt.life / 0.2);
      ctx.globalAlpha = a;
      for (const [col, wdt] of [['#9fd8ff', 3], ['#ffffff', 1]]) {
        ctx.strokeStyle = col; ctx.lineWidth = wdt;
        ctx.beginPath();
        this.bolt.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = 'rgba(8,10,20,0.28)';
    ctx.fillRect(0, 0, this.app.width, this.app.height);
    if (this.flash > 0) {
      ctx.fillStyle = `rgba(230,240,255,${this.flash * 0.6})`;
      ctx.fillRect(0, 0, this.app.width, this.app.height);
    }
  }
}

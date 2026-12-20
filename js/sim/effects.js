// World effects that live for a while: rain clouds now; tornadoes, meteors
// and friends arrive with the disasters update.
import { buildCloud } from '../render/cloudArt.js';
import { mulberry32 } from '../world/noise.js';
import { rainOnTile } from '../powers/terrainTools.js';
import { settings } from '../core/settings.js';

let rainClouds = null;
function cloudSpr(k) {
  if (!rainClouds) {
    const rnd = mulberry32(4242);
    rainClouds = [0, 1, 2].map(() => buildCloud(rnd, 58 + Math.floor(rnd() * 10), 30, true));
  }
  return rainClouds[k % rainClouds.length];
}

export class RainCloud {
  constructor(x, y, wind) {
    this.x = x; this.y = y;
    this.vx = wind * (0.7 + Math.random() * 0.6);
    this.vy = (Math.random() - 0.5) * 2;
    this.life = 30;
    this.maxLife = 30;
    this.radius = 4; // tiles
    this.dead = false;
    this.bob = Math.random() * 6;
    this.kind = (Math.random() * 3) | 0;
  }

  tick(dt, game) {
    this.life -= dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.life <= 0 || this.x < -40 || this.y < -40 || this.x > game.world.w * 8 + 40 || this.y > game.world.h * 8 + 40) { this.dead = true; return; }
    // Water a few random tiles under the cloud each tick.
    const w = game.world;
    for (let k = 0; k < 3; k++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * this.radius;
      const tx = Math.floor(this.x / 8 + Math.cos(a) * r), ty = Math.floor(this.y / 8 + Math.sin(a) * r);
      if (tx >= 0 && ty >= 0 && tx < w.w && ty < w.h) rainOnTile(game, tx, ty);
    }
  }

  frame(dt, game) {
    if (game.sim.paused || !game.view.weather) return;
    const n = settings.quality === 'low' ? 1 : settings.quality === 'high' ? 4 : 2;
    const fade = Math.min(1, this.life / 3, (this.maxLife - this.life) / 1.5);
    for (let k = 0; k < n; k++) {
      if (Math.random() > fade) continue;
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * this.radius * 8;
      const gx = this.x + Math.cos(a) * r, gy = this.y + Math.sin(a) * r * 0.7;
      const vx = game.wind * 3;
      game.particles.emit({ x: gx - vx * 0.25, y: gy - 30, vx, vy: 120, life: 0.5, color: Math.random() < 0.5 ? '#a8d4ff' : '#cfe6ff', w: 1, h: 3, fade: false, groundY: gy,
        onLand: (p) => game.particles.emit({ x: p.x - 1, y: p.y, life: 0.18, color: '#d8ecff', w: 3, h: 1 }) });
    }
  }

  draw(ctx, game) {
    const c = cloudSpr(this.kind);
    const fade = Math.max(0, Math.min(1, this.life / 3, (this.maxLife - this.life) / 1.5));
    const bob = Math.round(Math.sin(game.app.time * 1.5 + this.bob));
    ctx.globalAlpha = 0.2 * fade;
    ctx.drawImage(c.shadow, Math.round(this.x - c.w / 2 + 6), Math.round(this.y - c.h * 0.55), c.w, Math.round(c.h * 0.6));
    ctx.globalAlpha = 0.94 * fade;
    ctx.drawImage(c.img, Math.round(this.x - c.w / 2), Math.round(this.y - 44 + bob));
    ctx.globalAlpha = 1;
  }
}

export class Effects {
  constructor(game) { this.game = game; this.items = []; }
  add(e) { this.items.push(e); return e; }
  tick(dt) {
    for (const e of this.items) e.tick(dt, this.game);
    this.items = this.items.filter((e) => !e.dead);
  }
  frame(dt) { for (const e of this.items) e.frame && e.frame(dt, this.game); }
  draw(ctx) {
    const sorted = this.items.slice().sort((a, b) => a.y - b.y);
    for (const e of sorted) e.draw(ctx, this.game);
  }
}

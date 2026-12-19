// World effects that live for a while: rain clouds now; tornadoes, meteors
// and friends arrive with the disasters update.
import { buildSprite } from '../render/sprites.js';
import { rainOnTile } from '../powers/terrainTools.js';
import { settings } from '../core/settings.js';

const CLOUD_ROWS = [
  '.......oooooo...........',
  '.....ooWWWWWWoo..ooo....',
  '....oWWWWWWWWWWooWWWo...',
  '..ooWWWWWWWWWWWWWWWWWo..',
  '.oWWWWWWWWWWWWWWWWWWWWo.',
  'oWWWWWWWWWWWWWWWWWWWWWWo',
  'owwWWWWWWWWWWWWWWWWWWwwo',
  'owwwwwwwWWWWWWWwwwwwwwwo',
  '.ossssssssssssssssssssso',
  '..oooooooooooooooooooo..',
];
let cloudSprite = null;
function cloudSpr() {
  if (!cloudSprite) cloudSprite = buildSprite(CLOUD_ROWS, { o: '#5a6a80', W: '#f2f5fa', w: '#d0d8e4', s: '#a8b4c4' });
  return cloudSprite;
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
      game.particles.emit({ x: gx, y: gy - 30, vx: -4, vy: 120, life: 0.5, color: '#a8d4ff', w: 1, h: 3, fade: false, groundY: gy,
        onLand: (p) => game.particles.emit({ x: p.x - 1, y: p.y, life: 0.15, color: '#d8ecff', w: 3, h: 1 }) });
    }
  }

  draw(ctx, game) {
    const spr = cloudSpr();
    const fade = Math.max(0, Math.min(1, this.life / 3, (this.maxLife - this.life) / 1.5));
    const bob = Math.round(Math.sin(game.app.time * 1.5 + this.bob));
    ctx.globalAlpha = 0.22 * fade;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(Math.round(this.x), Math.round(this.y), 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.92 * fade;
    ctx.drawImage(spr, Math.round(this.x - spr.width / 2), Math.round(this.y - 38 + bob));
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

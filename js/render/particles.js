// Lightweight particle system (world-space, art pixels).
import { CONFIG } from '../config.js';
import { settings } from '../core/settings.js';

export class Particles {
  constructor() {
    this.list = [];
    this.pool = [];
  }

  get max() { return CONFIG.MAX_PARTICLES[settings.quality] || 900; }

  /** p: { x, y, vx, vy, life, color, size, w, h, gravity, drag, fade, z } */
  emit(p) {
    if (this.list.length >= this.max) return null;
    const o = this.pool.pop() || {};
    o.x = p.x; o.y = p.y;
    o.vx = p.vx || 0; o.vy = p.vy || 0;
    o.life = o.maxLife = p.life || 1;
    o.color = p.color || '#fff';
    o.w = p.w || p.size || 1; o.h = p.h || p.size || 1;
    o.gravity = p.gravity || 0;
    o.drag = p.drag ?? 0;
    o.fade = p.fade !== false;
    o.groundY = p.groundY ?? null;
    o.onLand = p.onLand || null;
    this.list.push(o);
    return o;
  }

  burst(x, y, n, opts) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (opts.speed || 20) * (0.4 + Math.random() * 0.8);
      this.emit({
        x: x + (Math.random() - 0.5) * (opts.spread || 4), y: y + (Math.random() - 0.5) * (opts.spread || 4),
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (opts.up || 0),
        life: (opts.life || 0.6) * (0.6 + Math.random() * 0.8),
        color: Array.isArray(opts.color) ? opts.color[(Math.random() * opts.color.length) | 0] : opts.color,
        size: opts.size || 1, gravity: opts.gravity || 0, drag: opts.drag ?? 2,
      });
    }
  }

  update(dt) {
    const L = this.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i];
      p.life -= dt;
      if (p.groundY !== null && p.y >= p.groundY) { if (p.onLand) p.onLand(p); p.life = 0; }
      if (p.life <= 0) { L[i] = L[L.length - 1]; L.pop(); this.pool.push(p); continue; }
      p.vy += p.gravity * dt;
      if (p.drag) { const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  /** Draw with the world transform already set. */
  draw(ctx) {
    let lastColor = null;
    for (const p of this.list) {
      if (p.color !== lastColor) { ctx.fillStyle = p.color; lastColor = p.color; }
      ctx.globalAlpha = p.fade ? Math.min(1, p.life / p.maxLife * 1.5) : 1;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.w, p.h);
    }
    ctx.globalAlpha = 1;
  }
}

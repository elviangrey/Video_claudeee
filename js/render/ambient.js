// Ambient life: drifting clouds and their shadows, bird flocks, butterflies
// over flowers, jumping fish, falling leaves and lava embers. Purely visual;
// it only reads the world. Everything spawns near the camera view.
import { CONFIG } from '../config.js';
import { T, D } from '../world/tiles.js';
import { buildCloud } from './cloudArt.js';
import { mulberry32 } from '../world/noise.js';
import { settings } from '../core/settings.js';

const TS = CONFIG.TILE;

let cloudLib = null;
function clouds() {
  if (cloudLib) return cloudLib;
  const rnd = mulberry32(90210);
  cloudLib = [];
  for (let k = 0; k < 6; k++) cloudLib.push(buildCloud(rnd, 70 + Math.floor(rnd() * 60), 34 + Math.floor(rnd() * 14)));
  return cloudLib;
}

const LEAF_COLORS = {
  [D.OAK]: ['#4d9840', '#82c75f'], [D.AUTUMN]: ['#ea872c', '#f7aa42', '#c84222'], [D.JUNGLE]: ['#2e7f33', '#4aa948'],
  [D.ACACIA]: ['#7a8d2a', '#a9b642'], [D.MUSHROOM]: ['#cf8ae8', '#f4fff8'],
};
const BFLY = ['#ffffff', '#ffe14a', '#ff9d3a', '#9fc4ff', '#ff8fd0'];

export class Ambient {
  /** host: { world, particles?, wind } */
  constructor(host) {
    this.host = host;
    this.world = host.world;
    this.clouds = [];
    this.birds = [];
    this.flies = [];
    this.fish = [];
    this.leaves = [];
    this.t = 0;
    this.nextFlock = 3 + Math.random() * 4;
    this.nextFish = 1;
    this.view = { x0: 0, y0: 0, x1: 0, y1: 0, tile: 8 };
    this.seedClouds();
  }

  get quality() { return settings.quality === 'low' ? 0 : settings.quality === 'high' ? 2 : 1; }

  seedClouds() {
    const W = this.world.w * TS, H = this.world.h * TS;
    const n = Math.round((W * H) / 26000);
    const lib = clouds();
    for (let k = 0; k < n; k++) this.clouds.push({ x: Math.random() * W, y: Math.random() * H, c: lib[k % lib.length], s: 0.85 + Math.random() * 0.3 });
  }

  /** cam -> world-pixel view rectangle. */
  setView(cam, dpr) {
    const z = cam.zoom, ox = cam.originX(), oy = cam.originY();
    const v = this.view;
    v.x0 = -ox / z; v.y0 = -oy / z;
    v.x1 = (cam.viewW - ox) / z; v.y1 = (cam.viewH - oy) / z;
    v.tile = (z * TS) / (dpr || 1); // css px per tile
  }

  randomVisibleTile() {
    const v = this.view, w = this.world;
    const tx = Math.floor((v.x0 + Math.random() * (v.x1 - v.x0)) / TS);
    const ty = Math.floor((v.y0 + Math.random() * (v.y1 - v.y0)) / TS);
    if (tx < 0 || ty < 0 || tx >= w.w || ty >= w.h) return -1;
    return ty * w.w + tx;
  }

  update(dt) {
    this.t += dt;
    const w = this.world, v = this.view, wind = this.host.wind || 4;
    const W = w.w * TS, H = w.h * TS;
    // clouds drift and wrap around the world
    for (const c of this.clouds) {
      c.x += wind * 1.8 * dt;
      c.y += 0.6 * dt;
      if (c.x > W + 80) c.x -= W + 200; else if (c.x < -120) c.x += W + 200;
      if (c.y > H + 60) c.y -= H + 160;
    }

    // bird flocks
    this.nextFlock -= dt;
    if (this.nextFlock <= 0 && this.birds.length < 3) {
      this.nextFlock = 7 + Math.random() * 10;
      this.spawnFlock();
    }
    for (const f of this.birds) { f.x += f.vx * dt; f.y += f.vy * dt; f.life -= dt; }
    this.birds = this.birds.filter((f) => f.life > 0);

    const tile = v.tile;
    // butterflies around flowers
    if (tile >= 9 && this.flies.length < 6 + this.quality * 5) {
      for (let k = 0; k < 6; k++) {
        const i = this.randomVisibleTile();
        if (i < 0) continue;
        const d = w.deco[i];
        if (d >= D.FLOWER_RED && d <= D.FLOWER_BLUE && Math.random() < 0.15) {
          const x = (i % w.w) * TS + 4, y = Math.floor(i / w.w) * TS + 2;
          this.flies.push({ x, y, hx: x, hy: y, vx: 0, vy: 0, life: 10 + Math.random() * 14, col: BFLY[(Math.random() * BFLY.length) | 0], ph: Math.random() * 6 });
          break;
        }
      }
    }
    for (const b of this.flies) {
      b.life -= dt;
      b.vx += (Math.random() - 0.5) * 60 * dt + (b.hx - b.x) * 0.4 * dt;
      b.vy += (Math.random() - 0.5) * 60 * dt + (b.hy - b.y) * 0.4 * dt;
      b.vx *= 0.96; b.vy *= 0.96;
      b.x += b.vx * dt; b.y += b.vy * dt;
    }
    this.flies = this.flies.filter((b) => b.life > 0);

    // fish jumping out of the water
    this.nextFish -= dt;
    if (this.nextFish <= 0 && tile >= 6) {
      this.nextFish = 0.6 + Math.random() * 1.4;
      for (let k = 0; k < 8; k++) {
        const i = this.randomVisibleTile();
        if (i < 0) continue;
        const t = w.tiles[i];
        if (t === T.SHALLOW || t === T.DEEP) {
          const x = (i % w.w) * TS + 2 + Math.random() * 4, y = Math.floor(i / w.w) * TS + 4;
          const dir = Math.random() < 0.5 ? -1 : 1;
          this.fish.push({ x, y, dir, t: 0, dur: 0.75 });
          this.splash(x, y);
          break;
        }
      }
    }
    for (const f of this.fish) {
      f.t += dt;
      if (f.t >= f.dur && !f.done) { f.done = true; this.splash(f.x + f.dir * 7, f.y); }
    }
    this.fish = this.fish.filter((f) => f.t < f.dur);

    // falling leaves
    if (tile >= 7 && this.leaves.length < 10 + this.quality * 12 && Math.random() < dt * (2 + this.quality * 2)) {
      for (let k = 0; k < 6; k++) {
        const i = this.randomVisibleTile();
        if (i < 0) continue;
        const d = w.deco[i];
        if (d && LEAF_COLORS[d]) {
          const cols = LEAF_COLORS[d];
          const x = (i % w.w) * TS + 1 + Math.random() * 6, y = Math.floor(i / w.w) * TS - 8 + Math.random() * 4;
          this.leaves.push({ x, y, gy: y + 9 + Math.random() * 4, vy: 4 + Math.random() * 3, ph: Math.random() * 6, col: cols[(Math.random() * cols.length) | 0], life: 6 });
          break;
        }
      }
    }
    for (const l of this.leaves) {
      if (l.y < l.gy) { l.y += l.vy * dt; l.x += (Math.sin(this.t * 3 + l.ph) * 6 + wind * 0.8) * dt; }
      else l.life -= dt * 2;
      l.life -= dt;
    }
    this.leaves = this.leaves.filter((l) => l.life > 0);

    // lava embers and smoke
    const P = this.host.particles;
    if (P && tile >= 4 && Math.random() < dt * (3 + this.quality * 3)) {
      for (let k = 0; k < 6; k++) {
        const i = this.randomVisibleTile();
        if (i < 0 || w.tiles[i] !== T.LAVA) continue;
        const x = (i % w.w) * TS + Math.random() * 8, y = Math.floor(i / w.w) * TS + Math.random() * 8;
        if (Math.random() < 0.6) P.emit({ x, y, vx: (Math.random() - 0.5) * 6 + wind, vy: -10 - Math.random() * 10, life: 1 + Math.random(), color: Math.random() < 0.5 ? '#ffb02e' : '#ff6a1a', w: 1, h: 1 });
        else P.emit({ x, y: y - 2, vx: wind * 1.5, vy: -6 - Math.random() * 4, life: 2.2, color: '#5a5450', w: 2, h: 2 });
        break;
      }
    }
  }

  spawnFlock() {
    const v = this.view;
    const cw = v.x1 - v.x0, chh = v.y1 - v.y0;
    const ang = Math.random() * Math.PI * 2;
    const sp = 16 + Math.random() * 8;
    const cx = v.x0 + cw / 2, cy = v.y0 + chh / 2;
    const r = Math.hypot(cw, chh) / 2 + 30;
    const x = cx - Math.cos(ang) * r, y = cy - Math.sin(ang) * r;
    const n = 3 + Math.floor(Math.random() * 5);
    const members = [];
    for (let k = 0; k < n; k++) {
      const side = k % 2 ? 1 : -1, row = Math.ceil(k / 2);
      members.push({ along: -row * 6 + (Math.random() - 0.5) * 2, across: side * row * 5 + (Math.random() - 0.5) * 2, ph: Math.random() * 6 });
    }
    const gull = Math.random() < 0.4;
    this.birds.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, ang, members, life: (2 * r) / sp + 2, gull });
  }

  splash(x, y) {
    const P = this.host.particles;
    if (!P) return;
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      P.emit({ x, y, vx: Math.cos(a) * 14, vy: Math.sin(a) * 18, gravity: 70, drag: 0, life: 0.5, color: '#e8f6ff', w: 1, h: 1, groundY: y + 1 });
    }
  }

  // ---------- drawing (world transform already set) ----------
  visible(x, y, w, h) {
    const v = this.view;
    return x + w > v.x0 && x < v.x1 && y + h > v.y0 && y < v.y1;
  }

  /** Things on or near the ground: shadows, fish, leaves, butterflies. */
  drawLow(ctx, weatherOn = true) {
    const t = this.t;
    // cloud shadows
    if (weatherOn) {
      ctx.globalAlpha = 0.13;
      for (const c of this.clouds) {
        const sx = c.x + 34, sy = c.y + 56;
        if (this.visible(sx, sy, c.c.w, c.c.h)) ctx.drawImage(c.c.shadow, Math.round(sx), Math.round(sy));
      }
    }
    // bird shadows
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#0a1420';
    for (const f of this.birds) for (const m of f.members) {
      const p = this.memberPos(f, m);
      ctx.fillRect(Math.round(p.x + 10), Math.round(p.y + 26), 3, 1);
    }
    ctx.globalAlpha = 1;
    // fish arcs
    for (const f of this.fish) {
      const k = f.t / f.dur;
      const x = f.x + f.dir * 7 * k, y = f.y - Math.sin(k * Math.PI) * 6;
      ctx.fillStyle = '#d7e9f4'; ctx.fillRect(Math.round(x), Math.round(y), 2, 1);
      ctx.fillStyle = '#7f9fb6'; ctx.fillRect(Math.round(x - f.dir), Math.round(y + (k < 0.5 ? 1 : 0)), 1, 1);
    }
    // leaves
    for (const l of this.leaves) {
      ctx.globalAlpha = Math.min(1, l.life);
      ctx.fillStyle = l.col;
      const flip = Math.sin(t * 6 + l.ph) > 0;
      ctx.fillRect(Math.round(l.x), Math.round(l.y), flip ? 2 : 1, 1);
    }
    ctx.globalAlpha = 1;
    // butterflies
    for (const b of this.flies) {
      ctx.globalAlpha = Math.min(1, b.life / 1.5);
      const open = Math.sin(t * 22 + b.ph) > 0;
      const x = Math.round(b.x), y = Math.round(b.y);
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x, y + 5, 1, 1);
      ctx.fillStyle = b.col;
      if (open) { ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x + 1, y, 1, 1); ctx.fillRect(x - 1, y + 1, 1, 1); ctx.fillRect(x + 1, y + 1, 1, 1); }
      else ctx.fillRect(x, y - 1, 1, 2);
      ctx.fillStyle = '#2a2020'; ctx.fillRect(x, y, 1, 2);
    }
    ctx.globalAlpha = 1;
  }

  memberPos(f, m) {
    const c = Math.cos(f.ang), s = Math.sin(f.ang);
    return { x: f.x + c * m.along - s * m.across, y: f.y + s * m.along + c * m.across };
  }

  /** Things in the sky: birds, then clouds. */
  drawHigh(ctx, weatherOn = true) {
    const t = this.t;
    for (const f of this.birds) {
      for (const m of f.members) {
        const p = this.memberPos(f, m);
        const x = Math.round(p.x), y = Math.round(p.y);
        const up = Math.sin(t * 9 + m.ph) > 0;
        ctx.fillStyle = f.gull ? '#f4f6fa' : '#26262e';
        if (up) { ctx.fillRect(x - 2, y - 1, 1, 1); ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x + 1, y, 1, 1); ctx.fillRect(x + 2, y - 1, 1, 1); }
        else { ctx.fillRect(x - 2, y + 1, 1, 1); ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x + 1, y, 1, 1); ctx.fillRect(x + 2, y + 1, 1, 1); }
        ctx.fillStyle = f.gull ? '#9aa3b4' : '#14141a';
        ctx.fillRect(x, y, 1, 1);
      }
    }
    if (!weatherOn) return;
    // clouds fade out as you zoom in so they never hide your work
    const tile = this.view.tile;
    const a = tile >= 11 ? 0 : tile <= 4 ? 0.88 : 0.88 * (11 - tile) / 7;
    if (a <= 0.01) return;
    ctx.globalAlpha = a;
    for (const c of this.clouds) {
      if (this.visible(c.x, c.y, c.c.w, c.c.h)) ctx.drawImage(c.c.img, Math.round(c.x), Math.round(c.y));
    }
    ctx.globalAlpha = 1;
  }
}



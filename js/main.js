// Boot, game loop and scene manager.
import { CONFIG } from './config.js';
import { settings, onSettingsChange } from './core/settings.js';
import { Input } from './core/input.js';
import { MenuScene } from './scenes/menu.js';
import { SettingsScene } from './scenes/settings.js';
import { LoadWorldScene } from './scenes/loadWorld.js';
import { NewWorldScene } from './scenes/newWorld.js';
import { GameScene } from './scenes/game.js';
import { PauseScene } from './scenes/pause.js';

const SCENES = {
  menu: MenuScene,
  settings: SettingsScene,
  load: LoadWorldScene,
  newWorld: NewWorldScene,
  game: GameScene,
  pause: PauseScene,
};

class App {
  constructor() {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.ui = document.getElementById('ui');
    this.fadeEl = document.getElementById('fade');
    this.fpsEl = document.getElementById('fps');
    this.stack = [];
    this.busy = false;
    this.time = 0;
    this.input = new Input(this.canvas, this);

    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 150));
    onSettingsChange((k) => {
      if (k === 'quality') this.resize();
      if (k === 'showFps') this.fpsEl.classList.toggle('hidden', !settings.showFps);
      for (const s of this.stack) s.onSettingsChanged && s.onSettingsChanged(k);
    });
    this.fpsEl.classList.toggle('hidden', !settings.showFps);

    this.frames = 0; this.fpsTime = 0;
    this.last = performance.now();
    requestAnimationFrame((ts) => this.loop(ts));
  }

  get top() { return this.stack[this.stack.length - 1]; }

  resize() {
    const cap = CONFIG.DPR_CAP[settings.quality] || 2;
    this.dpr = Math.min(window.devicePixelRatio || 1, cap);
    this.cssW = window.innerWidth;
    this.cssH = window.innerHeight;
    this.canvas.width = Math.max(1, Math.round(this.cssW * this.dpr));
    this.canvas.height = Math.max(1, Math.round(this.cssH * this.dpr));
    this.canvas.style.width = this.cssW + 'px';
    this.canvas.style.height = this.cssH + 'px';
    this.width = this.canvas.width;
    this.height = this.canvas.height;
    this.ctx.imageSmoothingEnabled = false;
    for (const s of this.stack) s.onResize && s.onResize();
  }

  fade(on) {
    return new Promise((res) => {
      this.fadeEl.classList.toggle('on', on);
      setTimeout(res, 230);
    });
  }

  /** Replace the whole stack with a new scene, with a fade. */
  async goto(name, params) {
    if (this.busy) return;
    this.busy = true;
    await this.fade(true);
    while (this.stack.length) this.stack.pop().exit();
    const scene = new SCENES[name](this, params);
    this.stack.push(scene);
    try { await scene.enter(); } catch (e) { console.error(e); }
    this.busy = false;
    await this.fade(false);
  }

  /** Push an overlay scene (pause menu, settings from pause). */
  push(name, params) {
    const under = this.top;
    if (under && under.onCovered) under.onCovered();
    const scene = new SCENES[name](this, params);
    scene.isOverlay = true;
    this.stack.push(scene);
    scene.enter();
  }

  pop() {
    const s = this.stack.pop();
    if (s) s.exit();
    const under = this.top;
    if (under && under.onUncovered) under.onUncovered();
  }

  loop(ts) {
    let dt = (ts - this.last) / 1000;
    this.last = ts;
    if (dt > 0.1) dt = 0.1; // tab was hidden or a long frame
    this.time += dt;

    // Update: top scene always; covered scenes only if they ask.
    for (let i = 0; i < this.stack.length; i++) {
      const s = this.stack[i];
      if (i === this.stack.length - 1 || s.updateWhenCovered) s.update(dt);
    }
    // Render bottom-up.
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    let rendered = false;
    for (const s of this.stack) {
      if (s.render) { s.render(ctx, dt); rendered = true; }
    }
    if (!rendered) { ctx.fillStyle = '#0d0e11'; ctx.fillRect(0, 0, this.width, this.height); }

    if (settings.showFps) {
      this.frames++; this.fpsTime += dt;
      if (this.fpsTime >= 0.5) {
        const extra = this.top && this.top.debugText ? ' ' + this.top.debugText() : '';
        this.fpsEl.textContent = Math.round(this.frames / this.fpsTime) + ' FPS' + extra;
        this.frames = 0; this.fpsTime = 0;
      }
    }
    requestAnimationFrame((t) => this.loop(t));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const app = new App();
  window.__app = app; // handy for debugging
  app.goto('menu');
});

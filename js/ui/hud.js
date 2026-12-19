// HUD: top bar (world name, calendar, population, speed), left buttons
// (menu, pause/play, speed) and the minimap.
import { CONFIG } from '../config.js';
import { t } from '../data/strings.js';
import { h, button } from './widgets.js';
import { artIcon } from '../render/icons.js';
import { attachTooltip } from './tooltips.js';
import { sfx } from '../audio/sfx.js';

const TS = CONFIG.TILE;

export class Hud {
  constructor(game) {
    this.game = game;
    const root = game.el;

    this.nameEl = h('div', { class: 'tb-name' });
    this.dateEl = h('div', { class: 'tb-item' });
    this.popEl = h('span');
    this.speedEl = h('div', { class: 'tb-item tb-speed' });
    this.top = h('div', { class: 'panel topbar pe' },
      this.nameEl, this.dateEl,
      h('div', { class: 'tb-item' }, h('span', { class: 'icon', style: { backgroundImage: `url(${artIcon('people')})` } }), this.popEl),
      this.speedEl);
    root.appendChild(this.top);

    this.menuBtn = button('', () => game.openPauseMenu(), { icon: artIcon('menu'), class: 'sqbtn' });
    this.pauseBtn = button('', () => { sfx.click(); game.togglePause(); }, { icon: artIcon('pause'), class: 'sqbtn', silent: true });
    this.speedBtn = button('', () => { sfx.click(); game.cycleSpeed(); }, { icon: artIcon('speed'), class: 'sqbtn', silent: true });
    this.speedBadge = h('span', { class: 'badge' });
    this.speedBtn.appendChild(this.speedBadge);
    attachTooltip(this.menuBtn, () => `<b>${t('game.menu')}</b>`);
    attachTooltip(this.pauseBtn, () => `<b>${game.sim.paused ? '▶' : t('game.paused')}</b>`);
    attachTooltip(this.speedBtn, () => `<b>${t('game.speed', { s: game.sim.speed })}</b>`);
    root.appendChild(h('div', { class: 'leftbtns' }, this.menuBtn, this.pauseBtn, this.speedBtn));

    this.buildMinimap();
    this.last = {};
    this.refresh(true);
  }

  buildMinimap() {
    const g = this.game;
    const cv = this.mmCanvas = h('canvas', { width: g.world.w, height: g.world.h });
    const wrap = h('div', { class: 'panel minimap-wrap pe' }, cv);
    const jump = (e) => {
      const r = cv.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width * g.world.w * TS;
      const y = (e.clientY - r.top) / r.height * g.world.h * TS;
      g.camera.follow = null;
      g.camera.centerOn(x, y);
    };
    let down = false;
    cv.addEventListener('pointerdown', (e) => { down = true; try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } jump(e); e.stopPropagation(); });
    cv.addEventListener('pointermove', (e) => { if (down) jump(e); });
    cv.addEventListener('pointerup', () => { down = false; });
    cv.addEventListener('pointercancel', () => { down = false; });
    g.el.appendChild(wrap);
  }

  refresh(force = false) {
    const g = this.game, s = g.sim;
    const set = (key, val, fn) => { if (force || this.last[key] !== val) { this.last[key] = val; fn(val); } };
    set('name', g.world.name, (v) => { this.nameEl.textContent = v; });
    set('date', s.year + ':' + s.month + ':' + g.langTick, () => {
      this.dateEl.textContent = t('game.year', { y: s.year }) + ' · ' + t('month.' + s.month);
    });
    set('pop', g.population, (v) => { this.popEl.textContent = String(v); });
    set('speed', s.paused + ':' + s.speed + ':' + g.langTick, () => {
      this.speedEl.textContent = s.paused ? t('game.paused') : t('game.speed', { s: s.speed });
      this.speedEl.classList.toggle('paused', s.paused);
      this.pauseBtn.querySelector('.icon').style.backgroundImage = `url(${artIcon(s.paused ? 'play' : 'pause')})`;
      this.pauseBtn.classList.toggle('sel', s.paused);
      this.speedBadge.textContent = 'x' + s.speed;
    });
  }

  drawMinimap() {
    const g = this.game;
    g.minimap.flush();
    const c = this.mmCanvas.getContext('2d');
    const W = g.world.w;
    c.imageSmoothingEnabled = false;
    c.drawImage(g.minimap.canvas, 0, 0);
    const cam = g.camera;
    const a = cam.screenToWorld(0, 0), b = cam.screenToWorld(cam.viewW, cam.viewH);
    const lw = Math.max(1, Math.round(W / 70));
    c.strokeStyle = '#ffffff';
    c.lineWidth = lw;
    c.strokeRect(a.x / TS + lw / 2, a.y / TS + lw / 2, (b.x - a.x) / TS - lw, (b.y - a.y) / TS - lw);
  }
}

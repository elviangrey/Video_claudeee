// Main menu.
import { Scene } from './scene.js';
import { CONFIG } from '../config.js';
import { t } from '../data/strings.js';
import { h, button, modal } from '../ui/widgets.js';
import { renderPixelText } from '../render/pixelFont.js';

export class MenuScene extends Scene {
  enter() {
    this.makeRoot('menu-screen');
    this.stars = Array.from({ length: 120 }, () => ({ x: Math.random(), y: Math.random(), s: Math.random() }));
    this.build();
  }

  build() {
    this.el.innerHTML = '';
    const title = renderPixelText('TINY REALMS', { px: 2 });
    const scale = Math.max(1, Math.floor(Math.min(window.innerWidth * 0.86, 560) / title.width));
    title.className = 'title-canvas';
    title.style.width = title.width * scale + 'px';
    title.style.height = title.height * scale + 'px';
    const wrap = h('div', { class: 'menu-wrap' },
      title,
      h('div', { class: 'subtitle' }, t('app.subtitle')),
      h('div', { class: 'menu-buttons' },
        button(t('menu.newWorld'), () => this.app.goto('newWorld'), { class: 'primary' }),
        button(t('menu.loadWorld'), () => this.app.goto('load')),
        button(t('menu.settings'), () => this.app.goto('settings')),
        button(t('menu.credits'), () => modal(t('credits.title'), t('credits.body'), [{ label: t('common.close') }])),
      ),
    );
    this.el.appendChild(wrap);
    this.el.appendChild(h('div', { class: 'menu-version' }, 'v' + CONFIG.VERSION));
  }

  onResize() { this.build(); }

  render(ctx) {
    const { width: w, height: hgt } = this.app;
    const g = ctx.createLinearGradient(0, 0, 0, hgt);
    g.addColorStop(0, '#0e1733'); g.addColorStop(1, '#2b3f6b');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, hgt);
    const time = this.app.time;
    const s = Math.max(1, Math.round(this.app.dpr));
    for (const st of this.stars) {
      const a = 0.4 + 0.6 * Math.abs(Math.sin(time * (0.5 + st.s) + st.x * 30));
      ctx.fillStyle = `rgba(255,255,230,${a})`;
      ctx.fillRect(Math.floor(st.x * w), Math.floor(st.y * hgt * 0.7), s, s);
    }
  }
}

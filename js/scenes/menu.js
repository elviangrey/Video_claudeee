// Main menu.
import { Scene } from './scene.js';
import { CONFIG } from '../config.js';
import { t } from '../data/strings.js';
import { h, button, modal } from '../ui/widgets.js';
import { renderPixelText } from '../render/pixelFont.js';
import { getBackdrop } from './backdrop.js';

export class MenuScene extends Scene {
  enter() {
    this.makeRoot('menu-screen');
    this.backdrop = getBackdrop(this.app);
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

  update(dt) { this.backdrop.update(dt); }
  render(ctx) { this.backdrop.render(ctx); }
}

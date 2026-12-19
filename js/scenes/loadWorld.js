// Load World screen. Slot storage arrives with the save system (Phase 8);
// until then the slots are shown empty.
import { Scene } from './scene.js';
import { CONFIG } from '../config.js';
import { t } from '../data/strings.js';
import { getBackdrop } from './backdrop.js';
import { h, button } from '../ui/widgets.js';

export class LoadWorldScene extends Scene {
  enter() {
    this.makeRoot('load-screen');
    if (this.isOverlay) this.el.appendChild(h('div', { class: 'modal-back', style: { zIndex: 0 } }));
    const body = h('div', { class: 'page-body scroll' }, h('div', { class: 'note' }, t('load.notReady')));
    for (let i = 0; i < CONFIG.SAVE_SLOTS; i++) {
      body.appendChild(h('div', { class: 'slot' },
        h('div', { class: 'slot-thumb' }),
        h('div', { class: 'slot-info' },
          h('div', { class: 'slot-name' }, t('load.slot', { n: i + 1 })),
          h('div', { class: 'slot-meta' }, t('load.empty')),
        ),
      ));
    }
    this.el.appendChild(h('div', { class: 'panel page pe' },
      h('div', { class: 'panel-title' }, t('load.title')),
      body,
      h('div', { class: 'page-foot' },
        button(t('load.import'), null, { disabled: true }),
        button(t('common.back'), () => this.back()),
      ),
    ));
  }
  update(dt) { if (!this.isOverlay) getBackdrop(this.app).update(dt); }
  get render() { return this.isOverlay ? undefined : (ctx) => getBackdrop(this.app).render(ctx); }

  back() { if (this.isOverlay) this.app.pop(); else this.app.goto('menu'); }
  onKeyDown(e) { if (e.code === 'Escape') this.back(); }
}

// New World setup (Phase 2).
import { Scene } from './scene.js';
import { t } from '../data/strings.js';
import { h, button } from '../ui/widgets.js';

export class NewWorldScene extends Scene {
  enter() {
    this.makeRoot();
    this.el.appendChild(h('div', { class: 'panel page pe' },
      h('div', { class: 'panel-title' }, t('new.title')),
      h('div', { class: 'page-body' }, t('common.comingSoon')),
      h('div', { class: 'page-foot' }, button(t('common.back'), () => this.app.goto('menu'))),
    ));
  }
}

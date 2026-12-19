// Pause menu overlay: Resume, Save, Load, Settings, Quit to Menu.
import { Scene } from './scene.js';
import { t } from '../data/strings.js';
import { h, button, confirmDialog, modal } from '../ui/widgets.js';

export class PauseScene extends Scene {
  enter() {
    this.makeRoot('pause-screen');
    this.build();
  }
  build() {
    this.el.innerHTML = '';
    const soon = () => modal(null, t('common.comingSoonLong'), [{ label: t('common.ok') }]);
    this.el.appendChild(h('div', { class: 'modal-back' },
      h('div', { class: 'panel pause-menu pe' },
        h('div', { class: 'panel-title' }, t('pause.title')),
        h('div', { class: 'menu-buttons' },
          button(t('pause.resume'), () => this.app.pop(), { class: 'primary' }),
          button(t('pause.save'), soon),
          button(t('pause.load'), soon),
          button(t('pause.settings'), () => this.app.push('settings')),
          button(t('pause.quit'), () => confirmDialog(t('pause.quitConfirm'), () => this.app.goto('menu')), { class: 'danger' }),
        ),
      ),
    ));
  }
  onUncovered() { this.build(); } // language may have changed in settings
  onKeyDown(e) { if (e.code === 'Escape') this.app.pop(); }
}

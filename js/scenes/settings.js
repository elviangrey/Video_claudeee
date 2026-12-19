// Settings screen. Works from the main menu (goto) or the pause menu (push).
import { Scene } from './scene.js';
import { settings, setSetting } from '../core/settings.js';
import { t } from '../data/strings.js';
import { getBackdrop } from './backdrop.js';
import { h, button, segmented, slider, toggle, row } from '../ui/widgets.js';
import { sfx } from '../audio/sfx.js';

export class SettingsScene extends Scene {
  enter() {
    this.makeRoot('settings-screen');
    if (this.isOverlay) this.el.appendChild(h('div', { class: 'modal-back', style: { zIndex: 0 } }));
    this.build();
  }

  build() {
    if (this.page) this.page.remove();
    const pct = (v) => Math.round(v * 100) + '%';
    const body = h('div', { class: 'page-body scroll' },
      row(t('settings.masterVolume'), slider(settings.masterVolume, 0, 1, 0.05, (v, done) => { setSetting('masterVolume', v); if (done) sfx.click(); }, { format: pct })),
      row(t('settings.sfxVolume'), slider(settings.sfxVolume, 0, 1, 0.05, (v, done) => { setSetting('sfxVolume', v); if (done) sfx.click(); }, { format: pct })),
      row(t('settings.music'), toggle(settings.music, (v) => setSetting('music', v))),
      row(t('settings.quality'), segmented(['low', 'medium', 'high'].map((q) => ({ value: q, label: t('settings.quality.' + q) })), settings.quality, (v) => setSetting('quality', v))),
      row(t('settings.showNames'), segmented(['always', 'tap', 'never'].map((q) => ({ value: q, label: t('settings.showNames.' + q) })), settings.showNames, (v) => setSetting('showNames', v))),
      row(t('settings.autosave'), segmented(['off', '2', '5'].map((q) => ({ value: q, label: t('settings.autosave.' + q) })), settings.autosave, (v) => setSetting('autosave', v))),
      row(t('settings.language'), segmented([{ value: 'en', label: t('settings.language.en') }, { value: 'ms', label: t('settings.language.ms') }], settings.language, (v) => { setSetting('language', v); this.build(); })),
      row(t('settings.showFps'), toggle(settings.showFps, (v) => setSetting('showFps', v))),
    );
    this.page = h('div', { class: 'panel page pe' },
      h('div', { class: 'panel-title' }, t('settings.title')),
      body,
      h('div', { class: 'page-foot' }, button(t('common.back'), () => this.back())),
    );
    this.el.appendChild(this.page);
  }

  update(dt) { if (!this.isOverlay) getBackdrop(this.app).update(dt); }
  get render() { return this.isOverlay ? undefined : (ctx) => getBackdrop(this.app).render(ctx); }

  back() {
    if (this.isOverlay) this.app.pop();
    else this.app.goto('menu');
  }

  onKeyDown(e) { if (e.code === 'Escape') this.back(); }
}

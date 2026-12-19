// New World setup: name, seed, size, type, sliders, starting life, live preview.
import { Scene } from './scene.js';
import { t } from '../data/strings.js';
import { h, button, segmented, slider, row } from '../ui/widgets.js';
import { getBackdrop } from './backdrop.js';
import { DEFAULT_OPTIONS, generateWorldSync, generateWorldAsync } from '../world/worldGen.js';
import { PRESET_ORDER } from '../data/biomeDefs.js';
import { Minimap } from '../render/minimap.js';
import { worldName, randomSeed } from '../civ/names.js';
import { artIcon, presetIcon } from '../render/icons.js';
import { sfx } from '../audio/sfx.js';

const GEN_KEYS = ['seed', 'size', 'preset', 'water', 'mountains', 'forest', 'temperature', 'moisture', 'rivers'];
let lastOptions = null; // remember choices within a session

export class NewWorldScene extends Scene {
  enter() {
    this.opts = Object.assign({}, DEFAULT_OPTIONS, lastOptions || {}, { name: worldName(), seed: randomSeed() });
    this.cache = null;
    this.showAdvanced = false;
    this.creating = false;
    this.makeRoot('newworld-screen');
    this.build();
    this.schedulePreview(30);
  }

  genKey() { return JSON.stringify(GEN_KEYS.map((k) => this.opts[k])); }

  build() {
    this.el.innerHTML = '';
    const o = this.opts;
    this.preview = h('canvas', { class: 'nw-preview' });

    const nameInput = h('input', { type: 'text', maxlength: 32, value: o.name });
    nameInput.addEventListener('input', () => { o.name = nameInput.value; });
    const seedInput = h('input', { type: 'text', maxlength: 24, value: o.seed });
    seedInput.addEventListener('input', () => { o.seed = seedInput.value || '0'; this.schedulePreview(400); });

    const presetDesc = h('div', { class: 'preset-desc' }, t('preset.' + o.preset + '.d'));
    const presetBtns = PRESET_ORDER.map((p) => {
      const b = button(t('preset.' + p), () => {
        o.preset = p;
        presetBtns.forEach((x) => x.classList.remove('sel'));
        b.classList.add('sel');
        presetDesc.textContent = t('preset.' + p + '.d');
        this.schedulePreview(60);
      }, { icon: presetIcon(p), class: o.preset === p ? 'sel' : '' });
      return b;
    });

    const sliders = h('div', { class: this.showAdvanced ? '' : 'hidden' },
      ...['water', 'mountains', 'forest', 'temperature', 'moisture', 'rivers'].map((k) =>
        row(t('new.' + k), slider(o[k], 0, 100, 1, (v, done) => { o[k] = v; this.schedulePreview(done ? 30 : 250); }))));
    const advBtn = button((this.showAdvanced ? '▾ ' : '▸ ') + t('new.advanced'), () => {
      this.showAdvanced = !this.showAdvanced;
      sliders.classList.toggle('hidden', !this.showAdvanced);
      advBtn.querySelector('.label').textContent = (this.showAdvanced ? '▾ ' : '▸ ') + t('new.advanced');
    }, { class: 'adv-toggle' });

    this.loadingBar = h('div', { class: 'loading-bar' }, h('div'));
    this.loadingLabel = h('div', { class: 'loading-label' }, t('new.generating'));
    this.loading = h('div', { class: 'hidden' }, this.loadingBar, this.loadingLabel);

    const body = h('div', { class: 'page-body scroll' },
      h('div', { class: 'nw-preview-wrap' }, this.preview),
      h('div', { class: 'section-title' }, t('new.name')),
      h('div', { class: 'nw-line' }, nameInput, button('', () => { o.name = worldName(); nameInput.value = o.name; }, { icon: artIcon('dice'), class: 'dice' })),
      h('div', { class: 'section-title' }, t('new.seed')),
      h('div', { class: 'nw-line' }, seedInput, button('', () => { o.seed = randomSeed(); seedInput.value = o.seed; this.schedulePreview(30); }, { icon: artIcon('dice'), class: 'dice' })),
      row(t('new.size'), segmented(['small', 'medium', 'large'].map((s) => ({ value: s, label: t('new.size.' + s) })), o.size, (v) => { o.size = v; this.schedulePreview(30); })),
      h('div', { class: 'section-title' }, t('new.type')),
      h('div', { class: 'preset-grid' }, presetBtns),
      presetDesc,
      row(t('new.life'), segmented(['empty', 'animals', 'tribes'].map((s) => ({ value: s, label: t('new.life.' + s) })), o.life, (v) => { o.life = v; })),
      h('div', { class: 'note' }, t('new.lifeNote')),
      advBtn,
      sliders,
    );
    this.createBtn = button(t('new.create'), () => this.create(), { class: 'primary' });
    this.backBtn = button(t('common.back'), () => this.app.goto('menu'));
    this.el.appendChild(h('div', { class: 'panel page pe' },
      h('div', { class: 'panel-title' }, t('new.title')),
      body,
      h('div', { style: { padding: '0 12px' } }, this.loading),
      h('div', { class: 'page-foot' }, this.backBtn, this.createBtn),
    ));
    if (this.cache) this.drawPreview(this.cache.world);
  }

  schedulePreview(delay = 180) {
    clearTimeout(this.previewTimer);
    this.previewTimer = setTimeout(() => this.updatePreview(), delay);
  }

  updatePreview() {
    if (this.creating || !this.el) return;
    const key = this.genKey();
    if (this.cache && this.cache.key === key) return;
    this.preview.classList.add('busy');
    // Let the "busy" style paint before the synchronous generation.
    requestAnimationFrame(() => setTimeout(() => {
      if (!this.el) return;
      const world = generateWorldSync(this.opts);
      this.cache = { key, world };
      this.drawPreview(world);
      this.preview.classList.remove('busy');
    }, 0));
  }

  drawPreview(world) {
    const mm = new Minimap(world);
    this.preview.width = world.w; this.preview.height = world.h;
    this.preview.getContext('2d').drawImage(mm.canvas, 0, 0);
  }

  async create() {
    if (this.creating) return;
    this.creating = true;
    clearTimeout(this.previewTimer);
    lastOptions = { ...this.opts };
    this.createBtn.disabled = true; this.backBtn.disabled = true;
    this.loading.classList.remove('hidden');
    const bar = this.loadingBar.firstChild;
    const setP = (p, step) => {
      bar.style.width = Math.round(p * 100) + '%';
      this.loadingLabel.textContent = t('new.step.' + step) + '…';
    };
    const t0 = performance.now();
    let world;
    const key = this.genKey();
    if (this.cache && this.cache.key === key) {
      world = this.cache.world;
      for (const [p, s] of [[0.2, 'shape'], [0.45, 'climate'], [0.65, 'rivers'], [0.85, 'life'], [1, 'paint']]) {
        setP(p, s);
        await new Promise((r) => setTimeout(r, 110));
      }
    } else {
      world = await generateWorldAsync(this.opts, setP);
    }
    const elapsed = performance.now() - t0;
    if (elapsed < 500) await new Promise((r) => setTimeout(r, 500 - elapsed));
    world.name = (this.opts.name || '').trim() || worldName();
    sfx.build();
    this.app.goto('game', { world });
  }

  update(dt) { getBackdrop(this.app).update(dt); }
  render(ctx) { getBackdrop(this.app).render(ctx); }
  exit() { clearTimeout(this.previewTimer); super.exit(); }
  onKeyDown(e) { if (e.code === 'Escape' && !this.creating) this.app.goto('menu'); }
}

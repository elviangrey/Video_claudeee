// Bottom toolbar: tab row, scrollable tool row, brush row, selected-tool chip.
import { CONFIG } from '../config.js';
import { t } from '../data/strings.js';
import { TABS, toolsForTab } from '../data/powerDefs.js';
import { isReady } from '../powers/powers.js';
import { h, button, toast } from './widgets.js';
import { toolIcon, tabIcon, artIcon } from '../render/icons.js';
import { attachTooltip, showTooltip, hideTooltip } from './tooltips.js';
import { sfx } from '../audio/sfx.js';

export function toolTip(tool) {
  const soon = isReady(tool) ? '' : `<div class="tip-soon">${t('common.comingSoon')}</div>`;
  return `<b>${t('tool.' + tool.id)}</b>${t('tool.' + tool.id + '.d')}${soon}`;
}

export class Toolbar {
  constructor(game) {
    this.game = game;
    this.tab = 'terrain';
    this.toolBtns = new Map();

    this.chipIcon = h('span', { class: 'icon' });
    this.chipName = h('span');
    const chipClose = button('✕', () => game.setTool(null), { class: 'chip-x', silent: true });
    attachTooltip(chipClose, () => `<b>${t('game.deselect')}</b>`);
    this.chip = h('div', { class: 'panel toolchip pe hidden' }, this.chipIcon, this.chipName, chipClose);

    this.toolsRow = h('div', { class: 'tools-row scroll' });
    this.brushRow = this.buildBrushRow();
    this.tabBtns = TABS.map((tab) => {
      const b = button(t('tab.' + tab), () => this.selectTab(tab), { icon: tabIcon(tab), class: 'tabbtn', silent: true });
      attachTooltip(b, () => `<b>${t('tab.' + tab)}</b>`);
      return b;
    });
    this.el = h('div', { class: 'panel toolbar pe' }, this.chip, this.toolsRow, this.brushRow, h('div', { class: 'tabs-row' }, this.tabBtns));
    game.el.appendChild(this.el);
    this.selectTab('terrain', true);
  }

  buildBrushRow() {
    const g = this.game;
    this.sizeBtns = CONFIG.BRUSH_SIZES.map((s) => button(String(s), () => { g.brush.size = s; this.refreshBrush(); }, { class: 'brush-size' }));
    this.shapeBtns = ['round', 'square'].map((sh) => {
      const b = button(sh === 'round' ? '●' : '■', () => { g.brush.shape = sh; this.refreshBrush(); }, { class: 'brush-shape' });
      attachTooltip(b, () => `<b>${t('game.' + sh)}</b>`);
      return b;
    });
    this.brushLabel = h('span', null, t('game.brush'));
    return h('div', { class: 'brush-row' }, this.brushLabel, ...this.sizeBtns, h('span', { class: 'spacer' }), ...this.shapeBtns);
  }

  refreshBrush() {
    const g = this.game;
    this.sizeBtns.forEach((b, i) => b.classList.toggle('sel', CONFIG.BRUSH_SIZES[i] === g.brush.size));
    this.shapeBtns.forEach((b, i) => b.classList.toggle('sel', ['round', 'square'][i] === g.brush.shape));
  }

  selectTab(tab, quiet = false) {
    if (!quiet) sfx.tab();
    this.tab = tab;
    this.tabBtns.forEach((b, i) => b.classList.toggle('sel', TABS[i] === tab));
    this.toolsRow.innerHTML = '';
    this.toolBtns.clear();
    const tools = toolsForTab(tab);
    for (const tool of tools) {
      const b = button('', () => this.onTool(tool), { icon: toolIcon(tool), class: 'toolbtn', silent: true });
      if (!isReady(tool)) b.classList.add('locked');
      attachTooltip(b, () => toolTip(tool));
      this.toolsRow.appendChild(b);
      this.toolBtns.set(tool.id, b);
    }
    this.toolsRow.scrollLeft = 0;
    this.brushRow.classList.toggle('hidden', !tools.some((x) => x.brush));
    this.refreshBrush();
    this.refresh();
  }

  onTool(tool) {
    const g = this.game;
    if (!isReady(tool)) {
      sfx.error();
      const b = this.toolBtns.get(tool.id);
      showTooltip(b, toolTip(tool));
      hideTooltip(1800);
      return;
    }
    if (tool.kind === 'toggle') { sfx.click(); g.toggleView(tool); this.refresh(); return; }
    if (tool.kind === 'panel') { sfx.click(); g.openPanel(tool.panel); return; }
    if (g.tool === tool) { g.setTool(null); return; }
    g.setTool(tool);
  }

  refresh() {
    const g = this.game;
    for (const [id, b] of this.toolBtns) {
      const tool = toolsForTab(this.tab).find((x) => x.id === id);
      b.classList.toggle('sel', g.tool && g.tool.id === id);
      if (tool && tool.kind === 'toggle') b.classList.toggle('on-state', !!g.view[tool.key]);
    }
    if (g.tool) {
      this.chip.classList.remove('hidden');
      this.chipIcon.style.backgroundImage = `url(${toolIcon(g.tool)})`;
      this.chipName.textContent = t('tool.' + g.tool.id);
    } else this.chip.classList.add('hidden');
  }

  relabel() {
    this.tabBtns.forEach((b, i) => { b.querySelector('.label').textContent = t('tab.' + TABS[i]); });
    this.brushLabel.textContent = t('game.brush');
    this.refresh();
  }
}

export { toast, artIcon };

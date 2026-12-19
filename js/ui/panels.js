// Info panels: kingdoms list, history log, population graph.
// They fill up once life and civilizations arrive (Phases 4-6).
import { t } from '../data/strings.js';
import { h, modal } from './widgets.js';

export function openPanel(game, kind) {
  const titles = { kingdoms: 'panel.kingdoms', history: 'panel.history', graph: 'panel.graph' };
  let body;
  if (kind === 'graph') body = graphBody(game);
  else {
    const items = kind === 'history' ? (game.world.history || []) : (game.world.kingdoms || []);
    body = items.length
      ? h('div', { class: 'info-list' }, items.map((it) => h('div', { class: 'info-item' }, it.text || it.name)))
      : h('p', { class: 'note' }, t('panel.empty'));
  }
  return modal(t(titles[kind]), body, [{ label: t('common.close') }]);
}

function graphBody(game) {
  const samples = game.world.popHistory || [];
  if (!samples.length) return h('p', { class: 'note' }, t('panel.empty'));
  const c = h('canvas', { width: 300, height: 140, style: { width: '100%', imageRendering: 'pixelated', background: '#14161a' } });
  const ctx = c.getContext('2d');
  const max = Math.max(1, ...samples);
  ctx.strokeStyle = '#7fd85f'; ctx.lineWidth = 2;
  ctx.beginPath();
  samples.forEach((v, i) => {
    const x = (i / Math.max(1, samples.length - 1)) * 296 + 2;
    const y = 136 - (v / max) * 130;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  });
  ctx.stroke();
  return c;
}

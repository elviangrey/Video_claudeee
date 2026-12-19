// Small DOM helpers for the stone-panel UI.
import { sfx } from '../audio/sfx.js';
import { t } from '../data/strings.js';

/** Create an element: h('div', {class:'x', onclick:fn}, child, 'text', ...) */
export function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  if (attrs) {
    for (const k in attrs) {
      const v = attrs[k];
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'text') el.textContent = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  }
  return el;
}

export function button(label, onClick, opts = {}) {
  const b = h('button', { class: 'btn ' + (opts.class || ''), type: 'button', title: opts.title });
  if (opts.icon) b.appendChild(h('span', { class: 'icon', style: { backgroundImage: `url(${opts.icon})` } }));
  if (label) b.appendChild(h('span', { class: 'label' }, label));
  if (opts.disabled) b.disabled = true;
  b.addEventListener('click', (e) => {
    if (b.disabled) return;
    if (!opts.silent) sfx.click();
    onClick && onClick(e);
  });
  return b;
}

/** Segmented choice control. options: [{value, label}] */
export function segmented(options, value, onChange, opts = {}) {
  const wrap = h('div', { class: 'seg ' + (opts.class || '') });
  const btns = options.map((o) => {
    const b = h('button', { class: 'btn seg-btn' + (o.value === value ? ' sel' : ''), type: 'button' }, o.label);
    b.addEventListener('click', () => {
      sfx.click();
      btns.forEach((x) => x.classList.remove('sel'));
      b.classList.add('sel');
      onChange(o.value);
    });
    wrap.appendChild(b);
    return b;
  });
  wrap.setValue = (v) => btns.forEach((b, i) => b.classList.toggle('sel', options[i].value === v));
  return wrap;
}

export function slider(value, min, max, step, onInput, opts = {}) {
  const wrap = h('div', { class: 'slider-wrap' });
  const input = h('input', { type: 'range', min, max, step, class: 'slider' });
  input.value = value;
  const out = h('span', { class: 'slider-val' }, fmt(value, opts));
  input.addEventListener('input', () => {
    const v = parseFloat(input.value);
    out.textContent = fmt(v, opts);
    onInput(v, false);
  });
  input.addEventListener('change', () => onInput(parseFloat(input.value), true));
  wrap.append(input, out);
  wrap.input = input;
  return wrap;
}
function fmt(v, opts) { return opts.format ? opts.format(v) : String(Math.round(v)); }

export function toggle(value, onChange) {
  const b = h('button', { class: 'btn toggle' + (value ? ' sel' : ''), type: 'button' }, value ? t('common.on') : t('common.off'));
  let v = value;
  b.addEventListener('click', () => {
    sfx.click();
    v = !v;
    b.classList.toggle('sel', v);
    b.textContent = v ? t('common.on') : t('common.off');
    onChange(v);
  });
  return b;
}

export function row(label, control) {
  const isSeg = control && control.classList && control.classList.contains('seg');
  return h('div', { class: 'row' + (isSeg ? ' row-seg' : '') }, h('label', { class: 'row-label' }, label), h('div', { class: 'row-ctrl' }, control));
}

/** Modal dialog over everything. buttons: [{label, cls, onClick}] */
export function modal(title, body, buttons = [], opts = {}) {
  const back = h('div', { class: 'modal-back' });
  const panel = h('div', { class: 'panel modal ' + (opts.class || '') });
  const close = () => { back.remove(); opts.onClose && opts.onClose(); };
  if (title) panel.appendChild(h('div', { class: 'panel-title' }, title));
  const content = h('div', { class: 'modal-body' });
  if (typeof body === 'string') body.split('\n').forEach((line) => content.appendChild(line ? h('p', null, line) : h('br')));
  else if (body) content.appendChild(body);
  panel.appendChild(content);
  if (buttons.length) {
    const bar = h('div', { class: 'modal-buttons' });
    for (const bd of buttons) {
      bar.appendChild(button(bd.label, () => { if (bd.onClick && bd.onClick() === false) return; close(); }, { class: bd.cls || '' }));
    }
    panel.appendChild(bar);
  }
  back.appendChild(panel);
  back.addEventListener('pointerdown', (e) => { if (e.target === back && opts.dismissable !== false) close(); });
  document.getElementById('ui').appendChild(back);
  return { close, panel, content };
}

export function confirmDialog(message, onYes) {
  return modal(null, message, [
    { label: t('common.cancel') },
    { label: t('common.ok'), cls: 'danger', onClick: onYes },
  ]);
}

let toastTimer = 0;
export function toast(msg, ms = 1600) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.classList.remove('show'); el.classList.add('hidden'); }, ms);
}

// Tooltips: hover on desktop, long-press on touch screens.
import { CONFIG } from '../config.js';

const tip = () => document.getElementById('tooltip');
let hideTimer = 0;

export function showTooltip(target, html) {
  const el = tip();
  clearTimeout(hideTimer);
  el.innerHTML = html;
  el.classList.remove('hidden');
  const r = target.getBoundingClientRect();
  const tw = el.offsetWidth, th = el.offsetHeight;
  let left = r.left + r.width / 2 - tw / 2;
  left = Math.max(6, Math.min(window.innerWidth - tw - 6, left));
  let top = r.top - th - 10;
  if (top < 6) top = r.bottom + 10;
  el.style.left = left + 'px';
  el.style.top = top + 'px';
}

export function hideTooltip(delay = 0) {
  clearTimeout(hideTimer);
  if (delay) hideTimer = setTimeout(() => tip().classList.add('hidden'), delay);
  else tip().classList.add('hidden');
}

/** Attach to a button. getHtml() is called each time so text stays current. */
export function attachTooltip(btn, getHtml) {
  let hoverTimer = 0, lpTimer = 0;
  btn.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return;
    hoverTimer = setTimeout(() => showTooltip(btn, getHtml()), 350);
  });
  btn.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'mouse') return;
    clearTimeout(hoverTimer);
    hideTooltip();
  });
  btn.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') { clearTimeout(hoverTimer); hideTooltip(); return; }
    btn._lp = false;
    clearTimeout(lpTimer);
    lpTimer = setTimeout(() => {
      btn._lp = true;
      showTooltip(btn, getHtml());
      if (navigator.vibrate) try { navigator.vibrate(8); } catch (err) { /* ignore */ }
    }, CONFIG.LONG_PRESS_MS);
  });
  const end = () => { clearTimeout(lpTimer); if (btn._lp) hideTooltip(1600); };
  btn.addEventListener('pointerup', end);
  btn.addEventListener('pointercancel', () => { clearTimeout(lpTimer); btn._lp = false; });
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
  // A long press shows the tooltip instead of activating the button.
  btn.addEventListener('click', (e) => {
    if (btn._lp) { btn._lp = false; e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
}

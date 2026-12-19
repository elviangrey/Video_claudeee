// Unified pointer / touch / mouse / keyboard input with gesture detection.
// Emits events to the top scene: onTap, onDragStart, onDragMove, onDragEnd,
// onPinch, onPinchEnd, onWheel, onHover, onKeyDown.
import { CONFIG } from '../config.js';
import { unlockAudio } from '../audio/sfx.js';

export class Input {
  constructor(el, app) {
    this.el = el;
    this.app = app;
    this.pointers = new Map();
    this.state = 'idle'; // idle | pending | drag | multi | multi-tail
    this.keys = new Set();
    this.pendingTimer = 0;
    this.dragInfo = null;
    this.lastMid = null;
    this.lastDist = 0;

    el.addEventListener('pointerdown', (e) => this.down(e));
    window.addEventListener('pointermove', (e) => this.move(e));
    window.addEventListener('pointerup', (e) => this.up(e));
    window.addEventListener('pointercancel', (e) => this.up(e, true));
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      const p = this.pos(e);
      this.emit('onWheel', p.x, p.y, e.deltaY);
    }, { passive: false });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('gesturestart', (e) => e.preventDefault());

    window.addEventListener('keydown', (e) => {
      if (isTyping(e)) return;
      this.keys.add(e.code);
      unlockAudio();
      this.emit('onKeyDown', e);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
    // Any UI touch should unlock audio too.
    document.addEventListener('pointerdown', unlockAudio, { capture: true });
  }

  pos(e) {
    const r = this.el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  emit(name, ...args) {
    const s = this.app.top;
    if (s && typeof s[name] === 'function') return s[name](...args);
    return undefined;
  }

  down(e) {
    e.preventDefault();
    try { this.el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    const p = this.pos(e);
    this.pointers.set(e.pointerId, { x: p.x, y: p.y, sx: p.x, sy: p.y });
    const n = this.pointers.size;
    if (n === 1) {
      if (this.state === 'multi-tail') return;
      this.dragInfo = { pointerType: e.pointerType, button: e.button, id: e.pointerId };
      this.state = 'pending';
      clearTimeout(this.pendingTimer);
      // Mouse right/middle drags start instantly (pan).
      if (e.pointerType === 'mouse' && e.button !== 0) {
        this.startDrag(p.x, p.y);
      } else {
        this.pendingTimer = setTimeout(() => {
          if (this.state === 'pending') {
            const pp = this.pointers.get(this.dragInfo.id);
            if (pp) this.startDrag(pp.sx, pp.sy);
          }
        }, CONFIG.HOLD_TO_DRAG_MS);
      }
    } else if (n === 2) {
      clearTimeout(this.pendingTimer);
      if (this.state === 'drag') this.emit('onDragEnd', { cancelled: true, ...this.dragInfo });
      this.state = 'multi';
      const [a, b] = [...this.pointers.values()];
      this.lastMid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      this.lastDist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
    }
  }

  startDrag(x, y) {
    this.state = 'drag';
    this.emit('onDragStart', x, y, this.dragInfo);
  }

  move(e) {
    const ptr = this.pointers.get(e.pointerId);
    if (!ptr) {
      if (e.pointerType === 'mouse' && this.pointers.size === 0 && e.target === this.el) {
        const p = this.pos(e);
        this.emit('onHover', p.x, p.y);
      }
      return;
    }
    const p = this.pos(e);
    const dx = p.x - ptr.x, dy = p.y - ptr.y;
    ptr.x = p.x; ptr.y = p.y;

    if (this.state === 'pending') {
      if (Math.hypot(p.x - ptr.sx, p.y - ptr.sy) > CONFIG.DRAG_THRESHOLD) {
        clearTimeout(this.pendingTimer);
        this.startDrag(ptr.sx, ptr.sy);
        this.emit('onDragMove', p.x, p.y, p.x - ptr.sx, p.y - ptr.sy, this.dragInfo);
      }
    } else if (this.state === 'drag') {
      this.emit('onDragMove', p.x, p.y, dx, dy, this.dragInfo);
    } else if (this.state === 'multi' && this.pointers.size >= 2) {
      const [a, b] = [...this.pointers.values()];
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      this.emit('onPinch', mid.x, mid.y, dist / this.lastDist, mid.x - this.lastMid.x, mid.y - this.lastMid.y);
      this.lastMid = mid; this.lastDist = dist;
    }
    if (e.pointerType === 'mouse') this.emit('onHover', p.x, p.y);
  }

  up(e, cancelled = false) {
    const ptr = this.pointers.get(e.pointerId);
    if (!ptr) return;
    this.pointers.delete(e.pointerId);
    const n = this.pointers.size;
    if (this.state === 'pending' && n === 0) {
      clearTimeout(this.pendingTimer);
      this.state = 'idle';
      if (!cancelled) this.emit('onTap', ptr.x, ptr.y, this.dragInfo);
    } else if (this.state === 'drag' && n === 0) {
      this.state = 'idle';
      this.emit('onDragEnd', { cancelled, ...this.dragInfo });
    } else if (this.state === 'multi') {
      this.emit('onPinchEnd', this.lastMid.x, this.lastMid.y);
      this.state = n === 0 ? 'idle' : 'multi-tail';
    } else if (this.state === 'multi-tail' && n === 0) {
      this.state = 'idle';
    }
    if (n === 0 && this.state !== 'idle') this.state = 'idle';
  }

  isDown(code) { return this.keys.has(code); }
}

function isTyping(e) {
  const t = e.target;
  return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
}

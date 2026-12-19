// Base class for scenes. Each scene owns one DOM root inside #ui.
export class Scene {
  constructor(app, params) {
    this.app = app;
    this.params = params || {};
    this.el = null;
  }
  makeRoot(cls = '') {
    const el = document.createElement('div');
    el.className = 'screen ' + cls;
    el.style.zIndex = String(this.app.stack.length); // overlays stack above what is under them
    this.app.ui.appendChild(el);
    this.el = el;
    return el;
  }
  enter() {}
  exit() { if (this.el) this.el.remove(); this.el = null; }
  update() {}
  // render(ctx) is optional: only scenes that draw on the canvas define it.
}

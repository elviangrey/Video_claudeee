// Soft screen-edge darkening that frames the world like a diorama.
let cache = null;

export function drawVignette(ctx, w, h) {
  if (!cache || cache.width !== w || cache.height !== h) {
    cache = document.createElement('canvas');
    cache.width = w; cache.height = h;
    const c = cache.getContext('2d');
    const r = Math.hypot(w, h) / 2;
    const g = c.createRadialGradient(w / 2, h / 2, r * 0.45, w / 2, h / 2, r);
    g.addColorStop(0, 'rgba(10,14,30,0)');
    g.addColorStop(1, 'rgba(10,14,30,0.32)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }
  ctx.drawImage(cache, 0, 0);
}

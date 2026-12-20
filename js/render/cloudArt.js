// Procedural pixel-art cumulus clouds: a row of puffs (biggest in the middle)
// on a flat base, lit from the top-left, with darker seams where puffs
// overlap and an ordered dither between shades. Also builds a silhouette
// canvas used for the cloud's shadow on the ground.
import { BAYER4 } from './pixelNoise.js';

const FAIR = ['#8593ae', '#9eabc3', '#b9c4d8', '#d2dbea', '#e8eef7', '#f8fbff', '#ffffff'];
const RAIN = ['#343d50', '#424c61', '#535e74', '#667189', '#7b869d', '#929cb1', '#abb4c6'];

function rgb(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

/** Returns { img, shadow, w, h }. rnd: () => [0,1). */
export function buildCloud(rnd, w, h, rain = false) {
  const ramp = (rain ? RAIN : FAIR).map(rgb);
  const baseY = h - 3;
  const rMax = (baseY - 1) / 1.3;
  const n = Math.max(6, Math.round(w / 6));
  const blobs = [];
  for (let k = 0; k < n; k++) {
    const t = k === 0 ? 0.5 : 0.1 + rnd() * 0.8;
    const env = 1 - Math.abs(t - 0.5) * 1.35;
    let r = rMax * env * (0.45 + rnd() * 0.45);
    const x = w * t;
    r = Math.max(3, Math.min(r, rMax, x - 0.5, w - x - 0.5));
    const lift = rnd() * rnd() * r * 0.9;
    blobs.push({ x, y: baseY - r * 0.3 - lift, r });
  }
  const tag = new Int16Array(w * h).fill(-1);
  const val = new Float32Array(w * h);
  for (let y = 0; y <= baseY; y++) for (let x = 0; x < w; x++) {
    let best = -1, bp = -1e9, bdx = 0, bdy = 0;
    for (let b = 0; b < blobs.length; b++) {
      const B = blobs[b];
      const dx = (x + 0.5 - B.x) / B.r, dy = (y + 0.5 - B.y) / B.r;
      const d2 = dx * dx + dy * dy;
      if (d2 >= 1) continue;
      const pr = B.y + Math.sqrt(1 - d2) * B.r * 0.5;
      if (pr > bp) { bp = pr; best = b; bdx = dx; bdy = dy; }
    }
    if (best < 0) continue;
    let v = 4 - bdy * 2.3 - bdx * 0.9;
    v -= Math.max(0, (y - (baseY - 6)) / 6) * 2.2;
    tag[y * w + x] = best;
    val[y * w + x] = v;
  }
  const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const img = mk(), shadow = mk();
  const ictx = img.getContext('2d'), sctx = shadow.getContext('2d');
  const id = ictx.createImageData(w, h), sd = sctx.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    const tg = tag[i];
    if (tg < 0) continue;
    let v = val[i];
    const below = y + 1 < h ? tag[i + w] : -1;
    if (below >= 0 && below !== tg && blobs[below].y > blobs[tg].y) v -= 1.2;  // seam
    if (y === 0 || tag[i - w] < 0) v += 0.7;                                     // lit rim
    if (y === baseY) v -= 0.6;
    let k = Math.floor(v + BAYER4[((y & 3) << 2) | (x & 3)]);
    if (k < 0) k = 0; else if (k >= ramp.length) k = ramp.length - 1;
    const p = i * 4;
    id.data[p] = ramp[k][0]; id.data[p + 1] = ramp[k][1]; id.data[p + 2] = ramp[k][2]; id.data[p + 3] = 255;
    sd.data[p] = 6; sd.data[p + 1] = 16; sd.data[p + 2] = 34; sd.data[p + 3] = 255;
  }
  ictx.putImageData(id, 0, 0);
  sctx.putImageData(sd, 0, 0);
  return { img, shadow, w, h };
}

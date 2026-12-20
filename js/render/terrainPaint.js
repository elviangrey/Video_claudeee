// Terrain pixel shader. Every art pixel gets a value on its tile's colour
// ramp, built from: slope lighting (from the elevation field), cast shadows,
// a texture pattern, shore/edge effects. The value is ordered-dithered onto
// the ramp, which gives soft gradients that still read as crisp pixel art.
// Tile borders are warped by smooth noise so biomes blend organically.
import { T, TILE_DEFS } from '../world/tiles.js';
import { noiseTables, tab, ph, BAYER4 } from './pixelNoise.js';

const TS = 8;
const M = 3;          // margin in px around the painted region for edge tests
const WARP = 5.2;     // border warp amplitude (px, peak to peak)

const TEX = { water: 0, grass: 1, forest: 2, dry: 3, sand: 4, dune: 5, soil: 6, rock: 7, snow: 8, tundra: 9, swamp: 10, lava: 11, ash: 12, ice: 13, plain: 14 };

function rgbaU32(r, g, b) { return (255 << 24 | b << 16 | g << 8 | r) >>> 0; }
export function hexU32(hex) {
  const n = parseInt(hex.slice(1), 16);
  return rgbaU32((n >> 16) & 255, (n >> 8) & 255, n & 255);
}

export class TerrainPainter {
  constructor(world) {
    this.world = world;
    this.nt = noiseTables();
    const n = TILE_DEFS.length;
    this.base = new Float32Array(n);
    this.lightK = new Float32Array(n);
    this.tex = new Uint8Array(n);
    this.band = new Uint8Array(n);
    this.water = new Uint8Array(n);
    this.solid = new Uint8Array(n); // land that makes surf (not ice)
    for (const d of TILE_DEFS) {
      this.base[d.id] = d.base;
      this.lightK[d.id] = d.light;
      this.tex[d.id] = TEX[d.tex] ?? TEX.plain;
      this.band[d.id] = d.band;
      this.water[d.id] = d.water ? 1 : 0;
      this.solid[d.id] = !d.water && d.id !== T.ICE ? 1 : 0;
    }
    this.buildRamps(null);
  }

  /** tint: optional fn(tileId, hex) -> hex (used for seasons). */
  buildRamps(tint) {
    this.ramps = TILE_DEFS.map((d) => Uint32Array.from(d.ramp.map((hex) => hexU32(tint ? tint(d.id, hex) : hex))));
    this.rampLen = new Uint8Array(this.ramps.map((r) => r.length));
    const c = (hex) => hexU32(tint ? tint(-1, hex) : hex);
    this.foam = c('#f2f9ff');
    this.foam2 = c('#c4e6f7');
    this.puddle = [c('#1e3a36'), c('#27493f'), c('#33594a'), c('#5f8f7a')];
    this.ember = [hexU32('#ff7a1a'), hexU32('#ffb02e')];
    this.reed = c('#7a9a4a');
  }

  /** Paint tiles tx0..tx1, ty0..ty1 into a Uint32 pixel buffer of width bw. */
  paint(buf, bw, tx0, ty0, tx1, ty1) {
    const world = this.world;
    const W = world.w, H = world.h, tiles = world.tiles, elev = world.elev;
    const { warpX, warpY, patch, detail, mid, ridge, ridgeLight, rollLight } = this.nt;
    const X0 = tx0 * TS, Y0 = ty0 * TS;
    const PW = (tx1 - tx0 + 1) * TS, PH = (ty1 - ty0 + 1) * TS;

    // ---- 1) effective (warped) tile per pixel, with a margin ----
    const EW = PW + 2 * M, EH = PH + 2 * M;
    const eff = new Uint8Array(EW * EH);
    for (let ey = 0; ey < EH; ey++) {
      const wy = Y0 - M + ey;
      for (let ex = 0; ex < EW; ex++) {
        const wx = X0 - M + ex;
        const k = ((wy & 255) << 8) | (wx & 255);
        const h = ph(wx, wy);
        let sx = Math.floor((wx + (warpX[k] - 0.5) * WARP + ((h & 3) - 1.5) * 0.3) / TS);
        let sy = Math.floor((wy + (warpY[k] - 0.5) * WARP + (((h >>> 2) & 3) - 1.5) * 0.3) / TS);
        if (sx < 0) sx = 0; else if (sx >= W) sx = W - 1;
        if (sy < 0) sy = 0; else if (sy >= H) sy = H - 1;
        eff[ey * EW + ex] = tiles[sy * W + sx];
      }
    }

    // ---- 2) per-tile light (slope + cast shadow) and elevation, with a 1-tile border ----
    const LX0 = tx0 - 1, LY0 = ty0 - 1;
    const LW = tx1 - tx0 + 3, LH = ty1 - ty0 + 3;
    const lit = new Float32Array(LW * LH);
    const el = new Float32Array(LW * LH);
    const E = (x, y) => {
      if (x < 0) x = 0; else if (x >= W) x = W - 1;
      if (y < 0) y = 0; else if (y >= H) y = H - 1;
      return elev[y * W + x];
    };
    for (let ly = 0; ly < LH; ly++) {
      const y = LY0 + ly;
      for (let lx = 0; lx < LW; lx++) {
        const x = LX0 + lx;
        const e = E(x, y);
        el[ly * LW + lx] = e;
        if (e < 98) continue; // water: no relief light
        const g = (E(x + 1, y) - E(x - 1, y)) + (E(x, y + 1) - E(x, y - 1))
          + 0.5 * ((E(x + 1, y + 1) - E(x - 1, y - 1)));
        let l = g * 0.085;
        let sh = 0;
        for (let k = 1; k <= 4; k++) {
          const d = E(x - k, y - k) - e - 9 * k;
          if (d > sh) sh = d;
        }
        l -= Math.min(1.8, sh * 0.06);
        if (l > 2.6) l = 2.6; else if (l < -2.6) l = -2.6;
        lit[ly * LW + lx] = l;
      }
    }

    const ramps = this.ramps, rampLen = this.rampLen, base = this.base, lightK = this.lightK;
    const texA = this.tex, bandA = this.band, waterA = this.water, solidA = this.solid;
    const FOAM = this.foam, FOAM2 = this.foam2;

    // ---- 3) shade every pixel ----
    for (let py = 0; py < PH; py++) {
      const wy = Y0 + py;
      const fy = (wy + 0.5) / TS - 0.5;
      const iy = Math.floor(fy), ty = fy - iy;
      const ly = iy - LY0;
      const outRow = py * bw;
      const erow = (py + M) * EW + M;
      for (let px = 0; px < PW; px++) {
        const wx = X0 + px;
        const ei = erow + px;
        const t = eff[ei];
        const k = ((wy & 255) << 8) | (wx & 255);
        const h = ph(wx, wy);
        const th = BAYER4[((wy & 3) << 2) | (wx & 3)];

        // bilinear light / elevation
        const fx = (wx + 0.5) / TS - 0.5;
        const ix = Math.floor(fx), tx = fx - ix;
        const li = ly * LW + (ix - LX0);
        const a = 1 - tx, b = 1 - ty;
        const l = (lit[li] * a + lit[li + 1] * tx) * b + (lit[li + LW] * a + lit[li + LW + 1] * tx) * ty;

        const up = eff[ei - EW], dn = eff[ei + EW], lf = eff[ei - 1], rt = eff[ei + 1];
        const ramp = ramps[t];
        const rl = rampLen[t];
        let v;

        if (waterA[t]) {
          // ---- water ----
          const e = (el[li] * a + el[li + 1] * tx) * b + (el[li + LW] * a + el[li + LW + 1] * tx) * ty;
          let d = (e - 15) / 80; if (d < 0) d = 0; else if (d > 1) d = 1;
          v = Math.pow(d, 1.7) * 7.3 + 0.4;
          // surf: distance to solid land in 4 directions
          const s1 = solidA[up] | solidA[dn] | solidA[lf] | solidA[rt];
          if (s1) { buf[outRow + px] = (h & 1) ? FOAM : FOAM2; continue; }
          const s2 = solidA[eff[ei - 2 * EW]] | solidA[eff[ei + 2 * EW]] | solidA[eff[ei - 2]] | solidA[eff[ei + 2]];
          if (s2 && (h & 7) === 0) { buf[outRow + px] = FOAM2; continue; }
          if (s2) v += 1.0;
          else if (solidA[eff[ei - 3 * EW]] | solidA[eff[ei + 3 * EW]] | solidA[eff[ei - 3]] | solidA[eff[ei + 3]]) v += 0.5;
          // ripples: short light dashes and broad swells
          v += (patch[k] - 0.5) * 0.8;
          if ((((wy + ((mid[k] * 5) | 0)) % 7) === 0) && detail[k] > 0.66) v += 0.8;
        } else {
          // ---- land ----
          v = base[t] + l * lightK[t];
          const tex = texA[t];
          const p = patch[k] - 0.5, dd = detail[k] - 0.5;
          switch (tex) {
            case 1: { // grass (hills get rolling bumps)
              v += p * 1.5 + dd * 0.7;
              if (bandA[t] >= 4) v += rollLight[k] * 0.9;
              const hb = ph(wx, (wy + (wx & 1)) >> 1);
              if (hb % 41 === 0) v += 1.7; else if (hb % 59 === 1) v -= 1.3;
              break;
            }
            case 2: { // forest floor
              v += p * 1.2 + dd * 0.8;
              if (h % 13 === 0) v -= 1.3; else if (h % 31 === 0) v += 1.4;
              break;
            }
            case 3: { // dry grass
              v += p * 1.6 + dd * 0.6;
              const hb = ph(wx, (wy + (wx & 1)) >> 1);
              if (hb % 17 === 0) v += 1.5; else if (hb % 29 === 1) v -= 1.4;
              break;
            }
            case 4: { // sand
              v += dd * 0.6 + p * 0.5;
              const r = h & 63;
              if (r === 0) v += 1.4; else if (r === 1) v -= 1.4;
              if (Math.sin(wx * 0.45 + wy * 1.25 + mid[k] * 7) > 0.93) v += 0.7;
              break;
            }
            case 5: { // dunes
              const s = Math.sin(wy * 0.5 + wx * 0.17 + patch[k] * 10);
              v += s * 0.85 + dd * 0.4;
              if (s > 0.94) v += 0.9;
              if ((h & 63) === 0) v -= 1.2;
              break;
            }
            case 6: { // tilled soil
              const row = (wy + ((mid[k] * 3) | 0)) & 3;
              v += row === 0 ? -1.1 : row === 1 ? 0.55 : 0;
              v += dd * 0.6;
              if (h % 43 === 0) v += 2;
              break;
            }
            case 7: { // rock: ridged facets, crevices, a few bright flecks
              v += ridgeLight[k] * 2.3 + (ridge[k] - 0.5) * 1.4 + dd * 0.35 + p * 0.5;
              if (ridge[k] < 0.06) v -= 1.2;
              if (h % 53 === 0) v += 1.1;
              break;
            }
            case 8: { // snow: same facets, soft blue shadows
              v += ridgeLight[k] * 1.9 + (ridge[k] - 0.5) * 0.8 + dd * 0.25;
              if (h % 97 === 0) v += 2.5;
              break;
            }
            case 9: { // tundra
              v += p * 1.3 + dd * 0.6;
              if (patch[(k + 9001) & 65535] > 0.7) v += 2.4;
              if (h % 13 === 0) v -= 1.1;
              break;
            }
            case 10: { // swamp
              const q = patch[(k + 3333) & 65535];
              if (q > 0.62) {
                const pi = q > 0.7 ? (((h & 31) === 0) ? 3 : 1) : 2;
                buf[outRow + px] = this.puddle[(pi === 1 && ((h >>> 5) & 7) === 0) ? 0 : pi];
                continue;
              }
              if (h % 17 === 0) { buf[outRow + px] = this.reed; continue; }
              v += p * 1.2 + dd * 0.7;
              break;
            }
            case 11: { // lava: bright flow with dark crust plates
              v = base[t] + (patch[k] - 0.5) * 3 + dd * 1.2;
              const c = mid[(k + 777) & 65535];
              if (c < 0.36) v -= 2.4 + (0.36 - c) * 4;
              else if (c < 0.42) v += 1.4;
              break;
            }
            case 12: { // ash
              v += p * 0.9 + dd * 0.7;
              if (h % 71 === 0) { buf[outRow + px] = this.ember[(h >>> 8) & 1]; continue; }
              break;
            }
            case 13: { // ice
              v += dd * 0.5 + p * 0.5;
              if (Math.abs(((wx - wy * 0.6 + mid[k] * 14) % 13 + 13) % 13) < 0.7) v -= 1.6;
              if (((wx + wy) % 23) < 2 && patch[k] > 0.55) v += 1.5;
              break;
            }
            default:
              v += dd * 0.6;
          }

          // shore: wet edge next to water
          const w1 = waterA[up] | waterA[dn] | waterA[lf] | waterA[rt];
          if (w1) v -= 1.25;
          else if (waterA[eff[ei - 2 * EW]] | waterA[eff[ei + 2 * EW]] | waterA[eff[ei - 2]] | waterA[eff[ei + 2]]) v -= 0.55;
          // material lips: higher ground gets a lit top edge and a dark lower edge
          const bd = bandA[t];
          if (!waterA[dn] && bandA[dn] < bd) v -= 1.0;
          if (!waterA[rt] && bandA[rt] < bd) v -= 0.5;
          if (!waterA[up] && bandA[up] < bd) v += 0.7;
          if (bandA[up] > bd && !waterA[up]) v -= 0.6;
        }

        let idx = Math.floor(v + th);
        if (idx < 0) idx = 0; else if (idx >= rl) idx = rl - 1;
        buf[outRow + px] = ramp[idx];
      }
    }
  }
}

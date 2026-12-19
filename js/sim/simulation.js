// Fixed-timestep simulation clock, separate from rendering.
// Speed multiplier repeats ticks. Systems register a tick(dt) function.
import { CONFIG } from '../config.js';

export class Simulation {
  constructor(world) {
    this.world = world;
    if (!world.time) world.time = { tick: 0 };
    this.speedIdx = 0;
    this.paused = false;
    this.acc = 0;
    this.systems = [];
    this.dt = 1 / CONFIG.TICKS_PER_SEC;
  }

  get speed() { return CONFIG.SPEEDS[this.speedIdx]; }
  setSpeedIdx(i) { this.speedIdx = Math.max(0, Math.min(CONFIG.SPEEDS.length - 1, i)); }
  cycleSpeed() { this.speedIdx = (this.speedIdx + 1) % CONFIG.SPEEDS.length; }

  addSystem(sys) { this.systems.push(sys); }

  update(realDt) {
    if (this.paused) return;
    this.acc += realDt * this.speed * CONFIG.TICKS_PER_SEC;
    let n = 0;
    while (this.acc >= 1 && n < CONFIG.MAX_TICKS_PER_FRAME) {
      this.tick();
      this.acc -= 1;
      n++;
    }
    if (this.acc > 4) this.acc = 0; // too slow: drop the backlog rather than spiral
  }

  tick() {
    this.world.time.tick++;
    for (const s of this.systems) s.tick(this.dt);
  }

  get ticks() { return this.world.time.tick; }
  get month() { return Math.floor(this.ticks / CONFIG.TICKS_PER_MONTH) % CONFIG.MONTHS_PER_YEAR; }
  get year() { return 1 + Math.floor(this.ticks / (CONFIG.TICKS_PER_MONTH * CONFIG.MONTHS_PER_YEAR)); }
  /** 0..1 progress through the year (for seasons). */
  get yearFrac() { const y = CONFIG.TICKS_PER_MONTH * CONFIG.MONTHS_PER_YEAR; return (this.ticks % y) / y; }
}

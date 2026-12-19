// Procedural ambient music. Full composer arrives in Phase 8; for now this
// is a soft, slow pentatonic pad that respects the music setting.
import { settings, onSettingsChange } from '../core/settings.js';
import { getAudio, getMusicBus } from './sfx.js';

const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
let timer = 0;
let running = false;

function playNote() {
  const ac = getAudio();
  const bus = getMusicBus();
  if (!ac || ac.state !== 'running' || !bus) return;
  const root = 196; // G3
  const t0 = ac.currentTime;
  const n = SCALE[Math.floor(Math.random() * SCALE.length)];
  const f = root * Math.pow(2, n / 12);
  for (const [mult, vol] of [[1, 0.05], [2, 0.015]]) {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = 'sine';
    o.frequency.value = f * mult;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 3.2);
    o.connect(g); g.connect(bus);
    o.start(t0); o.stop(t0 + 3.3);
  }
}

function loop() {
  if (!running) return;
  if (settings.music) playNote();
  timer = setTimeout(loop, 1400 + Math.random() * 1600);
}

export const music = {
  start() { if (running) return; running = true; loop(); },
  stop() { running = false; clearTimeout(timer); },
};

onSettingsChange((k) => { if (k === 'music' && settings.music && running) { /* picks up next note */ } });

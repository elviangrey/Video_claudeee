// Synthesized sound effects. Web Audio API only: no audio files.
import { settings, onSettingsChange } from '../core/settings.js';

let ac = null;
let sfxBus = null;
let musicBus = null;
let noiseBuf = null;
const lastPlayed = {};

export function getAudio() { return ac; }
export function getMusicBus() { return musicBus; }

export function unlockAudio() {
  if (!ac) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      sfxBus = ac.createGain();
      musicBus = ac.createGain();
      sfxBus.connect(ac.destination);
      musicBus.connect(ac.destination);
      applyVolumes();
      // 1 second of white noise, reused by noisy sounds.
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ac = null; return; }
  }
  if (ac.state === 'suspended') ac.resume();
}

function applyVolumes() {
  if (!ac) return;
  sfxBus.gain.value = settings.masterVolume * settings.sfxVolume;
  musicBus.gain.value = settings.masterVolume * 0.5;
}
onSettingsChange(applyVolumes);

function ready() { return ac && ac.state === 'running' && sfxBus.gain.value > 0.001; }

function throttle(name, ms) {
  const now = performance.now();
  if (lastPlayed[name] && now - lastPlayed[name] < ms) return false;
  lastPlayed[name] = now;
  return true;
}

function tone({ type = 'square', f = 440, f2 = null, dur = 0.1, vol = 0.15, at = 0.004, delay = 0, bus = null }) {
  const t0 = ac.currentTime + delay;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + at);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(bus || sfxBus);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

function noise({ dur = 0.2, vol = 0.2, type = 'lowpass', f = 1200, f2 = null, q = 1, delay = 0, at = 0.005 }) {
  const t0 = ac.currentTime + delay;
  const src = ac.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const fl = ac.createBiquadFilter();
  fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f, t0);
  if (f2) fl.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + at);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(fl); fl.connect(g); g.connect(sfxBus);
  src.start(t0, Math.random() * 0.5); src.stop(t0 + dur + 0.05);
}

export const sfx = {
  click() {
    if (!ready()) return;
    tone({ type: 'square', f: 520, f2: 780, dur: 0.06, vol: 0.08 });
  },
  tab() {
    if (!ready()) return;
    tone({ type: 'triangle', f: 330, f2: 660, dur: 0.08, vol: 0.12 });
    tone({ type: 'square', f: 990, dur: 0.04, vol: 0.04, delay: 0.05 });
  },
  select() {
    if (!ready()) return;
    tone({ type: 'triangle', f: 600, f2: 900, dur: 0.07, vol: 0.12 });
  },
  deselect() {
    if (!ready()) return;
    tone({ type: 'triangle', f: 700, f2: 400, dur: 0.07, vol: 0.1 });
  },
  pop() {
    if (!ready() || !throttle('pop', 60)) return;
    tone({ type: 'sine', f: 300 + Math.random() * 100, f2: 900, dur: 0.09, vol: 0.18 });
  },
  error() {
    if (!ready()) return;
    tone({ type: 'square', f: 180, f2: 120, dur: 0.15, vol: 0.08 });
  },
  paint(kind = 'land') {
    if (!ready() || !throttle('paint', 90)) return;
    if (kind === 'water') noise({ dur: 0.12, vol: 0.05, type: 'bandpass', f: 900 + Math.random() * 400, q: 2 });
    else if (kind === 'lava') noise({ dur: 0.15, vol: 0.06, type: 'lowpass', f: 500, f2: 200 });
    else noise({ dur: 0.08, vol: 0.04, type: 'bandpass', f: 2200 + Math.random() * 800, q: 1.5 });
  },
  rumble() {
    if (!ready() || !throttle('rumble', 120)) return;
    noise({ dur: 0.25, vol: 0.12, type: 'lowpass', f: 240, f2: 80 });
  },
  plant() {
    if (!ready() || !throttle('plant', 80)) return;
    tone({ type: 'sine', f: 500 + Math.random() * 300, f2: 1200, dur: 0.06, vol: 0.06 });
  },
  rain() {
    if (!ready()) return;
    noise({ dur: 1.2, vol: 0.06, type: 'highpass', f: 2500, at: 0.3 });
  },
  thunder() {
    if (!ready()) return;
    noise({ dur: 0.15, vol: 0.4, type: 'highpass', f: 1500 });
    noise({ dur: 1.6, vol: 0.35, type: 'lowpass', f: 400, f2: 60, delay: 0.05, at: 0.05 });
  },
  explosion() {
    if (!ready()) return;
    noise({ dur: 0.9, vol: 0.5, type: 'lowpass', f: 1200, f2: 50 });
    tone({ type: 'sine', f: 90, f2: 30, dur: 0.6, vol: 0.4 });
  },
  fire() {
    if (!ready() || !throttle('fire', 140)) return;
    noise({ dur: 0.05, vol: 0.06, type: 'bandpass', f: 3000 + Math.random() * 2000, q: 3 });
  },
  sword() {
    if (!ready() || !throttle('sword', 70)) return;
    tone({ type: 'sawtooth', f: 1800 + Math.random() * 600, f2: 900, dur: 0.07, vol: 0.05 });
    noise({ dur: 0.05, vol: 0.05, type: 'highpass', f: 4000 });
  },
  build() {
    if (!ready()) return;
    [523, 659, 784, 1046].forEach((f, i) => tone({ type: 'triangle', f, dur: 0.12, vol: 0.1, delay: i * 0.07 }));
  },
  horn() {
    if (!ready()) return;
    tone({ type: 'sawtooth', f: 146, dur: 0.9, vol: 0.12, at: 0.15 });
    tone({ type: 'sawtooth', f: 220, dur: 0.9, vol: 0.08, at: 0.2, delay: 0.05 });
  },
  whoosh() {
    if (!ready()) return;
    noise({ dur: 0.4, vol: 0.12, type: 'bandpass', f: 400, f2: 2000, q: 1 });
  },
  _tone: (o) => ready() && tone(o),
};

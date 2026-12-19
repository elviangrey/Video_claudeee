// Persistent player settings (localStorage).
const KEY = 'tinyrealms.settings.v1';

export const DEFAULT_SETTINGS = {
  masterVolume: 0.8,
  sfxVolume: 0.8,
  music: true,
  quality: 'medium',     // low | medium | high
  showNames: 'tap',      // always | tap | never
  autosave: 'off',       // off | 2 | 5
  language: 'en',        // en | ms
  showFps: false,
};

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* ignore */ }
  return {};
}

export const settings = Object.assign({}, DEFAULT_SETTINGS, load());

const listeners = new Set();

export function setSetting(key, value) {
  if (settings[key] === value) return;
  settings[key] = value;
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (e) { /* ignore */ }
  for (const fn of listeners) fn(key, value);
}

export function onSettingsChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

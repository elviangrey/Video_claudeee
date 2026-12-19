// All tunable constants live here.
export const CONFIG = {
  VERSION: '0.3.0',

  // Rendering
  TILE: 8,                 // art pixels per tile
  CHUNK: 32,               // tiles per chunk side
  CHUNK_PAD_TOP: 16,       // extra art pixels above a chunk for tall sprites
  DECO_OVERFLOW_ROWS: 2,   // max rows a decoration sprite may poke upward
  MAX_CHUNK_REDRAWS_PER_FRAME: 6,
  // Zoom = device pixels per art pixel. Integer levels for crisp pixels.
  ZOOM_LEVELS: [0.25, 0.5, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16],
  ZOOM_EASE: 12,           // higher = snappier zoom easing
  DPR_CAP: { low: 1, medium: 2, high: 3 },
  ANIM_MIN_ZOOM: 1.5,      // below this zoom, skip per-tile animations

  // Input
  DRAG_THRESHOLD: 6,       // css px before a press becomes a drag
  HOLD_TO_DRAG_MS: 160,    // hold still this long and it becomes a drag (paint)
  LONG_PRESS_MS: 450,      // tooltip long press on buttons
  KEY_PAN_SPEED: 700,      // css px per second

  // Simulation
  TICKS_PER_SEC: 10,
  MAX_TICKS_PER_FRAME: 40,
  TICKS_PER_MONTH: 40,
  MONTHS_PER_YEAR: 12,
  SPEEDS: [1, 2, 4, 8],

  // World
  WORLD_SIZES: { small: 128, medium: 256, large: 384 },
  DEFAULT_SIZE: 'medium',

  // Brush
  BRUSH_SIZES: [1, 3, 5, 9],
  PAINT_INTERVAL_MS: 70,   // for raise/lower so it does not race

  // Save
  SAVE_SLOTS: 5,

  // Particles
  MAX_PARTICLES: { low: 300, medium: 900, high: 2000 },
};

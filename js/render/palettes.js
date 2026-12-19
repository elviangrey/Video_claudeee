// Colour palettes for sprites. Single characters in sprite strings map to
// these colours; '.' is always transparent.

const TRUNK = { T: '#5a3a1e', t: '#7d5430' };

export const PAL = {
  oak:      { o: '#1d3a14', L: '#8fe060', G: '#4fae37', g: '#2f7a25', ...TRUNK },
  autumn:   { o: '#4a1e0a', L: '#ffd166', G: '#f08a24', g: '#c4541a', ...TRUNK },
  pine:     { o: '#0f2a18', L: '#4f9e5a', G: '#2e7a3f', g: '#1c5a2d', ...TRUNK },
  snowpine: { o: '#0f2a1c', L: '#ffffff', G: '#2e6e45', g: '#1c4f32', ...TRUNK },
  palm:     { o: '#1d3a14', L: '#a8ee6c', G: '#5cc23a', g: '#2f7a25', C: '#6b3f1a', T: '#8a6236', t: '#b08850' },
  cactus:   { o: '#1a3a1a', L: '#7fd36a', G: '#3f9c40', g: '#2b6b2e', p: '#ff6fae' },
  acacia:   { o: '#2a3a10', L: '#cfe060', G: '#8fae36', g: '#5e7d24', ...TRUNK },
  jungle:   { o: '#0c2a12', L: '#5fd86a', G: '#22a040', g: '#137a2e', v: '#46c94f', T: '#4a2e16', t: '#6b4423' },
  dead:     { k: '#4a3a30', T: '#4a3a30', t: '#6b584a' },
  mushroom: { o: '#2a0f3a', M: '#b46cff', m: '#7a3cc8', w: '#e8fff6', S: '#efe3cc', s: '#bfae94' },
  bush:     { o: '#1d3a14', L: '#7fd055', G: '#46a032', g: '#2b7022', r: '#e8304a' },
  rock:     { o: '#2a2b2f', L: '#b8bcc4', G: '#8a8e96', g: '#62666e', y: '#ffd23a', Y: '#fff2a0' },
  flowerRed:    { P: '#ff4a5a', y: '#fff3a0', g: '#3f8f2e' },
  flowerYellow: { P: '#ffe14a', y: '#ff9d2e', g: '#3f8f2e' },
  flowerBlue:   { P: '#8aa8ff', y: '#ffffff', g: '#3f8f2e' },
  sapling:  { L: '#8fe060', G: '#4fae37', t: '#7d5430' },
  reeds:    { g: '#5f8a3a', G: '#7aa84a', b: '#6b4423' },
};

// Kingdom colours (shirt/banner palette swaps). Bright and distinct.
export const KINGDOM_COLORS = [
  '#e23b3b', '#3b7be2', '#f2c230', '#9b4de0', '#2fbf71', '#f27c2e', '#e04da6', '#2ec4c4',
  '#8a5a2b', '#f0f0f0', '#5c6b2e', '#1f3b8a', '#c0392b', '#7f8c8d', '#ff9ff3', '#16a085',
];

// Race palettes. C = shirt (kingdom colour), c = shirt shade (auto-derived).
export const RACE_PAL = {
  human:   { h: '#6b3e1f', s: '#f2c49b', S: '#d9a47a', p: '#4a4a63', f: '#2b2420', e: '#2b2420' },
  elf:     { h: '#ffe27a', s: '#f7dcc0', S: '#e0bfa0', p: '#2f6b3a', f: '#3a2a1a', e: '#1f4a2a' },
  dwarf:   { h: '#8a3c1a', s: '#e8b08a', S: '#c98f6a', b: '#d9772e', p: '#5a4630', f: '#2a1f18', e: '#2a1f18' },
  orc:     { h: '#1f1f1f', s: '#6fae4a', S: '#55913a', w: '#fffbe8', p: '#4a3a2a', f: '#1f1a14', e: '#1f1a14' },
  puffcap: { R: '#e8423a', W: '#fff6ea', s: '#f7ecd8', S: '#ddd0b8', p: '#a88c64', f: '#6b5438', e: '#3a2a1a' },
};

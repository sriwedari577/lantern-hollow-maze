// Lantern Hollow: level definitions, palette and shared constants.
// One job: every tunable number for the game lives here, nowhere else.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 480;
export const SIDEBAR_WIDTH = 300;
export const MAZE_ORIGIN_X = 308;
export const MAZE_ORIGIN_Y = 8;
export const MAZE_AREA_WIDTH = 964;
export const MAZE_AREA_HEIGHT = 464;

// Six levels: the maze grows, and each new level adds a mechanic that
// changes which route is best (keys and gates, then snares, then both).
export const LEVELS = [
  { name: 'First Light', cols: 13, rows: 11, shards: 4, keys: 0, gates: 0, snares: 0, seed: 101 },
  { name: 'Root Tangle', cols: 17, rows: 13, shards: 6, keys: 1, gates: 1, snares: 1, seed: 202 },
  { name: 'Ember Court', cols: 21, rows: 15, shards: 8, keys: 2, gates: 2, snares: 2, seed: 303 },
  { name: 'Hollow Deep', cols: 25, rows: 17, shards: 10, keys: 2, gates: 2, snares: 4, seed: 404 },
  { name: 'Thorn Gallery', cols: 29, rows: 19, shards: 12, keys: 3, gates: 3, snares: 6, seed: 505 },
  { name: 'The Last Ember', cols: 33, rows: 21, shards: 14, keys: 3, gates: 3, snares: 8, seed: 606 },
];

export const SNARE_PENALTY_SECONDS = 8;
export const LANTERN_RADIUS = 3;
export const STEP_ANIMATION_MS = 90;

export const PALETTE = {
  page: '#0d0f14',
  sidebar: '#141824',
  sidebarEdge: '#2a3350',
  floor: '#2f3a56',
  floorAlt: '#293350',
  wall: '#05070c',
  wallTop: '#8fa0c4',
  unexplored: '#10131c',
  fog: 'rgba(8,10,16,0.66)',
  player: '#ffd166',
  playerCore: '#fff3c4',
  exit: '#ff9e2c',
  exitGlow: 'rgba(255,158,44,0.35)',
  shard: '#7ee8fa',
  key: '#f4d35e',
  gate: '#e07a5f',
  snare: '#c86dd7',
  path: 'rgba(255,209,102,0.55)',
  text: '#eef1f8',
  muted: '#9aa7c4',
  accent: '#ffd166',
  good: '#7ee8a2',
  bad: '#ff7a7a',
};

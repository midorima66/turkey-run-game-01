// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on screen size.

export const FIELD = { width: 1280, height: 720, groundY: 628 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Pixels of world scrolled per metre of distance. */
export const PX_PER_METRE = 50;

/** How far the turkey must run to reach the forest and escape. */
export const ESCAPE_DISTANCE = 2000;

/** The turkey: a fixed x, the world scrolls past it. */
export const TURKEY = {
  x: 300,
  width: 62,
  standHeight: 72,
  duckHeight: 44,
  jumpVelocity: 1000,
  gravity: 2200,
};

export const LIVES = 3;

/** The farmer starts this far behind the turkey (pixels); 0 means caught. */
export const FARMER = {
  startGap: 260,
  maxGap: 240,
  catchUpPerStumble: 70,
  recoverPerSecond: 18,
  hideGainPerSecond: 38,
  spotRange: 90,
};

/** Scroll speed in pixels per second, and how it grows per stage. */
export const SCROLL = { base: 320, perStage: 34 };

/** Seconds of play per stage, and the last stage index. */
export const STAGE = { seconds: 14, max: 3 };

export const STAGES = [
  { name: 'FARMYARD', until: 400 },
  { name: 'BARN', until: 900 },
  { name: 'KITCHEN', until: 1500 },
  { name: 'FOREST', until: ESCAPE_DISTANCE },
];

export const OBSTACLE = {
  oven: { width: 74, height: 112 },
  fence: { width: 26, height: 72 },
  knife: { width: 64, height: 18, extraSpeed: 0 },
  hay: { width: 96, height: 66 },
  corn: { size: 26 },
};

/** Seconds between obstacle spawns, tightening as stages advance. */
export const SPAWN = { first: 0.9, base: 1.2, perStage: -0.08, min: 0.75, jitter: 0.45 };

export const SCORE = { corn: 10, dodge: 2, perMetre: 1, escapeBonus: 500 };

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-run.best';

export const PALETTE = {
  skyTop: '#f7b267',
  skyBottom: '#f4845f',
  skyBarn: '#8a4b2d',
  skyKitchen: '#5d3a2e',
  skyForest: '#2e4a2f',
  groundFarm: '#a4713b',
  groundBarn: '#6e4526',
  groundKitchen: '#7a4a33',
  groundForest: '#3d5a34',
  grass: '#c98f3d',
  turkeyBody: '#8a5230',
  turkeyWing: '#6e3f22',
  turkeyHead: '#d8c49a',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#c0392b'],
  wattle: '#e5534b',
  beak: '#f2a93b',
  farmerShirt: '#c0392b',
  farmerOveralls: '#2e5fa3',
  farmerSkin: '#e8b98a',
  farmerHat: '#e8c95a',
  ovenBody: '#3a3f47',
  ovenGlow: '#ff9a3c',
  knifeBlade: '#dfe3e8',
  knifeHandle: '#7a4a26',
  hay: '#e8c95a',
  hayDark: '#c9a83c',
  corn: '#f2c94c',
  cornHusk: '#7fae4c',
  panel: '#2b2118',
  text: '#fff6e8',
  muted: '#e8c9a0',
  danger: '#e5534b',
  good: '#7fd67f',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

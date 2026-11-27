// Pipkin's Great Escape — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the painter scales it to
// the window, so no rule below depends on the screen size.
export const ARENA = { width: 1280, height: 720, groundY: 600 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const TICK = 1 / 60;

/** Metres of escape: reach the forest gate and Pipkin is free. */
export const ESCAPE_METRES = 1500;

/** Pixels of world scrolled per metre of escape. */
export const PX_PER_METRE = 40;

export const TURKEY = {
  x: 230,
  standW: 62,
  standH: 76,
  slideW: 88,
  slideH: 38,
  jumpSpeed: 950,
  gravity: 1700,
  slideTime: 0.7,
  dashTime: 0.35,
  dashCooldown: 2.4,
  dashBoost: 1.85,
  hurtTime: 1.4,
  shieldTime: 5,
};

export const HEARTS = 3;

export const FARMER = {
  width: 74,
  startGap: 250,
  maxGap: 330,
  creepPerSecond: 1.4,
  stumbleCost: 70,
  cornPush: 14,
  pumpkinPush: 26,
  dashPush: 34,
  featherPush: 40,
};

/** Base scroll speed (px/s) and how much each level adds. */
export const PACE = { base: 330, perLevel: 22, maxLevel: 8, metresPerLevel: 300 };

export const SPAWN = {
  obstacleEvery: 1.3,
  obstacleEveryScale: 0.92,
  obstacleMin: 0.42,
  pickupEvery: 0.9,
  pickupJitter: 0.7,
};

export const POINTS = { corn: 10, pumpkin: 25, feather: 50, smash: 5, metre: 1 };

export const PALETTE = {
  backdrop: '#1c0f1e',
  skyDay: ['#ffb347', '#ff7e5f', '#c94b6d'],
  skyDusk: ['#7b4b94', '#4a2b6d', '#241640'],
  skyNight: ['#141b3d', '#0e1230', '#070a1e'],
  sun: '#ffd76a',
  moon: '#f4ead8',
  cloud: '#ffe9c9',
  hillFar: '#6d4a7a',
  hillNear: '#4c3358',
  barn: '#8c3b2e',
  barnRoof: '#5e2a22',
  silo: '#b8b0a4',
  tree: '#2e4d2a',
  treeDark: '#1d3320',
  ground: '#7a5230',
  groundTop: '#a4713f',
  grass: '#5c8a3c',
  grassDry: '#c9a227',
  fence: '#8a6a42',
  turkeyBody: '#8a5a2b',
  turkeyBelly: '#c98d4b',
  turkeyTail: ['#b3541e', '#d2691e', '#e8a33c', '#7a3b12', '#c94b6d'],
  turkeyHead: '#e8e0d0',
  turkeyWattle: '#e5534b',
  turkeyBeak: '#f2a541',
  turkeyLeg: '#e07b39',
  farmerShirt: '#3b6ea5',
  farmerOveralls: '#2f4d6d',
  farmerHat: '#d9b36c',
  farmerSkin: '#e8b98a',
  farmerBeard: '#f0e6d2',
  hay: '#d9a441',
  hayDark: '#b07f2a',
  ovenBody: '#4a4a52',
  ovenGlow: '#ff6b35',
  ovenFire: '#ffc93c',
  knifeBlade: '#d7dce3',
  knifeHandle: '#5e3a1e',
  puddle: '#4a7fa5',
  corn: '#f2c94c',
  cornHusk: '#5c8a3c',
  pumpkin: '#e86a1e',
  feather: '#ffd76a',
  hudPanel: 'rgba(20, 10, 24, 0.62)',
  hudText: '#fff3d6',
  hudMuted: '#e8c9a0',
  danger: '#ff5a4e',
  safe: '#7ddc6a',
  panel: '#2a1a2e',
  panelEdge: '#ffb347',
};

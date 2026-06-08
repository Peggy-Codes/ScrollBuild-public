/**
 * Tokyo Tower scene data.
 *
 * Data only: no DOM, Canvas, or Chrome API dependencies.
 */

export const CANVAS = {
  WIDTH: 320,
  HEIGHT: 180,
  GROUND_Y: 155,
};

export const PALETTE = {
  skyTop: '#160421',
  skyMid: '#432052',
  skyBottom: '#c56a55',
  sunGlow: 'rgba(255,171,94,0.22)',
  towerRed: '#e84a3a',
  towerRedDark: '#9f2c28',
  towerRedLight: '#ff735f',
  towerWhite: '#f6ead2',
  towerShadow: '#45151c',
  deckWindow: '#ffe6a3',
  building: '#1a1830',
  buildingDark: '#100d20',
  buildingLight: '#2c2844',
  windowLit: '#ffd36d',
  windowDim: '#332047',
  ground: '#171423',
  groundLine: '#3a3346',
};

export const TOWER = {
  id: 'tokyo_tower',
  cx: 160,
  topY: 9,
  baseY: CANVAS.GROUND_Y,
  growthEnd: 1.0,
};

export const SKYLINE = [
  { id: 'left_low', x: 4, width: 28, maxHeight: 36, growthEnd: 0.42 },
  { id: 'left_mid', x: 36, width: 34, maxHeight: 48, growthEnd: 0.58 },
  { id: 'left_tall', x: 74, width: 26, maxHeight: 62, growthEnd: 0.72 },
  { id: 'right_tall', x: 220, width: 30, maxHeight: 58, growthEnd: 0.70 },
  { id: 'right_mid', x: 254, width: 36, maxHeight: 46, growthEnd: 0.56 },
  { id: 'right_low', x: 294, width: 22, maxHeight: 32, growthEnd: 0.40 },
];

export const STARS = [
  { x: 28, y: 24, r: 1, phase: 0.2 },
  { x: 58, y: 44, r: 1, phase: 2.1 },
  { x: 93, y: 18, r: 1, phase: 1.5 },
  { x: 238, y: 25, r: 1, phase: 3.4 },
  { x: 276, y: 46, r: 1, phase: 5.0 },
  { x: 302, y: 20, r: 1, phase: 4.2 },
];

/**
 * Kinkaku-ji scene data.
 *
 * Data only: no DOM, Canvas, or Chrome API dependencies.
 */

export const CANVAS = {
  WIDTH: 320,
  HEIGHT: 180,
  GROUND_Y: 155,
};

export const PALETTE = {
  skyTop: '#25355f',
  skyMid: '#8aa6b8',
  skyBottom: '#e8c58a',
  cloud: 'rgba(255,244,214,0.56)',
  gold: '#d9a928',
  goldLight: '#ffe08a',
  goldDark: '#9d6e16',
  roof: '#18291f',
  roofLight: '#31503a',
  roofEdge: '#07130d',
  shadow: '#24160b',
  windowDark: '#241609',
  windowWarm: '#f4c15a',
  treeDark: '#102014',
  treeMid: '#1d3a24',
  treeLight: '#315c36',
  bank: '#4b3522',
  stone: '#7b775e',
  waterTop: '#263c54',
  water: '#18304a',
  waterDark: '#10243a',
  waterLine: '#5f8b9a',
  reflectionGold: 'rgba(226,174,54,0.42)',
  reflectionDark: 'rgba(14,35,31,0.38)',
};

export const PAVILION = {
  id: 'kinkakuji',
  x: 92,
  topY: 40,
  baseY: 132,
  growthEnd: 1.0,
};

export const TREES = [
  { x: 8, baseY: 137, crownW: 42, crownH: 42, growthEnd: 0.38 },
  { x: 48, baseY: 136, crownW: 38, crownH: 36, growthEnd: 0.48 },
  { x: 232, baseY: 137, crownW: 38, crownH: 36, growthEnd: 0.44 },
  { x: 270, baseY: 139, crownW: 44, crownH: 44, growthEnd: 0.58 },
];

export const STONES = [
  { x: 20, y: 139, w: 14, h: 4 },
  { x: 74, y: 138, w: 18, h: 5 },
  { x: 222, y: 138, w: 16, h: 4 },
  { x: 286, y: 141, w: 12, h: 3 },
];

export const RIPPLES = [
  { x: 18, y: 151, w: 38, phase: 0.1 },
  { x: 72, y: 163, w: 44, phase: 2.2 },
  { x: 138, y: 148, w: 46, phase: 1.4 },
  { x: 198, y: 160, w: 52, phase: 3.3 },
  { x: 262, y: 151, w: 36, phase: 4.7 },
];

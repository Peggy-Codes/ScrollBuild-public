/**
 * Pyramids and Sphinx scene data.
 *
 * Data only: no DOM, Canvas, or Chrome API dependencies.
 */

export const CANVAS = {
  WIDTH: 320,
  HEIGHT: 180,
  GROUND_Y: 155,
};

export const PALETTE = {
  skyTop: '#143c66',
  skyMid: '#e09a55',
  skyBottom: '#f2cf83',
  sun: '#ffe09a',
  sunGlow: 'rgba(255,210,125,0.28)',
  pyramidLight: '#d9b16f',
  pyramidMid: '#bc8e4e',
  pyramidDark: '#7e5a34',
  pyramidLine: '#e8c98b',
  sphinx: '#9f6330',
  sphinxLight: '#d09a58',
  sphinxDark: '#53301d',
  sandTop: '#d29a56',
  sand: '#b9773a',
  sandDark: '#7a4525',
  shadow: 'rgba(57,33,21,0.35)',
};

export const SUN = {
  x: 270,
  y: 34,
  radius: 13,
};

export const PYRAMIDS = [
  {
    id: 'khafre_back',
    apexX: 238,
    apexY: 62,
    baseX: 178,
    baseY: 141,
    width: 122,
    growthEnd: 0.68,
  },
  {
    id: 'khufu_main',
    apexX: 104,
    apexY: 42,
    baseX: 18,
    baseY: 145,
    width: 174,
    growthEnd: 0.88,
  },
];

export const SPHINX = {
  x: 198,
  baseY: 150,
  growthEnd: 0.72,
};

export const DUNES = [
  { x: -12, y: 133, w: 96, h: 10 },
  { x: 70, y: 130, w: 118, h: 12 },
  { x: 180, y: 135, w: 134, h: 10 },
];

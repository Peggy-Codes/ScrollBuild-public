/**
 * ビルデータ定義モジュール
 *
 * 設計指針:
 * - このファイルは「何を描くか」のデータのみを持つ（「どう描くか」は renderer.js）
 * - 将来 3D 表示に差し替える際は renderer.js だけ置き換えればよい
 * - 全データは純粋なオブジェクト（DOM・Canvas への依存なし）
 */

export const CANVAS = {
  WIDTH: 320,
  HEIGHT: 180,
  GROUND_Y: 155, // 地面の y 座標（建物はここから上に伸びる）
};

// ---------------------------------------------------------------------------
// 空の星
// ---------------------------------------------------------------------------

/** LCG で決定論的に生成した星の配列（毎回同じ配置） */
export const STARS = (() => {
  const stars = [];
  let seed = 0xDEADBEEF;
  const rand = () => {
    seed = Math.imul(seed ^ (seed >>> 13), seed | 0xBEEF) >>> 0;
    return seed / 0x100000000;
  };
  for (let i = 0; i < 60; i++) {
    stars.push({
      x: rand() * CANVAS.WIDTH,
      y: rand() * (CANVAS.GROUND_Y - 20),
      r: rand() < 0.15 ? 1.5 : 0.8,
      phase: rand() * Math.PI * 2, // 瞬きの位相オフセット
    });
  }
  return stars;
})();

// ---------------------------------------------------------------------------
// 月
// ---------------------------------------------------------------------------

export const MOON = {
  x: 272,
  y: 26,
  radius: 14,
};

// ---------------------------------------------------------------------------
// 建物定義
//
// 各フィールド:
//   x, width       : キャンバス上の左端座標と横幅 (px)
//   maxHeight      : スクロール 100% 時の建物の高さ (px)
//   growthEnd      : このスクロール率(0-1)で建物が完成する
//                    （小さい値 = 早く完成する）
//   wallColor      : 外壁の色
//   roofColor      : 屋上パラペットの色
//   windowLit      : 点灯ウィンドウの色
//   windowDark     : 消灯ウィンドウの色
//   hasSpire       : 頂部アンテナ/スパイアを描画するか
// ---------------------------------------------------------------------------

export const BUILDINGS = [
  {
    id: 0,
    x: 5,   width: 28,  maxHeight: 48,   growthEnd: 0.70,
    wallColor: '#3d3d5c', roofColor: '#2d2d4c',
    windowLit: '#ffd700', windowDark: '#16132a',
    hasSpire: false,
  },
  {
    id: 1,
    x: 35,  width: 38,  maxHeight: 78,   growthEnd: 0.83,
    wallColor: '#1a1a3a', roofColor: '#0f0f2a',
    windowLit: '#ff6b6b', windowDark: '#1a0505',
    hasSpire: false,
  },
  {
    id: 2,
    x: 75,  width: 54,  maxHeight: 142,  growthEnd: 1.00,
    wallColor: '#0f0f1f', roofColor: '#08080f',
    windowLit: '#00d4ff', windowDark: '#001a28',
    hasSpire: true, // 最も高いビル: アンテナあり
  },
  {
    id: 3,
    x: 131, width: 24,  maxHeight: 108,  growthEnd: 0.90,
    wallColor: '#2a2a4a', roofColor: '#1a1a3a',
    windowLit: '#ff9f43', windowDark: '#1a0e00',
    hasSpire: false,
  },
  {
    id: 4,
    x: 157, width: 50,  maxHeight: 126,  growthEnd: 0.97,
    wallColor: '#151528', roofColor: '#0a0a1e',
    windowLit: '#a29bfe', windowDark: '#08061a',
    hasSpire: false,
  },
  {
    id: 5,
    x: 209, width: 36,  maxHeight: 84,   growthEnd: 0.86,
    wallColor: '#1e1e38', roofColor: '#131328',
    windowLit: '#fd79a8', windowDark: '#1a0010',
    hasSpire: false,
  },
  {
    id: 6,
    x: 247, width: 34,  maxHeight: 58,   growthEnd: 0.76,
    wallColor: '#252542', roofColor: '#151532',
    windowLit: '#55efc4', windowDark: '#001a12',
    hasSpire: false,
  },
  {
    id: 7,
    x: 283, width: 34,  maxHeight: 42,   growthEnd: 0.68,
    wallColor: '#1a1a2e', roofColor: '#0f0f1e',
    windowLit: '#fdcb6e', windowDark: '#1a1000',
    hasSpire: false,
  },
];

// ---------------------------------------------------------------------------
// ウィンドウ点灯パターン
//
// (buildingId, 階数, 列) から点灯/消灯を決定論的に返す。
// ハッシュ関数なので毎回同じパターン、ランダムっぽい分布を持つ。
// ---------------------------------------------------------------------------

export function isWindowLit(buildingId, floorIndex, colIndex) {
  const n = buildingId * 1000 + floorIndex * 37 + colIndex * 13;
  return (Math.imul(n ^ (n >>> 5), 0x9e3779b9) >>> 0) % 100 > 30;
}

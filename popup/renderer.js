/**
 * 描画エンジン (CityRenderer)
 *
 * 設計指針:
 * - このクラスだけが Canvas/DOM に触れる
 * - データ(building-data.js)への依存はあるが、逆は不可
 * - 将来 3D(WebGL/Three.js)に置き換える際はこのクラスだけ差し替える
 * - render(scrollProgress, timestamp) という単一のインターフェイスで外部と接する
 */

import { CANVAS, STARS, MOON, BUILDINGS, isWindowLit } from './building-data.js';

// ウィンドウの寸法定数（ピクセル単位、Canvas 座標）
const FLOOR_H = 12;   // 1フロアの高さ
const WIN_W   = 5;    // ウィンドウの横幅
const WIN_H   = 6;    // ウィンドウの縦幅
const WIN_MRG = 4;    // 建物端からのマージン
const WIN_GAP = 4;    // ウィンドウ間の水平ギャップ

/** ビルの幅から 1 行あたりのウィンドウ数を計算 */
function calcWindowCols(width) {
  return Math.max(1, Math.floor((width - WIN_MRG * 2) / (WIN_W + WIN_GAP)));
}

/**
 * スクロール率からビルの現在高さを計算
 * growthEnd より大きければ maxHeight を返す（完成）
 */
function calcCurrentHeight(scrollProgress, building) {
  if (scrollProgress >= building.growthEnd) return building.maxHeight;
  const p = scrollProgress / building.growthEnd;
  return Math.floor(p * building.maxHeight);
}

export class CityRenderer {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;

    // 静的な空背景を offscreen canvas に一度だけ描画してキャッシュ
    this._skyCache = null;
    this._buildSkyCache();
  }

  /** グラデーション空を offscreen canvas にレンダリングしてキャッシュ */
  _buildSkyCache() {
    const oc = new OffscreenCanvas(CANVAS.WIDTH, CANVAS.GROUND_Y);
    const oc_ctx = oc.getContext('2d');

    const grad = oc_ctx.createLinearGradient(0, 0, 0, CANVAS.GROUND_Y);
    grad.addColorStop(0,   '#0d0221');
    grad.addColorStop(0.6, '#1a1a2e');
    grad.addColorStop(1,   '#16213e');
    oc_ctx.fillStyle = grad;
    oc_ctx.fillRect(0, 0, CANVAS.WIDTH, CANVAS.GROUND_Y);

    this._skyCache = oc;
  }

  // ---------------------------------------------------------------------------
  // 公開インターフェイス
  // ---------------------------------------------------------------------------

  /**
   * シーン全体を描画する
   * @param {number} scrollProgress - スクロール率 0.0〜1.0
   * @param {number} timestamp      - RAF タイムスタンプ (ms)
   */
  render(scrollProgress, timestamp = 0) {
    const { ctx } = this;

    // 空の背景（キャッシュから高速コピー）
    ctx.drawImage(this._skyCache, 0, 0);

    // 月・星・建物・地面の順で描画
    this._drawMoon(ctx, scrollProgress);
    this._drawStars(ctx, timestamp);
    this._drawBuildings(ctx, scrollProgress);
    this._drawGround(ctx);
  }

  // ---------------------------------------------------------------------------
  // 内部描画メソッド
  // ---------------------------------------------------------------------------

  _drawMoon(ctx, scrollProgress) {
    const { x, y, radius } = MOON;
    // 都市が育つにつれて光害で月が薄れる
    const alpha = Math.max(0.25, 1 - scrollProgress * 0.6);
    ctx.globalAlpha = alpha;

    // 月のぼんやりした光輪
    const glow = ctx.createRadialGradient(x, y, radius * 0.3, x, y, radius * 2.2);
    glow.addColorStop(0,   'rgba(247,215,148,0.25)');
    glow.addColorStop(1,   'rgba(247,215,148,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, radius * 2.2, 0, Math.PI * 2);
    ctx.fill();

    // 月本体
    ctx.fillStyle = '#f7d794';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    // クレーター
    ctx.fillStyle = '#e6c57a';
    ctx.beginPath();
    ctx.arc(x - 4, y + 2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 5, y - 4, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - 1, y - 6, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;
  }

  _drawStars(ctx, timestamp) {
    ctx.fillStyle = '#ffffff';
    for (const star of STARS) {
      // sin で緩やかな瞬き（各星の phase でずらす）
      const twinkle = 0.5 + 0.5 * Math.sin(timestamp * 0.0008 + star.phase);
      ctx.globalAlpha = star.r > 1 ? twinkle * 0.95 : twinkle * 0.65;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  _drawBuildings(ctx, scrollProgress) {
    for (const building of BUILDINGS) {
      const h = calcCurrentHeight(scrollProgress, building);
      if (h <= 0) continue;
      this._drawBuilding(ctx, building, h, scrollProgress);
    }
  }

  _drawBuilding(ctx, building, currentHeight, scrollProgress) {
    const { x, width, maxHeight, wallColor, roofColor,
            windowLit, windowDark, id, hasSpire } = building;
    const top = CANVAS.GROUND_Y - currentHeight;

    // 外壁
    ctx.fillStyle = wallColor;
    ctx.fillRect(x, top, width, currentHeight);

    // ウィンドウ（完成フロアのみ）
    const cols = calcWindowCols(width);
    const completedFloors = Math.floor(currentHeight / FLOOR_H);
    const totalWinW = cols * WIN_W + (cols - 1) * WIN_GAP;
    const winStartX = x + Math.floor((width - totalWinW) / 2);

    for (let floor = 0; floor < completedFloors; floor++) {
      // floor=0 が最下層、数が増えるほど上のフロア
      const floorTop = CANVAS.GROUND_Y - (floor + 1) * FLOOR_H;
      const winY = floorTop + Math.floor((FLOOR_H - WIN_H) / 2);

      for (let col = 0; col < cols; col++) {
        const winX = winStartX + col * (WIN_W + WIN_GAP);
        ctx.fillStyle = isWindowLit(id, floor, col) ? windowLit : windowDark;
        ctx.fillRect(winX, winY, WIN_W, WIN_H);
      }
    }

    // 屋上パラペット（壁よりやや暗い帯）
    ctx.fillStyle = roofColor;
    ctx.fillRect(x, top, width, 3);

    // アンテナ（hasSpire ビルがほぼ完成したとき）
    if (hasSpire) {
      const progress = scrollProgress >= building.growthEnd
        ? 1
        : scrollProgress / building.growthEnd;
      if (progress > 0.90) {
        const fadeIn = Math.min(1, (progress - 0.90) / 0.10);
        ctx.globalAlpha = fadeIn;
        this._drawSpire(ctx, x + Math.floor(width / 2), top);
        ctx.globalAlpha = 1;
      }
    }
  }

  _drawSpire(ctx, centerX, buildingTop) {
    const antennaH = 20;
    const baseY = buildingTop - 1;

    // アンテナ本体（2px 幅）
    ctx.fillStyle = '#8888aa';
    ctx.fillRect(centerX - 1, baseY - antennaH, 2, antennaH);

    // 先端の赤いビーコンランプ
    ctx.fillStyle = '#ff4444';
    ctx.fillRect(centerX - 1, baseY - antennaH, 2, 3);

    // 中間のブラケット
    ctx.fillStyle = '#7788aa';
    ctx.fillRect(centerX - 3, baseY - Math.floor(antennaH * 0.5), 6, 1);
  }

  _drawGround(ctx) {
    const { GROUND_Y, WIDTH, HEIGHT } = CANVAS;

    // 歩道（地面上段）
    ctx.fillStyle = '#252535';
    ctx.fillRect(0, GROUND_Y, WIDTH, 10);

    // 車道
    ctx.fillStyle = '#161622';
    ctx.fillRect(0, GROUND_Y + 10, WIDTH, HEIGHT - GROUND_Y - 10);

    // センターライン（破線）
    ctx.fillStyle = '#333348';
    const dashW = 18, dashH = 2, dashGap = 10;
    const lineY = GROUND_Y + 10 + Math.floor((HEIGHT - GROUND_Y - 10) / 2) - 1;
    for (let lx = 0; lx < WIDTH; lx += dashW + dashGap) {
      ctx.fillRect(lx, lineY, dashW, dashH);
    }

    // 縁石（歩道と車道の境界線）
    ctx.fillStyle = '#3a3a50';
    ctx.fillRect(0, GROUND_Y + 9, WIDTH, 2);

    // 街灯（建物のない隙間に配置）
    this._drawLampPost(ctx, 0,   GROUND_Y); // 左端
    this._drawLampPost(ctx, 318, GROUND_Y); // 右端
  }

  _drawLampPost(ctx, x, groundY) {
    // ポール
    ctx.fillStyle = '#3a3a5a';
    ctx.fillRect(x, groundY - 20, 2, 20);

    // アーム
    ctx.fillRect(x - 4, groundY - 20, 8, 2);

    // ランプ本体
    ctx.fillStyle = '#ffffc8';
    ctx.fillRect(x - 5, groundY - 22, 5, 3);

    // 光のぼんやり（小さな半透明の矩形で代用）
    ctx.fillStyle = 'rgba(255,255,180,0.12)';
    ctx.fillRect(x - 12, groundY - 28, 20, 14);
  }
}

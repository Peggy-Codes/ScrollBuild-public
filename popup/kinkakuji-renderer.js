import {
  CANVAS,
  PALETTE as C,
  PAVILION,
  TREES,
  STONES,
  RIPPLES,
} from './kinkakuji-data.js';

const { WIDTH, HEIGHT, GROUND_Y } = CANVAS;
const WATER_Y = 136;

function clamp01(v) {
  return Math.min(1, Math.max(0, v));
}

export class KinkakujiRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this._skyCache = null;
    this._buildSkyCache();
  }

  _buildSkyCache() {
    const oc = new OffscreenCanvas(WIDTH, GROUND_Y);
    const ctx = oc.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    grad.addColorStop(0, C.skyTop);
    grad.addColorStop(0.56, C.skyMid);
    grad.addColorStop(1, C.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WIDTH, GROUND_Y);

    ctx.fillStyle = C.cloud;
    ctx.fillRect(28, 28, 42, 4);
    ctx.fillRect(38, 24, 28, 4);
    ctx.fillRect(222, 36, 54, 4);
    ctx.fillRect(234, 32, 34, 4);

    this._skyCache = oc;
  }

  render(scrollProgress, timestamp = 0) {
    const p = clamp01(scrollProgress);
    const { ctx } = this;

    ctx.drawImage(this._skyCache, 0, 0);
    this._drawTrees(ctx, p);
    this._drawBank(ctx);
    this._drawPavilion(ctx, p);
    this._drawWater(ctx, p, timestamp);
  }

  _drawTrees(ctx, p) {
    for (const tree of TREES) {
      const reveal = clamp01(p / tree.growthEnd);
      const h = Math.floor(tree.crownH * reveal);
      if (h <= 0) continue;
      const y = tree.baseY - h;

      ctx.fillStyle = C.treeMid;
      ctx.fillRect(tree.x, y + 10, tree.crownW, Math.max(1, h - 10));
      ctx.fillRect(tree.x + 5, y + 3, tree.crownW - 10, Math.min(16, h));
      ctx.fillStyle = C.treeLight;
      if (h > 18) {
        ctx.fillRect(tree.x + 8, y + 9, 9, 4);
        ctx.fillRect(tree.x + tree.crownW - 18, y + 13, 8, 4);
      }
    }
  }

  _drawBank(ctx) {
    ctx.fillStyle = C.bank;
    ctx.fillRect(0, WATER_Y - 4, WIDTH, 8);
    ctx.fillStyle = C.stone;
    for (const stone of STONES) {
      ctx.fillRect(stone.x, stone.y, stone.w, stone.h);
    }
  }

  _drawPavilion(ctx, p) {
    const fullH = PAVILION.baseY - PAVILION.topY;
    const revealedH = Math.floor(fullH * clamp01(p / PAVILION.growthEnd));
    if (revealedH <= 0) return;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, PAVILION.baseY - revealedH, WIDTH, revealedH);
    ctx.clip();
    this._drawPavilionFull(ctx);
    ctx.restore();
  }

  _drawPavilionFull(ctx) {
    // Stone base and veranda.
    ctx.fillStyle = C.shadow;
    ctx.fillRect(91, 128, 138, 4);
    ctx.fillStyle = C.goldDark;
    ctx.fillRect(98, 124, 124, 5);

    // First floor.
    this._drawFloor(ctx, 104, 102, 112, 24, 8);
    this._drawRoof(ctx, 92, 96, 136, 11);

    // Second floor.
    this._drawFloor(ctx, 116, 76, 88, 22, 7);
    this._drawRoof(ctx, 104, 70, 112, 10);

    // Third floor.
    this._drawFloor(ctx, 130, 53, 60, 18, 6);
    this._drawRoof(ctx, 120, 46, 80, 10);

    // Phoenix silhouette sits on the top roof ridge.
    ctx.fillStyle = C.goldLight;
    ctx.fillRect(158, 38, 4, 7);
    ctx.fillRect(154, 40, 12, 2);
    ctx.fillRect(160, 35, 2, 3);
  }

  _drawFloor(ctx, x, y, w, h, postGap) {
    ctx.fillStyle = C.goldDark;
    ctx.fillRect(x - 2, y + h - 3, w + 4, 3);
    ctx.fillStyle = C.gold;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = C.goldLight;
    ctx.fillRect(x + 3, y + 3, w - 6, 3);

    ctx.fillStyle = C.windowDark;
    for (let px = x + 6; px < x + w - 5; px += postGap) {
      ctx.fillRect(px, y + 8, 3, h - 11);
    }

    ctx.fillStyle = C.windowWarm;
    ctx.fillRect(x + Math.floor(w / 2) - 6, y + 9, 12, h - 13);
  }

  _drawRoof(ctx, x, y, w, h) {
    ctx.fillStyle = C.roofEdge;
    ctx.fillRect(x - 6, y + h - 2, w + 12, 4);
    ctx.fillStyle = C.roof;
    ctx.fillRect(x, y + 4, w, h - 4);
    this._drawRoofSlope(ctx, x, y + 4, x + 20, y, C.roof);
    this._drawRoofSlope(ctx, x + w, y + 4, x + w - 20, y, C.roof);
    ctx.fillRect(x + 20, y, w - 40, 4);
    ctx.fillStyle = C.roofEdge;
    ctx.fillRect(x + 24, y - 1, w - 48, 2);
    ctx.fillStyle = C.roofLight;
    ctx.fillRect(x + 8, y + h - 5, w - 16, 2);
  }

  _drawRoofSlope(ctx, x1, y1, x2, y2, color) {
    const steps = Math.abs(x2 - x1);
    ctx.fillStyle = color;
    for (let i = 0; i <= steps; i++) {
      const t = steps === 0 ? 0 : i / steps;
      const x = Math.round(x1 + (x2 - x1) * t);
      const y = Math.round(y1 + (y2 - y1) * t);
      ctx.fillRect(x, y, 3, 4);
    }
  }

  _drawWater(ctx, p, timestamp) {
    const grad = ctx.createLinearGradient(0, WATER_Y, 0, HEIGHT);
    grad.addColorStop(0, C.waterTop);
    grad.addColorStop(1, C.waterDark);
    ctx.fillStyle = grad;
    ctx.fillRect(0, WATER_Y, WIDTH, HEIGHT - WATER_Y);

    this._drawReflection(ctx, p);

    for (const ripple of RIPPLES) {
      const wobble = Math.round(Math.sin(timestamp * 0.0012 + ripple.phase) * 2);
      ctx.fillStyle = C.waterLine;
      ctx.globalAlpha = 0.32;
      ctx.fillRect(ripple.x + wobble, ripple.y, ripple.w, 1);
      ctx.globalAlpha = 1;
    }
  }

  _drawReflection(ctx, p) {
    if (p <= 0) return;

    const alpha = p * 0.55;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = C.reflectionGold;
    ctx.fillRect(108, WATER_Y + 4, 104, 5);
    ctx.fillRect(121, WATER_Y + 13, 78, 4);
    ctx.fillRect(136, WATER_Y + 23, 48, 3);
    ctx.fillStyle = C.reflectionDark;
    ctx.fillRect(95, WATER_Y + 9, 130, 3);
    ctx.fillRect(106, WATER_Y + 20, 108, 2);
    ctx.globalAlpha = 1;
  }
}

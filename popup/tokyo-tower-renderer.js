import {
  CANVAS,
  PALETTE as C,
  TOWER,
  SKYLINE,
  STARS,
} from './tokyo-tower-data.js';

const { WIDTH, HEIGHT, GROUND_Y } = CANVAS;

function clamp01(v) {
  return Math.min(1, Math.max(0, v));
}

function calcCurrentHeight(scrollProgress, item) {
  if (scrollProgress >= item.growthEnd) return item.maxHeight;
  return Math.floor((scrollProgress / item.growthEnd) * item.maxHeight);
}

export class TokyoTowerRenderer {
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
    grad.addColorStop(0.52, C.skyMid);
    grad.addColorStop(1, C.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WIDTH, GROUND_Y);

    const glow = ctx.createRadialGradient(160, 118, 8, 160, 118, 92);
    glow.addColorStop(0, C.sunGlow);
    glow.addColorStop(1, 'rgba(255,171,94,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, WIDTH, GROUND_Y);

    this._skyCache = oc;
  }

  render(scrollProgress, timestamp = 0) {
    const p = clamp01(scrollProgress);
    const { ctx } = this;

    ctx.drawImage(this._skyCache, 0, 0);
    this._drawStars(ctx, timestamp);
    this._drawSkyline(ctx, p);
    this._drawTower(ctx, p);
    this._drawGround(ctx);
  }

  _drawStars(ctx, timestamp) {
    ctx.fillStyle = '#fff7d6';
    for (const star of STARS) {
      const twinkle = 0.45 + 0.55 * Math.sin(timestamp * 0.001 + star.phase);
      ctx.globalAlpha = 0.35 + twinkle * 0.45;
      ctx.fillRect(Math.round(star.x), Math.round(star.y), star.r + 1, star.r + 1);
    }
    ctx.globalAlpha = 1;
  }

  _drawSkyline(ctx, p) {
    for (const building of SKYLINE) {
      const h = calcCurrentHeight(p, building);
      if (h <= 0) continue;
      const top = GROUND_Y - h;

      ctx.fillStyle = C.building;
      ctx.fillRect(building.x, top, building.width, h);
      ctx.fillStyle = C.buildingDark;
      ctx.fillRect(building.x, top, 2, h);
      ctx.fillStyle = C.buildingLight;
      ctx.fillRect(building.x, top, building.width, 2);

      const cols = Math.max(1, Math.floor((building.width - 6) / 7));
      for (let y = top + 8; y < GROUND_Y - 4; y += 11) {
        for (let col = 0; col < cols; col++) {
          const x = building.x + 4 + col * 7;
          const lit = (building.id.length * 17 + y * 3 + col * 11) % 5 !== 0;
          ctx.fillStyle = lit ? C.windowLit : C.windowDim;
          ctx.fillRect(x, y, 3, 4);
        }
      }
    }
  }

  _drawTower(ctx, p) {
    const fullH = TOWER.baseY - TOWER.topY;
    const revealedH = Math.floor(fullH * clamp01(p / TOWER.growthEnd));
    if (revealedH <= 0) return;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, TOWER.baseY - revealedH, WIDTH, revealedH);
    ctx.clip();
    this._drawTowerFull(ctx);
    ctx.restore();
  }

  _drawTowerFull(ctx) {
    this._drawTowerGlow(ctx);

    // Rear shadow gives the red-and-white lattice a readable silhouette.
    this._drawSteppedLine(ctx, 112, 155, 147, 73, C.towerShadow, 6);
    this._drawSteppedLine(ctx, 208, 155, 173, 73, C.towerShadow, 6);
    this._drawSteppedLine(ctx, 143, 73, 155, 24, C.towerShadow, 4);
    this._drawSteppedLine(ctx, 177, 73, 165, 24, C.towerShadow, 4);

    this._drawLegBands(ctx);
    this._drawCrossBraces(ctx);
    this._drawDecks(ctx);
    this._drawSpire(ctx);
    this._drawFootings(ctx);
  }

  _drawTowerGlow(ctx) {
    ctx.fillStyle = 'rgba(255,100,72,0.10)';
    ctx.fillRect(103, 36, 114, 119);
    ctx.fillStyle = 'rgba(255,224,156,0.08)';
    ctx.fillRect(128, 10, 64, 82);
  }

  _drawLegBands(ctx) {
    const bands = [
      { y1: 155, y2: 130, color: C.towerRed },
      { y1: 130, y2: 108, color: C.towerWhite },
      { y1: 108, y2: 82, color: C.towerRed },
      { y1: 82, y2: 60, color: C.towerWhite },
      { y1: 60, y2: 34, color: C.towerRed },
      { y1: 34, y2: 20, color: C.towerWhite },
    ];

    for (const band of bands) {
      const leftBottom = this._edgeX('left', band.y1);
      const leftTop = this._edgeX('left', band.y2);
      const rightBottom = this._edgeX('right', band.y1);
      const rightTop = this._edgeX('right', band.y2);
      this._drawSteppedLine(ctx, leftBottom, band.y1, leftTop, band.y2, band.color, 4);
      this._drawSteppedLine(ctx, rightBottom, band.y1, rightTop, band.y2, band.color, 4);
      this._drawSteppedLine(ctx, 160, band.y1, 160, band.y2, band.color, 3);
    }
  }

  _edgeX(side, y) {
    if (y >= 73) {
      const t = (155 - y) / (155 - 73);
      return side === 'left'
        ? Math.round(112 + (147 - 112) * t)
        : Math.round(208 + (173 - 208) * t);
    }
    const t = (73 - y) / (73 - 20);
    return side === 'left'
      ? Math.round(143 + (155 - 143) * t)
      : Math.round(177 + (165 - 177) * t);
  }

  _drawCrossBraces(ctx) {
    for (const y of [137, 122, 101, 90, 64, 52]) {
      const lx = this._edgeX('left', y);
      const rx = this._edgeX('right', y);
      ctx.fillStyle = y % 2 === 0 ? C.towerWhite : C.towerRedLight;
      ctx.fillRect(lx, y, rx - lx, 2);
    }

    for (const [y1, y2] of [[148, 130], [128, 110], [106, 86], [79, 62], [58, 42]]) {
      this._drawSteppedLine(ctx, this._edgeX('left', y1), y1, 160, y2, C.towerRedLight, 2);
      this._drawSteppedLine(ctx, this._edgeX('right', y1), y1, 160, y2, C.towerRedLight, 2);
      this._drawSteppedLine(ctx, 160, y1, this._edgeX('left', y2), y2, C.towerWhite, 2);
      this._drawSteppedLine(ctx, 160, y1, this._edgeX('right', y2), y2, C.towerWhite, 2);
    }
  }

  _drawDecks(ctx) {
    // Main observation deck.
    ctx.fillStyle = C.towerRedDark;
    ctx.fillRect(125, 76, 70, 5);
    ctx.fillStyle = C.towerRed;
    ctx.fillRect(130, 66, 60, 11);
    ctx.fillStyle = C.towerWhite;
    ctx.fillRect(134, 69, 52, 3);
    ctx.fillStyle = C.deckWindow;
    for (let x = 138; x <= 178; x += 8) {
      ctx.fillRect(x, 72, 4, 3);
    }

    // Lower deck, the wide waist that makes the tower read at tiny size.
    ctx.fillStyle = C.towerRedDark;
    ctx.fillRect(118, 112, 84, 4);
    ctx.fillStyle = C.towerRed;
    ctx.fillRect(124, 103, 72, 10);
    ctx.fillStyle = C.towerWhite;
    ctx.fillRect(130, 106, 60, 3);

    // Small upper equipment room below the antenna.
    ctx.fillStyle = C.towerRed;
    ctx.fillRect(146, 41, 28, 8);
    ctx.fillStyle = C.towerWhite;
    ctx.fillRect(150, 44, 20, 2);
  }

  _drawSpire(ctx) {
    const segments = [
      { y1: 9, y2: 18, color: C.towerRed },
      { y1: 18, y2: 27, color: C.towerWhite },
      { y1: 27, y2: 41, color: C.towerRed },
    ];
    for (const seg of segments) {
      ctx.fillStyle = seg.color;
      ctx.fillRect(158, seg.y1, 4, seg.y2 - seg.y1);
    }
    ctx.fillStyle = C.towerRedLight;
    ctx.fillRect(159, 6, 2, 4);
    ctx.fillStyle = C.towerWhite;
    ctx.fillRect(154, 22, 12, 2);
  }

  _drawFootings(ctx) {
    ctx.fillStyle = C.towerRedDark;
    ctx.fillRect(101, 149, 34, 6);
    ctx.fillRect(185, 149, 34, 6);
    ctx.fillStyle = C.towerRed;
    ctx.fillRect(106, 144, 24, 5);
    ctx.fillRect(190, 144, 24, 5);
  }

  _drawSteppedLine(ctx, x1, y1, x2, y2, color, size = 2) {
    const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
    ctx.fillStyle = color;
    for (let i = 0; i <= steps; i += 2) {
      const t = steps === 0 ? 0 : i / steps;
      const x = Math.round(x1 + (x2 - x1) * t);
      const y = Math.round(y1 + (y2 - y1) * t);
      ctx.fillRect(x - Math.floor(size / 2), y - Math.floor(size / 2), size, size);
    }
  }

  _drawGround(ctx) {
    ctx.fillStyle = C.ground;
    ctx.fillRect(0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y);
    ctx.fillStyle = C.groundLine;
    ctx.fillRect(0, GROUND_Y, WIDTH, 2);
    for (let x = 0; x < WIDTH; x += 24) {
      ctx.fillRect(x, GROUND_Y + 14, 12, 2);
    }
  }
}

import {
  CANVAS,
  PALETTE as C,
  SUN,
  PYRAMIDS,
  SPHINX,
  DUNES,
} from './pyramids-data.js';

const { WIDTH, HEIGHT, GROUND_Y } = CANVAS;

function clamp01(v) {
  return Math.min(1, Math.max(0, v));
}

export class PyramidsRenderer {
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
    grad.addColorStop(0.62, C.skyMid);
    grad.addColorStop(1, C.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WIDTH, GROUND_Y);

    const glow = ctx.createRadialGradient(SUN.x, SUN.y, 3, SUN.x, SUN.y, 42);
    glow.addColorStop(0, C.sunGlow);
    glow.addColorStop(1, 'rgba(255,210,125,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, WIDTH, GROUND_Y);

    ctx.fillStyle = C.sun;
    ctx.beginPath();
    ctx.arc(SUN.x, SUN.y, SUN.radius, 0, Math.PI * 2);
    ctx.fill();

    this._skyCache = oc;
  }

  render(scrollProgress, _timestamp = 0) {
    const p = clamp01(scrollProgress);
    const { ctx } = this;

    ctx.drawImage(this._skyCache, 0, 0);
    this._drawDunes(ctx, p);
    this._drawPyramids(ctx, p);
    this._drawSphinx(ctx, p);
    this._drawSand(ctx);
  }

  _drawDunes(ctx, p) {
    const reveal = clamp01(p / 0.32);
    if (reveal <= 0) return;

    ctx.fillStyle = C.sandTop;
    for (const dune of DUNES) {
      const h = Math.floor(dune.h * reveal);
      ctx.fillRect(dune.x, dune.y + dune.h - h, dune.w, h);
    }
  }

  _drawPyramids(ctx, p) {
    for (const pyramid of PYRAMIDS) {
      const fullH = pyramid.baseY - pyramid.apexY;
      const revealH = Math.floor(fullH * clamp01(p / pyramid.growthEnd));
      if (revealH <= 0) continue;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, pyramid.baseY - revealH, WIDTH, revealH);
      ctx.clip();
      this._drawPyramidFull(ctx, pyramid);
      ctx.restore();
    }
  }

  _drawPyramidFull(ctx, pyramid) {
    const leftX = pyramid.baseX;
    const rightX = pyramid.baseX + pyramid.width;
    const centerX = pyramid.apexX;

    ctx.fillStyle = C.shadow;
    ctx.fillRect(leftX + 8, pyramid.baseY + 2, pyramid.width - 12, 5);

    // Left lit face.
    ctx.fillStyle = C.pyramidLight;
    ctx.beginPath();
    ctx.moveTo(centerX, pyramid.apexY);
    ctx.lineTo(leftX, pyramid.baseY);
    ctx.lineTo(centerX, pyramid.baseY);
    ctx.closePath();
    ctx.fill();

    // Right shadow face.
    ctx.fillStyle = C.pyramidMid;
    ctx.beginPath();
    ctx.moveTo(centerX, pyramid.apexY);
    ctx.lineTo(rightX, pyramid.baseY);
    ctx.lineTo(centerX, pyramid.baseY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = C.pyramidDark;
    ctx.fillRect(centerX - 1, pyramid.apexY + 5, 2, pyramid.baseY - pyramid.apexY - 5);

    this._drawPyramidCourses(ctx, pyramid);
  }

  _drawPyramidCourses(ctx, pyramid) {
    ctx.fillStyle = C.pyramidLine;
    for (let y = pyramid.apexY + 15; y < pyramid.baseY; y += 13) {
      const t = (y - pyramid.apexY) / (pyramid.baseY - pyramid.apexY);
      const halfW = Math.round((pyramid.width / 2) * t);
      const x = pyramid.apexX - halfW;
      ctx.fillRect(x + 4, y, halfW * 2 - 8, 1);
    }
  }

  _drawSphinx(ctx, p) {
    const reveal = clamp01(p / SPHINX.growthEnd);
    if (reveal <= 0) return;

    const fullH = 48;
    const revealH = Math.floor(fullH * reveal);
    const clipTop = SPHINX.baseY - revealH;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, clipTop, WIDTH, revealH);
    ctx.clip();
    this._drawSphinxFull(ctx);
    ctx.restore();
  }

  _drawSphinxFull(ctx) {
    const x = SPHINX.x;
    const y = SPHINX.baseY;

    ctx.fillStyle = C.shadow;
    ctx.fillRect(x - 7, y - 4, 104, 7);

    // Reclining body.
    ctx.fillStyle = C.sphinx;
    ctx.fillRect(x + 24, y - 25, 72, 18);
    ctx.fillRect(x + 16, y - 16, 86, 13);
    ctx.fillStyle = C.sphinxLight;
    ctx.fillRect(x + 30, y - 22, 54, 5);

    // Paws.
    ctx.fillStyle = C.sphinxDark;
    ctx.fillRect(x + 4, y - 8, 38, 7);
    ctx.fillRect(x + 50, y - 8, 38, 7);

    // Head and nemes-like headdress.
    ctx.fillStyle = C.sphinx;
    ctx.fillRect(x + 2, y - 40, 25, 29);
    ctx.fillStyle = C.sphinxDark;
    ctx.fillRect(x - 1, y - 37, 6, 24);
    ctx.fillRect(x + 25, y - 37, 6, 24);
    ctx.fillStyle = C.sphinxLight;
    ctx.fillRect(x + 8, y - 34, 12, 6);
    ctx.fillStyle = C.sphinxDark;
    ctx.fillRect(x + 12, y - 26, 4, 2);
  }

  _drawSand(ctx) {
    ctx.fillStyle = C.sand;
    ctx.fillRect(0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y);
    ctx.fillStyle = C.sandDark;
    ctx.fillRect(0, GROUND_Y, WIDTH, 2);
  }
}

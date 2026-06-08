/**
 * アイコン生成スクリプト
 * 実行: node scripts/create-icons.js
 *
 * 依存パッケージなし（Node.js 標準ライブラリのみ使用）
 * PNG を生成して assets/icons/ に保存する
 */

const fs   = require('fs');
const path = require('path');
const zlib = require('zlib');

// ---------------------------------------------------------------------------
// 最小限の PNG エンコーダ
// ---------------------------------------------------------------------------

function uint32BE(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n, 0);
  return b;
}

function crc32(buf) {
  let crc = 0xFFFFFFFF;
  for (const byte of buf) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) {
      crc = (crc & 1) ? (crc >>> 1) ^ 0xEDB88320 : crc >>> 1;
    }
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function pngChunk(type, data) {
  const typeBytes = Buffer.from(type, 'ascii');
  const crcIn = Buffer.concat([typeBytes, data]);
  return Buffer.concat([uint32BE(data.length), typeBytes, data, uint32BE(crc32(crcIn))]);
}

/**
 * RGBA ピクセル配列から PNG バッファを生成する
 * @param {number} w
 * @param {number} h
 * @param {Uint8Array} rgba - w*h*4 バイト (r,g,b,a の順)
 */
function encodePNG(w, h, rgba) {
  const sig  = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = pngChunk('IHDR', Buffer.concat([
    uint32BE(w), uint32BE(h), Buffer.from([8, 6, 0, 0, 0]) // 8-bit RGBA
  ]));

  const rawRows = [];
  for (let y = 0; y < h; y++) {
    rawRows.push(0); // フィルタ byte = None
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      rawRows.push(rgba[i], rgba[i+1], rgba[i+2], rgba[i+3]);
    }
  }
  const compressed = zlib.deflateSync(Buffer.from(rawRows), { level: 9 });
  const idat = pngChunk('IDAT', compressed);
  const iend = pngChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([sig, ihdr, idat, iend]);
}

// ---------------------------------------------------------------------------
// アイコン描画
// ---------------------------------------------------------------------------

function hexToRGBA(hex) {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0,2), 16),
    parseInt(h.slice(2,4), 16),
    parseInt(h.slice(4,6), 16),
    255,
  ];
}

function fillRect(rgba, canvasW, x, y, w, h, color) {
  for (let row = y; row < y + h; row++) {
    for (let col = x; col < x + w; col++) {
      if (row < 0 || col < 0) continue;
      const i = (row * canvasW + col) * 4;
      rgba[i]   = color[0];
      rgba[i+1] = color[1];
      rgba[i+2] = color[2];
      rgba[i+3] = color[3];
    }
  }
}

/**
 * ピクセルアート調のビルアイコンを 1×1 ピクセルグリッド(16単位)で定義し、
 * size×size にスケールして描画する
 */
function drawIcon(size) {
  const rgba = new Uint8Array(size * size * 4);
  const sc   = size / 16; // 1グリッド単位 = sc px
  const f    = (v) => Math.round(v * sc); // グリッド座標 → px

  const SKY   = hexToRGBA('#0d0221');
  const WALL1 = hexToRGBA('#0f0f1f'); // 中央の高いビル
  const WALL2 = hexToRGBA('#3d3d5c'); // 左のビル
  const WALL3 = hexToRGBA('#1a1a3a'); // 右のビル
  const WIN1  = hexToRGBA('#00d4ff');
  const WIN2  = hexToRGBA('#ffd700');
  const GROUND= hexToRGBA('#1e1e2e');

  // 空
  fillRect(rgba, size, 0, 0, size, size, SKY);

  // 地面
  fillRect(rgba, size, 0, f(14), size, size - f(14), GROUND);

  // 左ビル (グリッド x=0, w=4, top=7)
  fillRect(rgba, size, f(0), f(7), f(4), f(14)-f(7), WALL2);
  fillRect(rgba, size, f(1), f(8), f(2), f(2), WIN2);
  fillRect(rgba, size, f(1), f(11), f(2), f(2), WIN2);

  // 中央ビル (グリッド x=5, w=6, top=1)
  fillRect(rgba, size, f(5), f(1), f(6), f(14)-f(1), WALL1);
  if (size >= 48) {
    // ウィンドウ（48px以上は詳細に）
    for (let row = 0; row < 5; row++) {
      fillRect(rgba, size, f(5)+2, f(2)+row*f(2.2), f(2), f(1.2), WIN1);
      fillRect(rgba, size, f(8)+1, f(2)+row*f(2.2), f(2), f(1.2), WIN1);
    }
    // アンテナ
    fillRect(rgba, size, f(7)+1, f(0), f(1), f(1), hexToRGBA('#8888aa'));
  }

  // 右ビル (グリッド x=11, w=5, top=6)
  fillRect(rgba, size, f(11), f(6), f(5), f(14)-f(6), WALL3);
  fillRect(rgba, size, f(12), f(7), f(2), f(2), WIN2);
  fillRect(rgba, size, f(12), f(10), f(2), f(2), WIN1);

  // 星
  if (size >= 48) {
    fillRect(rgba, size, f(2),  f(2), 2, 2, [255,255,255,180]);
    fillRect(rgba, size, f(13), f(3), 2, 2, [255,255,220,160]);
  }

  return rgba;
}

// ---------------------------------------------------------------------------
// 出力
// ---------------------------------------------------------------------------

const outDir = path.join(__dirname, '..', 'assets', 'icons');
fs.mkdirSync(outDir, { recursive: true });

for (const size of [16, 48, 128]) {
  const rgba = drawIcon(size);
  const png  = encodePNG(size, size, rgba);
  const file = path.join(outDir, `icon${size}.png`);
  fs.writeFileSync(file, png);
  console.log(`✓  icon${size}.png (${png.length} bytes)`);
}

console.log('\nアイコン生成完了！');

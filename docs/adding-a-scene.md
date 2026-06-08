# シーン追加フォーマット

新しい建築物（シーン）を追加するための定型手順とテンプレート。
ScrollBuild は「スクロール率 0〜100% に連動してピクセルアートが下から成長する」体験を全シーン共通で提供する。新シーンもこの契約に従う。

---

## 共通の契約（すべてのシーンが守る）

| 項目 | 仕様 |
|---|---|
| キャンバス | `320 × 180 px`、地面ライン `GROUND_Y = 155` |
| 公開 I/F | `class XxxRenderer { constructor(canvas); render(scrollProgress, timestamp) }` のみ |
| 成長方向 | `scrollProgress`（0〜1）が増えると**下から**出現・完成する |
| データ/描画分離 | `*-data.js` はデータのみ（DOM・Canvas・Chrome API 依存ゼロ）。Canvas に触るのは `*-renderer.js` だけ |
| 制約 | バンドラー・外部 npm なし。ネイティブ ESM のまま |

シーンには3タイプある。新しい建築物を追加するときは、まず **A. city型** で成立するかを検討する。ただし city型は「夜のビル群に寄せる型」ではなく、**データ分離・成長契約・読みやすいピクセル構成を守るための型** として扱う。

- **city型（data-driven pixel scene）**: `city` を基準に、主役・背景・周辺要素・反復ディテールをデータで定義し、シーンごとの描画ロジックで描く。今後の標準フォーマット
- **手続き型（procedural）**: Canvas 2D で個別形状を直接描く
- **画像型（image-based）**: 完成済み透明 PNG を `drawImage` で描き、下から見せるマスクで成長させる

> 実在建築を 320×155px のピクセルアートに落とすと、細部を直接再現しても「その建物に見えない」ことがある。city型では、細密さより **シルエット・比率・色・反復パターン・象徴的な先端形状** を優先する。ただし、背景・地面・周辺要素まで city と同じにする必要はない。東京タワーなら公園や寺院屋根、港町なら水面、城なら石垣や松など、主役を支える文脈をシーンごとに変える。

---

## シーンの種類別テンプレート

### A. city型テンプレート（今後の標準）

向いているもの:
- 摩天楼、城郭、塔、寺院群、街並みなど、複数の矩形・段・屋根・スパイアで構成できる建築
- 「細部の写実」より「スクロールで育つ気持ちよさ」と「ピクセルアートとしてのまとまり」を優先したいシーン
- シーンごとに実装を増やしすぎず、追加・調整をデータ中心で進めたい場合

city型で固定するもの:
- `render(scrollProgress, timestamp)` の公開 I/F
- `*-data.js` と `*-renderer.js` の分離
- `scrollProgress` で下から出現する体験
- 320×180px / `GROUND_Y = 155`
- 主役が読めるシルエット・比率・色・象徴要素を優先すること

city型でも自由に変えてよいもの:
- 背景: 夜空、夕景、昼空、霧、水辺、山並みなど
- 地面: 道路、公園、参道、水面、石畳、丘、橋など
- 周辺要素: ビル群、木立、寺院屋根、低い町並み、看板、灯り、雲など
- 描画方法: 矩形の積み上げ、クリップ表示、段階表示、専用の斜線/屋根/格子描画など

向いていないもの:
- 有機的な彫刻、曲面、人物像、複雑な装飾密度が識別の中心になる建築
- 1つの完成絵としての忠実度が重要な建築。この場合は画像型を検討する

#### データ設計

`popup/<id>-data.js`

```js
export const CANVAS = {
  WIDTH: 320,
  HEIGHT: 180,
  GROUND_Y: 155,
};

export const PALETTE = {
  skyTop: '#0d0221',
  skyMid: '#1a1a2e',
  skyBottom: '#16213e',
  ground: '#252535',
  groundDark: '#161622',
  detail: '#3a3a50',
};

// 背景要素。city の STARS / MOON のように、静的または決定論的なデータにする。
export const BACKDROP = {
  moon: { x: 272, y: 26, radius: 14 },
  stars: [
    // { x, y, r, phase },
  ],
};

// 主役・周辺要素。下から grow する本体はこの配列にまとめる。
export const STRUCTURES = [
  {
    id: 'main_tower',
    x: 75,
    width: 54,
    maxHeight: 142,
    growthEnd: 1.00,
    wallColor: '#0f0f1f',
    roofColor: '#08080f',
    windowLit: '#00d4ff',
    windowDark: '#001a28',
    top: { type: 'spire', height: 20 },
    details: { type: 'windows' },
  },
];
```

#### 推奨フィールド

| フィールド | 意味 |
|---|---|
| `id` | 建築要素の識別子。実在建築では `"tokyo_tower"` のような名前にする |
| `x`, `width` | 320px キャンバス内の左端と横幅。隙間も含めて全体のシルエットを決める |
| `maxHeight` | 完成時の高さ。`GROUND_Y` から上に伸びる |
| `growthEnd` | 完成タイミング。複数要素で 0.2〜1.0 に分散させる |
| `wallColor`, `roofColor` | 本体色と上端色。小さい絵では色差が形の読みやすさになる |
| `windowLit`, `windowDark` | 反復ディテールの色。窓以外の格子・石目にも流用できる |
| `top` | その建築らしさを出す先端形状。`flat` / `spire` / `antenna` / `tieredRoof` など |
| `details` | 反復ディテール。`windows` / `ribs` / `arches` / `stripes` など |

#### シーン文脈の作り方

実在建築を追加するときは、主役だけでなく「何に囲まれているとその建築に見えるか」を先に決める。

| 主役 | city型で変えるべき周辺文脈の例 |
|---|---|
| 東京タワー | 公園の木立、寺院屋根、夕景、低い街並み。高層ビル窓を増やしすぎない |
| 城 | 石垣、堀、松、瓦屋根。夜景ビルの窓パターンを使わない |
| 灯台 | 海面、岩場、水平線、光線。街並みより余白を大きく取る |
| 寺院・神社 | 参道、鳥居、階段、木立、屋根の反復。ビル状の矩形を避ける |
| 橋 | 水面、対岸、橋脚、空の広さ。建物の高さ競争にしない |

#### 描画設計

`popup/<id>-renderer.js`

```js
import { CANVAS, PALETTE as P, BACKDROP, STRUCTURES } from './<id>-data.js';

function calcCurrentHeight(scrollProgress, structure) {
  if (scrollProgress >= structure.growthEnd) return structure.maxHeight;
  return Math.floor((scrollProgress / structure.growthEnd) * structure.maxHeight);
}

export class XxxRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this._skyCache = null;
    this._buildSkyCache();
  }

  _buildSkyCache() {
    const oc = new OffscreenCanvas(CANVAS.WIDTH, CANVAS.GROUND_Y);
    const ctx = oc.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, CANVAS.GROUND_Y);
    grad.addColorStop(0, P.skyTop);
    grad.addColorStop(0.6, P.skyMid);
    grad.addColorStop(1, P.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS.WIDTH, CANVAS.GROUND_Y);
    this._skyCache = oc;
  }

  render(scrollProgress, timestamp = 0) {
    const p = Math.min(1, Math.max(0, scrollProgress));
    const { ctx } = this;

    ctx.drawImage(this._skyCache, 0, 0);
    this._drawBackdrop(ctx, p, timestamp);
    this._drawStructures(ctx, p);
    this._drawGround(ctx);
  }

  _drawStructures(ctx, p) {
    for (const structure of STRUCTURES) {
      const h = calcCurrentHeight(p, structure);
      if (h <= 0) continue;
      this._drawStructure(ctx, structure, h, p);
    }
  }
}
```

#### city型の品質チェック

1. 100% 表示を 320×180 のまま見て、まずシルエットだけで成立しているか確認する
2. 実在建築では、識別要素を最低2つ入れる。例: 特徴的な塔の比率、屋根形状、スパイア、色、窓パターン
3. 周辺要素が既存シーンと似すぎていないか確認する。主役が変わるなら背景・地面・周辺文脈も変える
4. 反復ディテールは小さくしすぎない。1px ノイズより、2〜6px 単位の窓・リブ・帯のほうが読みやすい
5. `growthEnd` は全要素を同時完成させず、低い要素を早め、高い要素を遅めにする
6. 描画順は 背景 → 奥の要素 → 主役 → 手前の要素 → 地面 の順に考える
7. その建物に見えない場合は、細部を増やす前に `x` / `width` / `maxHeight` の比率と周辺文脈を調整する
8. それでも識別できない場合は、手続き型の専用描画か画像型へ切り替える

### B. 手続き型テンプレート

`popup/<id>-data.js`

```js
export const CANVAS = { WIDTH: 320, HEIGHT: 180, GROUND_Y: 155 };

export const COLORS = {
  // パレットをここに定義（DOM/Canvas/Chrome に依存しない純データ）
};

// 建物・要素の配置・寸法・growthEnd（0〜1 で完成タイミングを分散）
export const PARTS = [
  // { x, w, maxH, growthEnd },
];
```

`popup/<id>-renderer.js`

```js
import { CANVAS, COLORS as C, PARTS } from './<id>-data.js';
const { WIDTH, HEIGHT, GROUND_Y } = CANVAS;

export class XxxRenderer {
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
    // 毎フレーム変わらない空をここで一度だけ描く
    this._skyCache = oc;
  }

  render(scrollProgress, _timestamp = 0) {
    const { ctx } = this;
    ctx.drawImage(this._skyCache, 0, 0);
    const p = Math.min(1, Math.max(0, scrollProgress));
    // p に応じて各要素の高さを算出して下から描画
    // 地面（プラザ・水面など）を最後に描く
  }
}
```

### C. 画像型テンプレート

前提: 透明背景 PNG（1ドット=2px 推奨、不透明領域は下端を接地）。
`scripts/` の標準ライブラリだけで PNG の不透明 bbox を調べ、`SRC` に反映する。

`popup/<id>-data.js`

```js
export const CANVAS = { WIDTH: 320, HEIGHT: 180, GROUND_Y: 155 };

// このモジュール基準で解決（popup / dev-preview / content widget すべてで有効）
export const IMAGE_URL = new URL('../assets/<id>.png', import.meta.url).href;

// PNG 内の不透明領域（透明マージンを除いた範囲）
export const SRC = { x: 0, y: 0, w: 0, h: 0 };

// 描画先。下端が地面に乗る（y = GROUND_Y - DEST.h）。中央寄せ
export const DEST = { x: 0, w: 0, h: 0 };

export const COLORS = { /* 空・水などの背景色 */ };
```

`popup/<id>-renderer.js`

```js
import { CANVAS, IMAGE_URL, SRC, DEST, COLORS as C } from './<id>-data.js';
const { WIDTH, HEIGHT, GROUND_Y } = CANVAS;

export class XxxRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this._buildSkyCache();
    this.img = new Image();
    this.loaded = false;
    this.img.onload = () => { this.loaded = true; };
    this.img.src = IMAGE_URL;
  }

  render(scrollProgress, _t = 0) {
    const { ctx } = this;
    ctx.drawImage(this._skyCache, 0, 0);
    if (this.loaded) {
      const p = Math.min(1, Math.max(0, scrollProgress));
      const dh = Math.round(p * DEST.h);
      if (dh > 0) {
        const sh = Math.round((dh / DEST.h) * SRC.h);
        const sy = SRC.y + (SRC.h - sh);
        ctx.drawImage(this.img, SRC.x, sy, SRC.w, sh, DEST.x, GROUND_Y - dh, DEST.w, dh);
      }
    }
    // 地面（水面など）を最後に描く
  }
}
```

---

## 配線チェックリスト（新シーンを `<id>` で追加するとき）

1. **`popup/<id>-data.js`** を作成（上記テンプレート）
2. **`popup/<id>-renderer.js`** を作成（公開 I/F は `render(scrollProgress, timestamp)` のみ）
3. **`popup/popup.js`** — `import` と `SCENES` に追加
   ```js
   <id>: { Renderer: XxxRenderer, barColor: 'linear-gradient(90deg, #aaa 0%, #bbb 100%)' },
   ```
4. **`content/content.js`** — `SCENE_MODULES` と `SCENE_BAR_COLORS` に追加
   ```js
   <id>: { url: 'popup/<id>-renderer.js', cls: 'XxxRenderer' },
   ```
5. **`manifest.json`** — `web_accessible_resources` に `popup/<id>-renderer.js` と `popup/<id>-data.js` を追加
   - 画像型なら **`assets/<id>.png` も追加**（widget からの読み込みに必須）
6. **`options/options.html`** — `data-scene="<id>"` のカードを追加（`options.js` は `.scene-card` を自動収集するので JS 変更は不要）
7. **`options/options.css`** — カードのプレビュー（`<id>-sky` 等）を追加
8. **`dev-preview.html`** — `<select id="scene-select">` に `<option value="<id>">` を追加し、`SCENES` マップに import を追加
9. ブラウザ（`dev-preview.html`）→ Chrome 実機の順で確認

> 配線箇所は 8 ファイル。漏れやすいのは **manifest の web_accessible_resources**（widget で動かない原因No.1）と **dev-preview の import**。

---

## シーン一覧とステータス

| id | 名前 | 種類 | ステータス |
|---|---|---|---|
| `city` | Night City（夜の摩天楼） | city型 | 完成 |
| `tokyo_tower` | 東京タワー | city型 | 実機確認済み |
| `kinkakuji` | 金閣寺 | city型 | 実機確認済み |
| `pyramids` | ピラミッドとスフィンクス | city型 | 実機確認済み |

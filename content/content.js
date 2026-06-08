/**
 * コンテンツスクリプト（ESモジュール）
 *
 * 責務:
 * 1. スクロール率を検知して chrome.storage.local に書き込む
 * 2. ページ内にフローティングウィジェットを注入する
 *
 * 表示制御:
 *   widgetVisible: true  → ウィジェットを表示（拡張アイコンクリックで設定）
 *   widgetVisible: false → ウィジェットを非表示（× ボタンで設定）
 *   デフォルトは非表示。初回はアイコンをクリックすると出現する。
 *
 * ドラッグ実装:
 *   Shadow DOM 内の setPointerCapture は境界をまたいで動かないため、
 *   document レベルの mousemove/mouseup を使う。
 */

// ── スクロール検知 ────────────────────────────────────────────────────────────

const THROTTLE_MS = 50;
const MIN_DELTA   = 0.002;

let throttleTimer     = null;
let lastSavedProgress = -1;

function getScrollProgress() {
  const el = document.documentElement;
  const scrollable = el.scrollHeight - el.clientHeight;
  if (scrollable <= 0) return 0;
  return Math.min(1, Math.max(0, el.scrollTop / scrollable));
}

function saveProgress() {
  const p = getScrollProgress();
  if (lastSavedProgress >= 0 && Math.abs(p - lastSavedProgress) < MIN_DELTA) return;
  lastSavedProgress = p;
  chrome.storage.local.set({ scrollProgress: p });
}

function scheduleSave() {
  if (throttleTimer !== null) return;
  throttleTimer = setTimeout(() => { throttleTimer = null; saveProgress(); }, THROTTLE_MS);
}

window.addEventListener('scroll', scheduleSave, { passive: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden) saveProgress(); });
window.addEventListener('focus', saveProgress);
saveProgress();

// ── ウィジェット ──────────────────────────────────────────────────────────────

const WIDGET_CSS = `
  #w {
    position: fixed;
    z-index: 2147483647;
    width: 322px;
    background: #0d0221;
    font-family: 'Courier New', monospace;
    border: 1px solid #2a2a4a;
    border-radius: 4px;
    box-shadow: 0 4px 24px rgba(0,0,0,0.6);
    user-select: none;
  }
  #w.dragging { cursor: grabbing; }
  #hdr {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 5px 8px;
    background: #100a1e;
    border-bottom: 1px solid #2a2a4a;
    cursor: grab;
    border-radius: 3px 3px 0 0;
  }
  #w.dragging #hdr { cursor: grabbing; }
  #w.collapsed #hdr { border-bottom: none; border-radius: 3px; }
  .title { color: #ffd700; font-size: 10px; letter-spacing: 1.5px; font-weight: bold; }
  .right  { display: flex; align-items: center; gap: 6px; }
  #pct    { color: #7070a0; font-size: 11px; min-width: 32px; text-align: right; }
  #collapse-btn, #close-btn {
    background: none;
    border: 1px solid #2a2a4a;
    color: #7070a0;
    font-size: 11px;
    width: 18px; height: 18px;
    cursor: pointer;
    padding: 0;
    display: flex; align-items: center; justify-content: center;
    border-radius: 2px;
    font-family: monospace;
  }
  #collapse-btn:hover { color: #ffd700; border-color: #ffd700; }
  #close-btn:hover    { color: #ff6b6b; border-color: #ff6b6b; }
  #body {
    overflow: hidden;
    max-height: 190px;
    transition: max-height 0.2s ease-out;
  }
  #w.collapsed #body { max-height: 0; }
  canvas {
    display: block;
    width: 320px; height: 180px;
    image-rendering: pixelated;
    image-rendering: crisp-edges;
  }
  #bar  { height: 4px; background: #1a1a2e; }
  #fill {
    height: 100%; width: 0%;
    background: linear-gradient(90deg, #4a4e99 0%, #ffd700 100%);
    transition: width 0.12s ease-out;
    border-radius: 0 2px 2px 0;
  }
`;

const SCENE_MODULES = {
  city: { url: 'popup/renderer.js', cls: 'CityRenderer' },
  tokyo_tower: { url: 'popup/tokyo-tower-renderer.js', cls: 'TokyoTowerRenderer' },
  kinkakuji: { url: 'popup/kinkakuji-renderer.js', cls: 'KinkakujiRenderer' },
  pyramids: { url: 'popup/pyramids-renderer.js', cls: 'PyramidsRenderer' },
};

const SCENE_BAR_COLORS = {
  city: 'linear-gradient(90deg, #4a4e99 0%, #ffd700 100%)',
  tokyo_tower: 'linear-gradient(90deg, #e84a3a 0%, #f6ead2 50%, #e84a3a 100%)',
  kinkakuji: 'linear-gradient(90deg, #18304a 0%, #d9a928 58%, #ffe08a 100%)',
  pyramids: 'linear-gradient(90deg, #143c66 0%, #d9b16f 58%, #b9773a 100%)',
};

async function loadWidgetRenderer(sceneId, canvas) {
  const info = SCENE_MODULES[sceneId] ?? SCENE_MODULES.city;
  const mod  = await import(chrome.runtime.getURL(info.url));
  return new mod[info.cls](canvas);
}

async function initWidget() {
  if (document.getElementById('scrollbuild-host')) return;

  const stored    = await chrome.storage.local.get([
    'widgetX', 'widgetY', 'widgetCollapsed', 'widgetVisible', 'scrollProgress', 'selectedScene',
  ]);
  const vw        = window.innerWidth;
  const vh        = window.innerHeight;
  const initX     = Math.min(vw - 322, Math.max(0, stored.widgetX ?? vw - 342));
  const initY     = Math.min(vh - 30,  Math.max(0, stored.widgetY ?? vh - 240));
  const collapsed = stored.widgetCollapsed ?? false;
  const visible   = stored.widgetVisible   ?? false;
  const sceneId   = stored.selectedScene   ?? 'city';
  let progress    = stored.scrollProgress  ?? getScrollProgress();

  // Shadow DOM でホストページの CSS から隔離
  const host = document.createElement('div');
  host.id = 'scrollbuild-host';
  host.style.display = visible ? 'block' : 'none';
  document.body.appendChild(host);
  const shadow = host.attachShadow({ mode: 'open' });

  shadow.innerHTML = `
    <style>${WIDGET_CSS}</style>
    <div id="w" style="left:${initX}px;top:${initY}px"${collapsed ? ' class="collapsed"' : ''}>
      <div id="hdr">
        <span class="title">SCROLLBUILD</span>
        <div class="right">
          <span id="pct">0%</span>
          <button id="collapse-btn" title="${collapsed ? '展開' : '折りたたむ'}">${collapsed ? '+' : '−'}</button>
          <button id="close-btn" title="閉じる">×</button>
        </div>
      </div>
      <div id="body">
        <canvas width="320" height="180"></canvas>
        <div id="bar"><div id="fill"></div></div>
      </div>
    </div>
  `;

  const w           = shadow.getElementById('w');
  const hdr         = shadow.getElementById('hdr');
  const collapseBtn = shadow.getElementById('collapse-btn');
  const closeBtn    = shadow.getElementById('close-btn');
  const pct         = shadow.getElementById('pct');
  const fill        = shadow.getElementById('fill');
  const cvs         = shadow.querySelector('canvas');

  let renderer = await loadWidgetRenderer(sceneId, cvs);
  fill.style.background = SCENE_BAR_COLORS[sceneId] ?? SCENE_BAR_COLORS.city;

  // ── 進捗表示 ──
  function setProgress(p) {
    progress = p;
    const n = Math.round(p * 100);
    pct.textContent  = `${n}%`;
    fill.style.width = `${n}%`;
  }
  setProgress(progress);

  // ── ストレージ監視（進捗・表示切り替え・シーン切り替え） ──
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if ('scrollProgress' in changes) {
      setProgress(changes.scrollProgress.newValue ?? 0);
    }
    if ('widgetVisible' in changes) {
      host.style.display = changes.widgetVisible.newValue ? 'block' : 'none';
    }
    if ('selectedScene' in changes) {
      const newSceneId = changes.selectedScene.newValue ?? 'city';
      fill.style.background = SCENE_BAR_COLORS[newSceneId] ?? SCENE_BAR_COLORS.city;
      loadWidgetRenderer(newSceneId, cvs).then(r => { renderer = r; });
    }
  });

  // ── 折りたたみ ──
  collapseBtn.addEventListener('click', () => {
    const isCollapsed = w.classList.toggle('collapsed');
    collapseBtn.textContent = isCollapsed ? '+' : '−';
    collapseBtn.title       = isCollapsed ? '展開' : '折りたたむ';
    chrome.storage.local.set({ widgetCollapsed: isCollapsed });
  });

  // ── 閉じる ──
  closeBtn.addEventListener('click', () => {
    chrome.storage.local.set({ widgetVisible: false });
  });

  // ── ドラッグ ──
  // Shadow DOM をまたぐため mousemove / mouseup は document に登録する
  let dragging = false;
  let startX = 0, startY = 0, startLeft = 0, startTop = 0;

  hdr.addEventListener('mousedown', (e) => {
    if (e.target === collapseBtn || e.target === closeBtn) return;
    dragging  = true;
    startX    = e.clientX;
    startY    = e.clientY;
    startLeft = parseInt(w.style.left, 10);
    startTop  = parseInt(w.style.top,  10);
    w.classList.add('dragging');
    e.preventDefault();
  });

  document.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    const nx = Math.max(0, Math.min(window.innerWidth  - 322, startLeft + e.clientX - startX));
    const ny = Math.max(0, Math.min(window.innerHeight - 30,  startTop  + e.clientY - startY));
    w.style.left = `${nx}px`;
    w.style.top  = `${ny}px`;
  });

  document.addEventListener('mouseup', () => {
    if (!dragging) return;
    dragging = false;
    w.classList.remove('dragging');
    chrome.storage.local.set({
      widgetX: parseInt(w.style.left, 10),
      widgetY: parseInt(w.style.top,  10),
    });
  });

  // ── 描画ループ ──
  (function frame(ts) {
    renderer.render(progress, ts);
    requestAnimationFrame(frame);
  })(0);
}

initWidget();

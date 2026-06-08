import { CityRenderer }    from './renderer.js';
import { TokyoTowerRenderer } from './tokyo-tower-renderer.js';
import { KinkakujiRenderer } from './kinkakuji-renderer.js';
import { PyramidsRenderer } from './pyramids-renderer.js';

const SCENES = {
  city: {
    Renderer: CityRenderer,
    barColor: 'linear-gradient(90deg, #4a4e99 0%, #ffd700 100%)',
  },
  tokyo_tower: {
    Renderer: TokyoTowerRenderer,
    barColor: 'linear-gradient(90deg, #e84a3a 0%, #f6ead2 50%, #e84a3a 100%)',
  },
  kinkakuji: {
    Renderer: KinkakujiRenderer,
    barColor: 'linear-gradient(90deg, #18304a 0%, #d9a928 58%, #ffe08a 100%)',
  },
  pyramids: {
    Renderer: PyramidsRenderer,
    barColor: 'linear-gradient(90deg, #143c66 0%, #d9b16f 58%, #b9773a 100%)',
  },
};

const canvas       = document.getElementById('city-canvas');
const progressText = document.getElementById('progress-text');
const progressFill = document.getElementById('progress-fill');

let renderer = null;
let scrollProgress = 0;

function updateUI(progress) {
  scrollProgress = Math.min(1, Math.max(0, progress));
  const pct = Math.round(scrollProgress * 100);
  progressText.textContent = `${pct}%`;
  progressFill.style.width = `${pct}%`;
}

function applyScene(sceneId) {
  const scene = SCENES[sceneId] ?? SCENES.city;
  renderer = new scene.Renderer(canvas);
  progressFill.style.background = scene.barColor;
}

chrome.storage.local.get(['scrollProgress', 'selectedScene'], (data) => {
  applyScene(data.selectedScene ?? 'city');
  updateUI(data.scrollProgress ?? 0);
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if ('scrollProgress' in changes) {
    updateUI(changes.scrollProgress.newValue ?? 0);
  }
  if ('selectedScene' in changes) {
    applyScene(changes.selectedScene.newValue ?? 'city');
  }
});

function frame(timestamp) {
  if (renderer) renderer.render(scrollProgress, timestamp);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

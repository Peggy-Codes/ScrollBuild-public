const cards    = document.querySelectorAll('.scene-card');
const notice   = document.getElementById('save-notice');
let noticeTimer = null;

function normalizeScene(sceneId) {
  return [...cards].some((card) => card.dataset.scene === sceneId) ? sceneId : 'city';
}

function applySelection(sceneId) {
  const normalizedSceneId = normalizeScene(sceneId);
  for (const card of cards) {
    card.classList.toggle('selected', card.dataset.scene === normalizedSceneId);
  }
  return normalizedSceneId;
}

function showNotice() {
  notice.textContent = '✓ 保存しました';
  notice.classList.add('visible');
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => notice.classList.remove('visible'), 2000);
}

// Load saved selection on open
chrome.storage.local.get('selectedScene', (data) => {
  const sceneId = applySelection(data.selectedScene ?? 'city');
  if (sceneId !== data.selectedScene) {
    chrome.storage.local.set({ selectedScene: sceneId });
  }
});

// Handle card clicks
for (const card of cards) {
  card.addEventListener('click', () => {
    const sceneId = card.dataset.scene;
    applySelection(sceneId);
    chrome.storage.local.set({ selectedScene: sceneId }, showNotice);
  });
}

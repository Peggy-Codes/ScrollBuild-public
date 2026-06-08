/**
 * サービスワーカー
 *
 * 拡張アイコンのクリックでウィジェットを表示する。
 * ウィジェットの表示制御は chrome.storage.local の widgetVisible で行う。
 * コンテンツスクリプトが onChanged を監視して表示/非表示を切り替える。
 */

chrome.action.onClicked.addListener(() => {
  chrome.storage.local.set({ widgetVisible: true });
});

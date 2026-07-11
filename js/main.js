/* ============================================================
   main.js — アプリ初期化 & タブ制御
   ============================================================ */

'use strict';

/* ---------- タブ制御 ---------- */
const TABS = ['qr', 'pdf', 'img', 'text'];

function activateTab(tabId) {
  if (!TABS.includes(tabId)) tabId = 'qr';

  TABS.forEach((id) => {
    const btn   = document.getElementById(`tab-${id}`);
    const panel = document.getElementById(`panel-${id}`);
    const isActive = id === tabId;

    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', String(isActive));
    panel.classList.toggle('hidden', !isActive);
    panel.classList.toggle('active', isActive);
  });

  // URLハッシュ更新
  history.replaceState(null, '', `#${tabId}`);

  // タブ名をページタイトルに反映
  const NAMES = { qr: 'QRコード', pdf: 'PDF→JPEG', img: '画像変換', text: 'テキスト変換' };
  document.title = `${NAMES[tabId]} — ConvertBox`;
}

/* ---------- ハッシュルーティング ---------- */
function routeFromHash() {
  const hash = location.hash.replace('#', '').toLowerCase();
  activateTab(TABS.includes(hash) ? hash : 'qr');
}

/* ---------- キーボードショートカット ---------- */
function setupShortcuts() {
  document.addEventListener('keydown', (e) => {
    if (!e.altKey) return;
    const map = { '1': 'qr', '2': 'pdf', '3': 'img', '4': 'text' };
    if (map[e.key]) {
      e.preventDefault();
      activateTab(map[e.key]);
    }
  });
}

/* ---------- Service Worker登録 ---------- */
async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.register('./sw.js');
    console.log('[ConvertBox] Service Worker registered:', reg.scope);
  } catch (err) {
    // SW登録失敗は無視（機能に影響しない）
    console.warn('[ConvertBox] SW registration skipped:', err.message);
  }
}

/* ---------- PWAインストールバナー（任意） ---------- */
let deferredPrompt = null;
function setupInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    // 必要ならインストールボタンを表示する処理をここに追加
  });
}

/* ---------- アプリ起動 ---------- */
document.addEventListener('DOMContentLoaded', () => {
  // ハッシュルーティング
  routeFromHash();
  window.addEventListener('hashchange', routeFromHash);

  // タブボタンクリック
  TABS.forEach((id) => {
    const btn = document.getElementById(`tab-${id}`);
    if (btn) btn.addEventListener('click', () => activateTab(id));
  });

  // モジュール初期化
  if (window.QRModule)   QRModule.init();
  if (window.PDFModule)  PDFModule.init();
  if (window.ImgModule)  ImgModule.init();
  if (window.TextModule) TextModule.init();

  // キーボードショートカット
  setupShortcuts();

  // PWA
  registerServiceWorker();
  setupInstallPrompt();
});

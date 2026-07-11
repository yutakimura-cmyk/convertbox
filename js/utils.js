/* ============================================================
   utils.js — 共通ユーティリティ
   ============================================================ */

'use strict';

/* ---------- Toast通知 ---------- */
const TOAST_ICONS = {
  success: 'fa-circle-check',
  error:   'fa-circle-xmark',
  info:    'fa-circle-info',
  warn:    'fa-triangle-exclamation',
};

/**
 * Toast通知を表示
 * @param {string} message
 * @param {'success'|'error'|'info'|'warn'} type
 * @param {number} duration ms
 */
function showToast(message, type = 'info', duration = 3500) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.setAttribute('role', 'alert');
  toast.innerHTML = `
    <i class="fa-solid ${TOAST_ICONS[type]} toast-icon"></i>
    <span class="toast-msg">${sanitizeHTML(message)}</span>
  `;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('hiding');
    toast.addEventListener('animationend', () => toast.remove(), { once: true });
  }, duration);
}

/* ---------- ローディング ---------- */
function showLoading(text = '処理中…', progress = 0) {
  const overlay  = document.getElementById('loading-overlay');
  const loadText = document.getElementById('loading-text');
  const loadBar  = document.getElementById('loading-progress');
  if (!overlay) return;
  loadText.textContent = text;
  loadBar.style.width = `${progress}%`;
  overlay.classList.remove('hidden');
}
function updateLoading(text, progress) {
  const loadText = document.getElementById('loading-text');
  const loadBar  = document.getElementById('loading-progress');
  if (loadText && text !== undefined) loadText.textContent = text;
  if (loadBar  && progress !== undefined) loadBar.style.width = `${progress}%`;
}
function hideLoading() {
  const overlay = document.getElementById('loading-overlay');
  if (overlay) overlay.classList.add('hidden');
}

/* ---------- XSS対策 ---------- */
function sanitizeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ---------- ファイルサイズ表示 ---------- */
function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k     = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i     = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}

/* ---------- ファイルダウンロード ---------- */
function downloadDataURL(dataURL, filename) {
  const a = document.createElement('a');
  a.href     = dataURL;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  downloadDataURL(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/* ---------- Canvas → Blob ---------- */
function canvasToBlob(canvas, mimeType = 'image/jpeg', quality = 0.9) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/* ---------- DataURL → Blob ---------- */
function dataURLToBlob(dataURL) {
  const [header, data] = dataURL.split(',');
  const mime = header.match(/:(.*?);/)[1];
  const bin  = atob(data);
  const arr  = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

/* ---------- ZIPダウンロード ---------- */
async function downloadAsZip(files, zipName = 'convertbox.zip') {
  if (!window.JSZip) {
    showToast('JSZip が読み込まれていません', 'error');
    return;
  }
  showLoading('ZIPを作成中…', 10);
  const zip = new JSZip();
  files.forEach(({ name, data }) => zip.file(name, data));
  const content = await zip.generateAsync({ type: 'blob' }, (meta) => {
    updateLoading(`ZIPを作成中… ${meta.percent.toFixed(0)}%`, meta.percent);
  });
  hideLoading();
  saveAs(content, zipName);
  showToast(`${zipName} をダウンロードしました`, 'success');
}

/* ---------- ドロップゾーン初期化 ---------- */
function initDropzone(dropzoneId, inputId, onFiles) {
  const zone  = document.getElementById(dropzoneId);
  const input = document.getElementById(inputId);
  if (!zone || !input) return;

  // クリックで選択
  zone.addEventListener('click', () => input.click());
  zone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); }
  });

  // ファイル選択
  input.addEventListener('change', () => {
    if (input.files.length > 0) onFiles(Array.from(input.files));
    input.value = '';
  });

  // ドラッグ
  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.classList.add('dragover');
  });
  zone.addEventListener('dragleave', (e) => {
    if (!zone.contains(e.relatedTarget)) zone.classList.remove('dragover');
  });
  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('dragover');
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) onFiles(files);
  });
}

/* ---------- ファイル検証 ---------- */
function validateFile(file, options = {}) {
  const { maxBytes, accepts } = options;
  if (maxBytes && file.size > maxBytes) {
    showToast(`ファイルサイズが大きすぎます（最大: ${formatBytes(maxBytes)}）`, 'error');
    return false;
  }
  if (accepts && accepts.length > 0) {
    const ok = accepts.some((mime) => {
      if (mime.endsWith('/*')) return file.type.startsWith(mime.replace('/*', '/'));
      return file.type === mime || file.name.toLowerCase().endsWith(mime.replace('*', ''));
    });
    if (!ok) {
      showToast(`対応していないファイル形式です: ${file.name}`, 'error');
      return false;
    }
  }
  return true;
}

/* ---------- 拡張子取得 ---------- */
function mimeToExt(mime) {
  const map = {
    'image/jpeg': 'jpg',
    'image/png':  'png',
    'image/webp': 'webp',
    'image/gif':  'gif',
    'image/bmp':  'bmp',
  };
  return map[mime] || 'bin';
}

/* ---------- ファイル名（拡張子なし） ---------- */
function baseName(filename) {
  return filename.replace(/\.[^/.]+$/, '');
}

/* ---------- グローバルエラーハンドラー ---------- */
window.addEventListener('error', (e) => {
  console.error('[Global Error]', e.error || e.message);
  hideLoading();
  showToast('予期しないエラーが発生しました', 'error');
});
window.addEventListener('unhandledrejection', (e) => {
  console.error('[Unhandled Promise]', e.reason);
  hideLoading();
  showToast('処理中にエラーが発生しました', 'error');
});

/* ---------- エクスポート（グローバル） ---------- */
window.CB = window.CB || {};
Object.assign(window.CB, {
  showToast,
  showLoading,
  updateLoading,
  hideLoading,
  sanitizeHTML,
  formatBytes,
  downloadDataURL,
  downloadBlob,
  canvasToBlob,
  dataURLToBlob,
  downloadAsZip,
  initDropzone,
  validateFile,
  mimeToExt,
  baseName,
});

console.log('%c⚡ ConvertBox', 'color:#6366f1;font-size:18px;font-weight:bold;');
console.log('%c個人向け変換ツール — 完全クライアントサイド処理', 'color:#64748b;');

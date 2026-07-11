/* ============================================================
   pdf.js — PDF → JPEG 変換モジュール
   ============================================================ */

'use strict';

(function () {

  /* --- PDF.js workerSource --- */
  const PDFJS_CDN = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';

  /* --- 定数 --- */
  const MAX_FILE_SIZE = 200 * 1024 * 1024; // 200MB

  /* --- 状態 --- */
  let convertedPages = []; // { name, blob, url }

  /* --- 初期化 --- */
  function init() {
    if (!document.getElementById('pdf-dropzone')) return;

    // PDF.js worker設定
    if (window.pdfjsLib) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_CDN;
    }

    // ドロップゾーン
    CB.initDropzone('pdf-dropzone', 'pdf-input', handleFiles);

    // スライダー同期
    const qualitySlider = document.getElementById('pdf-quality');
    const qualityVal    = document.getElementById('pdf-quality-val');
    const scaleSlider   = document.getElementById('pdf-scale');
    const scaleVal      = document.getElementById('pdf-scale-val');
    qualitySlider.addEventListener('input', () => qualityVal.textContent = qualitySlider.value);
    scaleSlider.addEventListener('input',   () => scaleVal.textContent   = scaleSlider.value);

    // ボタン
    document.getElementById('pdf-download-all').addEventListener('click', downloadAll);
    document.getElementById('pdf-clear-btn').addEventListener('click', clearResults);
  }

  /* --- ファイル受付 --- */
  async function handleFiles(files) {
    const file = files[0];
    if (!file) return;

    if (!CB.validateFile(file, {
      maxBytes: MAX_FILE_SIZE,
      accepts: ['application/pdf', '.pdf'],
    })) return;

    clearResults();
    await convertPDF(file);
  }

  /* --- PDF変換メイン --- */
  async function convertPDF(file) {
    if (!window.pdfjsLib) {
      CB.showToast('PDF.js が読み込まれていません。ページを再読み込みしてください', 'error');
      return;
    }

    const quality    = parseInt(document.getElementById('pdf-quality').value, 10) / 100;
    const scale      = parseFloat(document.getElementById('pdf-scale').value);
    const pageRange  = document.getElementById('pdf-page-range').value.trim();

    CB.showLoading('PDFを読み込み中…', 5);

    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc      = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const totalPages  = pdfDoc.numPages;

      // ページ範囲解析
      const pageNums = parsePageRange(pageRange, totalPages);
      if (pageNums.length === 0) {
        CB.hideLoading();
        CB.showToast('有効なページ範囲を入力してください', 'warn');
        return;
      }

      CB.updateLoading(`0 / ${pageNums.length} ページ変換中…`, 10);

      convertedPages = [];

      for (let i = 0; i < pageNums.length; i++) {
        const pageNum = pageNums[i];
        const page    = await pdfDoc.getPage(pageNum);

        const viewport = page.getViewport({ scale });
        const canvas   = document.createElement('canvas');
        canvas.width   = viewport.width;
        canvas.height  = viewport.height;
        const ctx      = canvas.getContext('2d');

        await page.render({ canvasContext: ctx, viewport }).promise;

        const blob = await CB.canvasToBlob(canvas, 'image/jpeg', quality);
        const url  = URL.createObjectURL(blob);
        const name = `${CB.baseName(file.name)}_page${String(pageNum).padStart(3, '0')}.jpg`;

        convertedPages.push({ name, blob, url });

        const pct = 10 + Math.round(((i + 1) / pageNums.length) * 85);
        CB.updateLoading(`${i + 1} / ${pageNums.length} ページ変換中…`, pct);
      }

      CB.hideLoading();
      renderResults(file.name, pageNums.length);
      CB.showToast(`${pageNums.length} ページを変換しました`, 'success');

    } catch (err) {
      CB.hideLoading();
      console.error('[PDF] convert error:', err);
      if (err.name === 'PasswordException') {
        CB.showToast('パスワード付きPDFには対応していません', 'error');
      } else {
        CB.showToast('PDF変換に失敗しました: ' + (err.message || '不明なエラー'), 'error');
      }
    }
  }

  /* --- ページ範囲パース --- */
  function parsePageRange(rangeStr, total) {
    if (!rangeStr) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    const pages = new Set();
    const parts = rangeStr.split(',');
    for (const part of parts) {
      const trimmed = part.trim();
      if (/^\d+$/.test(trimmed)) {
        const n = parseInt(trimmed, 10);
        if (n >= 1 && n <= total) pages.add(n);
      } else if (/^\d+-\d+$/.test(trimmed)) {
        const [a, b] = trimmed.split('-').map(Number);
        const from = Math.max(1, Math.min(a, b));
        const to   = Math.min(total, Math.max(a, b));
        for (let i = from; i <= to; i++) pages.add(i);
      }
    }
    return [...pages].sort((a, b) => a - b);
  }

  /* --- 結果レンダリング --- */
  function renderResults(filename, count) {
    const results   = document.getElementById('pdf-results');
    const countEl   = document.getElementById('pdf-result-count');
    const grid      = document.getElementById('pdf-preview-grid');

    countEl.textContent = `${count} ページを変換完了 — ${CB.baseName(filename)}`;
    grid.innerHTML = '';

    convertedPages.forEach(({ name, url }) => {
      const item = document.createElement('div');
      item.className = 'preview-item';
      item.innerHTML = `
        <img src="${url}" alt="${CB.sanitizeHTML(name)}" loading="lazy" />
        <div class="preview-item-info">
          <p class="preview-item-name" title="${CB.sanitizeHTML(name)}">${CB.sanitizeHTML(name)}</p>
          <button class="preview-item-dl" data-name="${CB.sanitizeHTML(name)}" data-url="${url}">
            <i class="fa-solid fa-download"></i> ダウンロード
          </button>
        </div>
      `;
      grid.appendChild(item);
    });

    // 個別DLボタン
    grid.querySelectorAll('.preview-item-dl').forEach((btn) => {
      btn.addEventListener('click', () => {
        CB.downloadDataURL(btn.dataset.url, btn.dataset.name);
      });
    });

    results.classList.remove('hidden');
  }

  /* --- 全ページZIP --- */
  async function downloadAll() {
    if (convertedPages.length === 0) { CB.showToast('変換済みページがありません', 'warn'); return; }
    const files = convertedPages.map(({ name, blob }) => ({ name, data: blob }));
    await CB.downloadAsZip(files, 'pdf_pages.zip');
  }

  /* --- クリア --- */
  function clearResults() {
    // ObjectURL解放
    convertedPages.forEach(({ url }) => URL.revokeObjectURL(url));
    convertedPages = [];
    const results = document.getElementById('pdf-results');
    const grid    = document.getElementById('pdf-preview-grid');
    if (grid)    grid.innerHTML = '';
    if (results) results.classList.add('hidden');
    const input   = document.getElementById('pdf-page-range');
    if (input)   input.value = '';
  }

  /* --- 公開 --- */
  window.PDFModule = { init };

})();

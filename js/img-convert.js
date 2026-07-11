/* ============================================================
   img-convert.js — 画像フォーマット変換モジュール
   ============================================================ */

'use strict';

(function () {

  const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB per file
  const MAX_FILES     = 50;

  /* --- 状態 --- */
  let pendingFiles    = []; // 変換待ちFile[]
  let convertedItems  = []; // { name, blob, url }

  /* --- 初期化 --- */
  function init() {
    if (!document.getElementById('img-dropzone')) return;

    CB.initDropzone('img-dropzone', 'img-input', handleFiles);

    // スライダー同期
    const qSlider = document.getElementById('img-quality');
    const qVal    = document.getElementById('img-quality-val');
    qSlider.addEventListener('input', () => qVal.textContent = qSlider.value);

    // ボタン
    document.getElementById('img-convert-btn').addEventListener('click', convertAll);
    document.getElementById('img-download-all').addEventListener('click', downloadAll);
    document.getElementById('img-clear-btn').addEventListener('click', clearResults);
  }

  /* --- ファイル受付 --- */
  function handleFiles(files) {
    const validFiles = [];
    let skipped = 0;

    if (files.length > MAX_FILES) {
      CB.showToast(`一度に処理できるファイル数は${MAX_FILES}個までです（${files.length}個のうち${MAX_FILES}個を処理）`, 'warn');
      files = files.slice(0, MAX_FILES);
    }

    for (const f of files) {
      if (!CB.validateFile(f, {
        maxBytes: MAX_FILE_SIZE,
        accepts:  ['image/*'],
      })) { skipped++; continue; }
      validFiles.push(f);
    }

    if (validFiles.length === 0) return;

    pendingFiles = validFiles;
    clearResults();

    CB.showToast(`${validFiles.length} 個のファイルを読み込みました。「一括変換」ボタンで変換開始`, 'info');

    // ドロップゾーンのラベル更新
    const zone = document.getElementById('img-dropzone');
    const title = zone.querySelector('.dropzone-title');
    if (title) title.textContent = `${validFiles.length} ファイルを選択中`;
  }

  /* --- 一括変換 --- */
  async function convertAll() {
    if (pendingFiles.length === 0) {
      CB.showToast('まずファイルを選択してください', 'warn');
      return;
    }

    const mimeType = document.getElementById('img-format').value;
    const quality  = parseInt(document.getElementById('img-quality').value, 10) / 100;
    const maxWidth = parseInt(document.getElementById('img-max-width').value, 10) || 0;
    const ext      = CB.mimeToExt(mimeType);

    clearResults();
    CB.showLoading('画像を変換中…', 5);

    convertedItems = [];

    try {
      for (let i = 0; i < pendingFiles.length; i++) {
        const file = pendingFiles[i];
        CB.updateLoading(
          `${i + 1} / ${pendingFiles.length}: ${file.name}`,
          5 + Math.round(((i + 1) / pendingFiles.length) * 90)
        );

        const blob = await convertImage(file, mimeType, quality, maxWidth);
        const url  = URL.createObjectURL(blob);
        const name = `${CB.baseName(file.name)}.${ext}`;
        convertedItems.push({ name, blob, url, originalName: file.name });
      }

      CB.hideLoading();
      renderResults();
      CB.showToast(`${convertedItems.length} 枚の画像を変換しました`, 'success');

    } catch (err) {
      CB.hideLoading();
      console.error('[IMG] convert error:', err);
      CB.showToast('画像変換中にエラーが発生しました: ' + (err.message || '不明なエラー'), 'error');
    }
  }

  /* --- 単一画像変換 --- */
  function convertImage(file, mimeType, quality, maxWidth) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const objectURL = URL.createObjectURL(file);

      img.onload = () => {
        URL.revokeObjectURL(objectURL);

        let { width, height } = img;
        if (maxWidth > 0 && width > maxWidth) {
          height = Math.round((maxWidth / width) * height);
          width  = maxWidth;
        }

        const canvas   = document.createElement('canvas');
        canvas.width   = width;
        canvas.height  = height;
        const ctx      = canvas.getContext('2d');

        // PNG/WebPの場合は透明背景を保持、JPEGは白背景
        if (mimeType === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);
        }

        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error('変換に失敗しました'));
        }, mimeType, quality);
      };

      img.onerror = () => {
        URL.revokeObjectURL(objectURL);
        reject(new Error(`画像の読み込みに失敗: ${file.name}`));
      };

      img.src = objectURL;
    });
  }

  /* --- 結果レンダリング --- */
  function renderResults() {
    const results   = document.getElementById('img-results');
    const countEl   = document.getElementById('img-result-count');
    const grid      = document.getElementById('img-preview-grid');

    countEl.textContent = `${convertedItems.length} 枚を変換完了`;
    grid.innerHTML = '';

    convertedItems.forEach(({ name, url }) => {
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

    // 個別DL
    grid.querySelectorAll('.preview-item-dl').forEach((btn) => {
      btn.addEventListener('click', () => CB.downloadDataURL(btn.dataset.url, btn.dataset.name));
    });

    results.classList.remove('hidden');
  }

  /* --- ZIP一括ダウンロード --- */
  async function downloadAll() {
    if (convertedItems.length === 0) { CB.showToast('変換済み画像がありません', 'warn'); return; }
    const files = convertedItems.map(({ name, blob }) => ({ name, data: blob }));
    await CB.downloadAsZip(files, 'images_converted.zip');
  }

  /* --- クリア --- */
  function clearResults() {
    convertedItems.forEach(({ url }) => URL.revokeObjectURL(url));
    convertedItems = [];
    const results = document.getElementById('img-results');
    const grid    = document.getElementById('img-preview-grid');
    if (grid)    grid.innerHTML = '';
    if (results) results.classList.add('hidden');
  }

  /* --- 公開 --- */
  window.ImgModule = { init };

})();

/* ============================================================
   qr.js — URL → QRコード変換モジュール
   qrcode-generator@1.4.4 (ブラウザ対応) を使用
   ============================================================ */

'use strict';

(function () {

  /* --- 状態 --- */
  let debounceTimer = null;
  let lastQRData    = null; // SVG文字列保持用

  /* --- 初期化 --- */
  function init() {
    if (!document.getElementById('qr-url')) return;

    // スライダー同期
    const sizeInput   = document.getElementById('qr-size');
    const sizeVal     = document.getElementById('qr-size-val');
    const marginInput = document.getElementById('qr-margin');
    const marginVal   = document.getElementById('qr-margin-val');

    sizeInput.addEventListener('input', () => {
      sizeVal.textContent = sizeInput.value;
      debouncedGenerate();
    });
    marginInput.addEventListener('input', () => {
      marginVal.textContent = marginInput.value;
      debouncedGenerate();
    });

    // リアルタイム生成
    document.getElementById('qr-url').addEventListener('input', debouncedGenerate);
    document.getElementById('qr-ecl').addEventListener('change', debouncedGenerate);
    document.getElementById('qr-color-dark').addEventListener('input', debouncedGenerate);
    document.getElementById('qr-color-light').addEventListener('input', debouncedGenerate);

    // ボタン
    document.getElementById('qr-generate-btn').addEventListener('click', generateQR);
    document.getElementById('qr-clear-btn').addEventListener('click', clearQR);
    document.getElementById('qr-download-png').addEventListener('click', downloadPNG);
    document.getElementById('qr-download-svg').addEventListener('click', downloadSVG);
    document.getElementById('qr-copy-btn').addEventListener('click', copyToClipboard);
  }

  /* --- デバウンス生成 --- */
  function debouncedGenerate() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(generateQR, 400);
  }

  /* --- ECLマッピング --- */
  function eclToTypeNumber(ecl) {
    // qrcode-generator の errorCorrectionLevel は 'L','M','Q','H'
    return ecl || 'M';
  }

  /* --- QRコード生成 (qrcode-generator 使用) --- */
  function generateQR() {
    const text = document.getElementById('qr-url').value.trim();
    if (!text) { clearQR(); return; }

    const size      = parseInt(document.getElementById('qr-size').value, 10);
    const ecl       = document.getElementById('qr-ecl').value;
    const darkColor = document.getElementById('qr-color-dark').value;
    const lightColor= document.getElementById('qr-color-light').value;
    const margin    = parseInt(document.getElementById('qr-margin').value, 10);

    try {
      // qrcode-generator で生成 (typeNumber=0 で自動選択)
      const qr = qrcode(0, eclToTypeNumber(ecl));
      qr.addData(text);
      qr.make();

      // Canvas に描画
      drawQRToCanvas(qr, size, margin, darkColor, lightColor);

      // SVG文字列を保持（ダウンロード用）
      lastQRData = buildSVG(qr, size, margin, darkColor, lightColor);

      // 表示切り替え
      document.getElementById('qr-canvas').classList.remove('hidden');
      document.getElementById('qr-placeholder').classList.add('hidden');
      document.getElementById('qr-actions').classList.remove('hidden');

    } catch (err) {
      console.error('[QR] generate error:', err);
      CB.showToast('QRコードの生成に失敗しました: ' + err.message, 'error');
    }
  }

  /* --- Canvas 描画 --- */
  function drawQRToCanvas(qr, size, margin, darkColor, lightColor) {
    const canvas  = document.getElementById('qr-canvas');
    const modules = qr.getModuleCount();
    const cellSize= (size - margin * 2 * 2) / modules; // マージンをピクセルで計算
    const canvasSize = size;

    canvas.width  = canvasSize;
    canvas.height = canvasSize;

    const ctx = canvas.getContext('2d');

    // 背景
    ctx.fillStyle = lightColor;
    ctx.fillRect(0, 0, canvasSize, canvasSize);

    // モジュール描画
    const marginPx = margin * cellSize;
    ctx.fillStyle = darkColor;

    for (let row = 0; row < modules; row++) {
      for (let col = 0; col < modules; col++) {
        if (qr.isDark(row, col)) {
          const x = marginPx + col * cellSize;
          const y = marginPx + row * cellSize;
          ctx.fillRect(
            Math.floor(x),
            Math.floor(y),
            Math.ceil(cellSize),
            Math.ceil(cellSize)
          );
        }
      }
    }
  }

  /* --- SVG 生成 --- */
  function buildSVG(qr, size, margin, darkColor, lightColor) {
    const modules  = qr.getModuleCount();
    const cellSize = (size - margin * 2 * 2) / modules;
    const marginPx = margin * cellSize;

    let rects = '';
    for (let row = 0; row < modules; row++) {
      for (let col = 0; col < modules; col++) {
        if (qr.isDark(row, col)) {
          const x = marginPx + col * cellSize;
          const y = marginPx + row * cellSize;
          rects += `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${cellSize.toFixed(2)}" height="${cellSize.toFixed(2)}" fill="${darkColor}"/>`;
        }
      }
    }

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" fill="${lightColor}"/>
  ${rects}
</svg>`;
  }

  /* --- クリア --- */
  function clearQR() {
    document.getElementById('qr-url').value = '';
    document.getElementById('qr-canvas').classList.add('hidden');
    document.getElementById('qr-placeholder').classList.remove('hidden');
    document.getElementById('qr-actions').classList.add('hidden');
    lastQRData = null;
  }

  /* --- PNG保存 --- */
  function downloadPNG() {
    const canvas = document.getElementById('qr-canvas');
    if (canvas.classList.contains('hidden')) {
      CB.showToast('先にQRコードを生成してください', 'warn');
      return;
    }
    const text = document.getElementById('qr-url').value.trim() || 'qrcode';
    const safe = text.replace(/[^a-zA-Z0-9ぁ-んァ-ヶ一-龠]/g, '_').slice(0, 40);
    CB.downloadDataURL(canvas.toDataURL('image/png'), `${safe}_qr.png`);
    CB.showToast('PNGを保存しました', 'success');
  }

  /* --- SVG保存 --- */
  function downloadSVG() {
    if (!lastQRData) {
      CB.showToast('先にQRコードを生成してください', 'warn');
      return;
    }
    const text = document.getElementById('qr-url').value.trim() || 'qrcode';
    const safe = text.replace(/[^a-zA-Z0-9ぁ-んァ-ヶ一-龠]/g, '_').slice(0, 40);
    const blob = new Blob([lastQRData], { type: 'image/svg+xml' });
    CB.downloadBlob(blob, `${safe}_qr.svg`);
    CB.showToast('SVGを保存しました', 'success');
  }

  /* --- クリップボードコピー --- */
  async function copyToClipboard() {
    const canvas = document.getElementById('qr-canvas');
    if (canvas.classList.contains('hidden')) {
      CB.showToast('先にQRコードを生成してください', 'warn');
      return;
    }
    try {
      canvas.toBlob(async (blob) => {
        try {
          await navigator.clipboard.write([
            new ClipboardItem({ 'image/png': blob }),
          ]);
          CB.showToast('クリップボードにコピーしました', 'success');
        } catch {
          // フォールバック: URLをテキストとしてコピー
          try {
            const url = document.getElementById('qr-url').value.trim();
            await navigator.clipboard.writeText(url);
            CB.showToast('URLをテキストとしてコピーしました', 'info');
          } catch {
            CB.showToast('コピーに失敗しました', 'error');
          }
        }
      }, 'image/png');
    } catch (err) {
      CB.showToast('コピーに失敗しました: ' + err.message, 'error');
    }
  }

  /* --- 公開 --- */
  window.QRModule = { init };

})();

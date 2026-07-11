/* ============================================================
   text-convert.js — テキスト変換モジュール
   ============================================================ */

'use strict';

(function () {

  /* --- 状態 --- */
  let currentType = 'uppercase';

  /* --- 変換定義 --- */
  const CONVERTERS = {
    uppercase:  (t) => ({ text: t.toUpperCase() }),
    lowercase:  (t) => ({ text: t.toLowerCase() }),
    titlecase:  (t) => ({ text: toTitleCase(t) }),
    base64enc:  (t) => {
      try { return { text: btoa(unescape(encodeURIComponent(t))) }; }
      catch { throw new Error('Base64エンコードに失敗しました（無効な文字が含まれています）'); }
    },
    base64dec:  (t) => {
      try { return { text: decodeURIComponent(escape(atob(t.trim()))) }; }
      catch { throw new Error('無効なBase64文字列です'); }
    },
    urlenc:     (t) => ({ text: encodeURIComponent(t) }),
    urldec:     (t) => {
      try { return { text: decodeURIComponent(t) }; }
      catch { throw new Error('無効なURLエンコード文字列です'); }
    },
    htmlenc:    (t) => ({ text: htmlEscape(t) }),
    htmldec:    (t) => ({ text: htmlUnescape(t) }),
    reverse:    (t) => ({ text: [...t].reverse().join('') }),
    trim:       (t) => ({ text: t.trim().replace(/\n{3,}/g, '\n\n') }),
    count:      (t) => ({
      text: buildCountReport(t),
      readonly: true,
    }),
    'json-format': (t) => {
      try { return { text: JSON.stringify(JSON.parse(t), null, 2) }; }
      catch (e) { throw new Error('無効なJSON: ' + e.message); }
    },
    'json-minify': (t) => {
      try { return { text: JSON.stringify(JSON.parse(t)) }; }
      catch (e) { throw new Error('無効なJSON: ' + e.message); }
    },
  };

  /* --- 初期化 --- */
  function init() {
    if (!document.getElementById('text-input')) return;

    // 変換タイプボタン
    document.querySelectorAll('.convert-type-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.convert-type-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        currentType = btn.dataset.type;
      });
    });

    // ボタン
    document.getElementById('text-convert-btn').addEventListener('click', convert);
    document.getElementById('text-clear-btn').addEventListener('click', clearAll);
    document.getElementById('text-copy-btn').addEventListener('click', copyOutput);
    document.getElementById('text-download-btn').addEventListener('click', downloadOutput);
    document.getElementById('text-swap-btn').addEventListener('click', swapIO);

    // Enter送信 (Ctrl+Enter)
    document.getElementById('text-input').addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.key === 'Enter') convert();
    });
  }

  /* --- 変換実行 --- */
  function convert() {
    const input  = document.getElementById('text-input').value;
    const output = document.getElementById('text-output');
    const stats  = document.getElementById('text-stats');

    if (!input.trim() && currentType !== 'count') {
      CB.showToast('テキストを入力してください', 'warn');
      return;
    }

    const converter = CONVERTERS[currentType];
    if (!converter) {
      CB.showToast('変換タイプが見つかりません', 'error');
      return;
    }

    try {
      const result = converter(input);
      output.value = result.text;
      output.readOnly = !!result.readonly;

      // 統計
      if (currentType !== 'count') {
        stats.textContent = buildStats(input, result.text);
      } else {
        stats.textContent = '';
      }

      CB.showToast('変換しました', 'success', 1800);
    } catch (err) {
      output.value = '';
      stats.textContent = '';
      CB.showToast(err.message, 'error');
    }
  }

  /* --- クリア --- */
  function clearAll() {
    document.getElementById('text-input').value  = '';
    document.getElementById('text-output').value = '';
    document.getElementById('text-stats').textContent = '';
    document.getElementById('text-output').readOnly = false;
  }

  /* --- 出力コピー --- */
  async function copyOutput() {
    const text = document.getElementById('text-output').value;
    if (!text) { CB.showToast('コピーする内容がありません', 'warn'); return; }
    try {
      await navigator.clipboard.writeText(text);
      CB.showToast('クリップボードにコピーしました', 'success');
    } catch {
      CB.showToast('コピーに失敗しました', 'error');
    }
  }

  /* --- テキスト保存 --- */
  function downloadOutput() {
    const text = document.getElementById('text-output').value;
    if (!text) { CB.showToast('保存する内容がありません', 'warn'); return; }
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    CB.downloadBlob(blob, 'converted.txt');
    CB.showToast('テキストを保存しました', 'success');
  }

  /* --- 入出力入れ替え --- */
  function swapIO() {
    const inputEl  = document.getElementById('text-input');
    const outputEl = document.getElementById('text-output');
    const tmp = inputEl.value;
    inputEl.value  = outputEl.value;
    outputEl.value = tmp;
    outputEl.readOnly = false;
  }

  /* ---- ヘルパー ---- */

  function toTitleCase(str) {
    return str.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
  }

  function htmlEscape(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function htmlUnescape(str) {
    const el = document.createElement('textarea');
    el.innerHTML = str;
    return el.value;
  }

  function buildCountReport(text) {
    const chars      = text.length;
    const charsNoSp  = text.replace(/\s/g, '').length;
    const words      = text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
    const lines      = text === '' ? 0 : text.split('\n').length;
    const bytes      = new Blob([text]).size;
    const paragraphs = text.trim() === '' ? 0 : text.split(/\n{2,}/).filter(Boolean).length;

    return [
      `文字数（空白込み）: ${chars.toLocaleString()}`,
      `文字数（空白除く）: ${charsNoSp.toLocaleString()}`,
      `単語数: ${words.toLocaleString()}`,
      `行数: ${lines.toLocaleString()}`,
      `段落数: ${paragraphs.toLocaleString()}`,
      `バイト数 (UTF-8): ${CB.formatBytes(bytes)}`,
    ].join('\n');
  }

  function buildStats(input, output) {
    const parts = [];
    if (input.length > 0)  parts.push(`入力: ${input.length.toLocaleString()}文字`);
    if (output.length > 0) parts.push(`出力: ${output.length.toLocaleString()}文字`);
    return parts.join(' → ');
  }

  /* --- 公開 --- */
  window.TextModule = { init };

})();

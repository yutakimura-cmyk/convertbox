# ⚡ ConvertBox — 個人向け変換ツール

URLをQRコードに変換、PDF→JPEG変換、画像フォーマット変換、テキスト変換を**完全ブラウザ内で処理**する個人向け変換ツールです。

---

## ✅ 実装済み機能

| タブ | 機能 |
|------|------|
| 🔳 **QRコード** | URL/テキスト→QRコード生成（PNG・SVGダウンロード、サイズ・色・マージン設定） |
| 📄 **PDF→JPEG** | PDFをページごとにJPEG変換（品質・解像度・ページ範囲指定、ZIPダウンロード） |
| 🖼 **画像変換** | PNG/JPEG/WebP相互変換（複数ファイル一括処理、最大幅リサイズ、ZIPダウンロード） |
| 🔤 **テキスト変換** | 大文字・小文字・Base64・URLエンコード・HTMLエスケープ・JSON整形など14種類 |

---

## 🚀 Vercel へのデプロイ手順

### 方法1: GitHub経由（推奨）

```bash
# 1. GitHubリポジトリに push
git init
git add .
git commit -m "feat: ConvertBox 初期コミット"
git remote add origin https://github.com/YOUR_USERNAME/convertbox.git
git push -u origin main

# 2. Vercel ダッシュボードで "Add New Project"
# 3. リポジトリを選択
# 4. Framework Preset: "Other" を選択
# 5. Root Directory: (そのまま)
# 6. Build Command: (空白のまま)
# 7. Output Directory: . (ドット)
# 8. "Deploy" をクリック
```

### 方法2: Vercel CLI

```bash
# Vercel CLIをインストール
npm i -g vercel

# プロジェクトディレクトリでデプロイ
cd your-project-folder
vercel

# 本番デプロイ
vercel --prod
```

### 方法3: ドラッグ&ドロップ（最も簡単）

1. [vercel.com](https://vercel.com) にログイン
2. ダッシュボードで **"Add New → Project"**
3. **"Browse"** でプロジェクトフォルダをドラッグ&ドロップ
4. 自動的にデプロイ完了

---

## 📁 ファイル構成

```
convertbox/
├── index.html          # メインページ（タブUI・PWA・SEO・OGP）
├── manifest.json       # PWAマニフェスト（ホーム画面追加対応）
├── sw.js               # Service Worker（オフライン対応）
├── vercel.json         # Vercel設定（ヘッダー・リライト・キャッシュ）
├── css/
│   └── style.css       # メインスタイルシート（レスポンシブ）
└── js/
    ├── utils.js        # 共通ユーティリティ（Toast・ローディング等）
    ├── qr.js           # QRコード変換モジュール
    ├── pdf.js          # PDF→JPEG変換モジュール
    ├── img-convert.js  # 画像フォーマット変換モジュール
    ├── text-convert.js # テキスト変換モジュール
    └── main.js         # アプリ初期化・タブ制御
```

---

## 🌐 URLパラメータ / ハッシュリンク

| URL | 表示タブ |
|-----|---------|
| `/`      | QRコード（デフォルト） |
| `/#qr`   | QRコード |
| `/#pdf`  | PDF→JPEG |
| `/#img`  | 画像変換 |
| `/#text` | テキスト変換 |

---

## ⌨️ キーボードショートカット

| ショートカット | 機能 |
|--------------|------|
| `Alt + 1` | QRコードタブへ |
| `Alt + 2` | PDF→JPEGタブへ |
| `Alt + 3` | 画像変換タブへ |
| `Alt + 4` | テキスト変換タブへ |
| `Ctrl + Enter` (テキスト変換) | 変換実行 |

---

## 🔒 セキュリティ・プライバシー

- **完全クライアントサイド処理**: ファイル・テキストはサーバーに送信されません
- **XSS対策**: ユーザー入力はすべてエスケープ処理
- **ファイルサイズ検証**: PDF最大200MB、画像最大50MB/枚
- Vercel設定でセキュリティヘッダーを付与済み:
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `X-XSS-Protection: 1; mode=block`

---

## 📦 使用ライブラリ (CDN)

| ライブラリ | バージョン | 用途 |
|-----------|-----------|------|
| [qrcode](https://github.com/soldair/node-qrcode) | 1.5.3 | QRコード生成 |
| [PDF.js](https://mozilla.github.io/pdf.js/) | 3.11.174 | PDF解析・レンダリング |
| [JSZip](https://stuk.github.io/jszip/) | 3.10.1 | ZIP生成 |
| [FileSaver.js](https://github.com/eligrey/FileSaver.js/) | 2.0.5 | ファイル保存 |
| [Font Awesome](https://fontawesome.com/) | 6.5.0 | アイコン |
| [Google Fonts](https://fonts.google.com/) | — | Inter / Noto Sans JP |

---

## 🛠 vercel.json 設定内容

```json
{
  "version": 2,
  "outputDirectory": ".",     // ルートを公開ディレクトリに指定
  "buildCommand": null,       // ビルド不要
  "rewrites": [...],          // SPA風ルーティング対応
  "headers": [...]            // セキュリティ・キャッシュヘッダー
}
```

---

## 🔧 今後の拡張案

- [ ] Word (.docx) → PDF変換
- [ ] 画像一括リサイズ
- [ ] 透かし追加機能
- [ ] 変換履歴のローカルストレージ保存
- [ ] カラーテーマ切り替え (ダークモード)
- [ ] ベーシック認証による簡易アクセス制限

---

## 📅 バージョン

| バージョン | 日付 | 変更内容 |
|-----------|------|---------|
| 1.0.0 | 2026-03-25 | 初回リリース（Vercel本番仕様） |

# 日本の郵便番号検索サービス

日本の郵便番号情報（郵便番号・住所・住所の読み）を検索できるWebサービスです。

3つの検索方式に対応しています:

- **郵便番号検索** — 先頭1〜7桁の前方一致
- **住所検索** — 漢字住所の全文検索
- **読み検索** — ひらがな/カタカナの全文検索（自動変換対応）

Web UI（ブラウザ）と JSON API の両方で利用できます。

## 技術スタック

| カテゴリ | 技術 |
|----------|------|
| 言語 | TypeScript 5.x / Node.js 20 LTS |
| Web フレームワーク | Hono (JSX SSR) |
| フロントエンド | htmx (CDN) |
| データベース | SQLite + FTS5 (trigram) |
| テスト | Vitest |
| データソース | 日本郵便 KEN_ALL.CSV (~124,000件) |

## セットアップ

### 前提条件

- Node.js 20 LTS 以上
- npm

### 1. 依存関係のインストール

```bash
npm install
```

### 2. データベースの構築

KEN_ALL.CSV を[日本郵便のサイト](https://www.post.japanpost.jp/zipcode/dl/kogaki/zip/ken_all.zip)からダウンロードし、SQLite に変換します。

```bash
curl -o ken_all.zip https://www.post.japanpost.jp/zipcode/dl/kogaki/zip/ken_all.zip
unzip ken_all.zip

npx tsx src/scripts/build-database.ts --input KEN_ALL.CSV --output data/postal_codes.db
```

### 3. サーバーの起動

```bash
# 開発モード（ホットリロード）
npm run dev

# 本番ビルド
npm run build
npm start
```

`http://localhost:3000` で起動します。

## 使い方

### Web UI

ブラウザで `http://localhost:3000` を開くと検索ページが表示されます。タブで検索方式を切り替え、入力すると自動で結果が更新されます。

### JSON API

```bash
# 郵便番号検索（前方一致）
curl "http://localhost:3000/api/search/postal-code?q=100"

# 住所検索（全文検索）
curl "http://localhost:3000/api/search/address?q=千代田区"

# 読み検索（全文検索、ひらがなも可）
curl "http://localhost:3000/api/search/address-reading?q=チヨダク"

# ページネーション
curl "http://localhost:3000/api/search/postal-code?q=100&limit=20&offset=20"

# ヘルスチェック
curl http://localhost:3000/api/health
```

レスポンス例:

```json
{
  "results": [
    {
      "postalCode": "1000001",
      "address": {
        "prefecture": "東京都",
        "city": "千代田区",
        "town": "千代田"
      },
      "addressReading": {
        "prefecture": "トウキョウト",
        "city": "チヨダク",
        "town": "チヨダ"
      }
    }
  ],
  "total": 25,
  "limit": 20,
  "offset": 0
}
```

## テスト

```bash
npm test
```

## プロジェクト構成

```text
src/
├── index.ts                  # Hono アプリケーション定義
├── server.ts                 # サーバー起動
├── routes/
│   ├── api/
│   │   ├── search.ts         # JSON API (/api/search/*)
│   │   └── health.ts         # ヘルスチェック (/api/health)
│   └── pages/
│       └── search.tsx        # Web UI (/ および /search)
├── views/                    # Hono JSX コンポーネント
├── services/
│   ├── search-service.ts     # 検索ロジック
│   └── normalize.ts          # 入力正規化
├── models/types.ts           # TypeScript 型定義
├── db/database.ts            # SQLite 接続管理
├── scripts/build-database.ts # CSV → SQLite 変換
├── lib/kana.ts               # ひらがな↔カタカナ変換
└── public/style.css          # スタイルシート

tests/
├── unit/                     # ユニットテスト
├── integration/              # 統合テスト
└── contract/                 # API コントラクトテスト
```

## 環境変数

| 変数名 | デフォルト値 | 説明 |
|--------|------------|------|
| `PORT` | `3000` | サーバーのリッスンポート |
| `DATABASE_PATH` | `data/postal_codes.db` | SQLite データベースファイルのパス |

## ライセンス

MIT

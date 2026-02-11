# Quickstart: 日本の郵便番号検索サービス

**Branch**: `001-jp-postcode-search` | **Date**: 2026-02-11

このドキュメントは、開発者がローカル環境でサービスを起動し、動作確認するまでの最短手順を示す。

---

## 前提条件

- Node.js 20 LTS 以上がインストールされていること
- npm または pnpm が使用可能であること

---

## セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

主要な依存関係:

| パッケージ | 用途 |
|-----------|------|
| `hono` | HTTPルーティング・リクエスト処理・JSX SSR |
| `@hono/node-server` | HonoをNode.jsのHTTPサーバーで動作させるアダプター |
| `better-sqlite3` | SQLiteバインディング（同期API、FTS5対応） |
| `papaparse` | KEN_ALL.CSV のパース |

htmxはCDNから読み込むため、npmパッケージとしてはインストール不要。

開発用:

| パッケージ | 用途 |
|-----------|------|
| `typescript` | TypeScriptコンパイラ |
| `vitest` | テストフレームワーク |
| `@types/better-sqlite3` | better-sqlite3の型定義 |
| `tsx` | TypeScriptの直接実行（開発時） |

### 2. データベースの構築

KEN_ALL.CSVをダウンロードし、SQLiteデータベースに変換する。

```bash
# KEN_ALL.CSV をダウンロード（日本郵便のサイトからZIPを取得・展開）
# ※ 自動ダウンロードスクリプトは別途用意する想定
curl -o ken_all.zip https://www.post.japanpost.jp/zipcode/dl/kogaki/zip/ken_all.zip
unzip ken_all.zip

# CSVからSQLiteデータベースを構築
npx tsx src/scripts/build-database.ts --input KEN_ALL.CSV --output data/postal_codes.db
```

このコマンドは以下を実行する:
1. KEN_ALL.CSV を Shift_JIS → UTF-8 で読み込み
2. 複数行にまたがる町域名を結合
3. 読みを全角カタカナに正規化
4. `postal_codes` テーブルにデータを投入
5. `postal_codes_fts` (FTS5) テーブルを構築
6. インデックスを作成

### 3. サーバーの起動

```bash
# 開発モード（ファイル変更で自動再起動）
npx tsx watch src/index.ts

# 本番ビルド
npx tsc
node dist/index.js
```

デフォルトで `http://localhost:3000` で起動する。

---

## 動作確認

### Web UI（ブラウザ）

サーバー起動後、ブラウザで `http://localhost:3000` を開く。

検索ページが表示され、以下の操作ができる:
- タブで検索種別を切り替え（郵便番号 / 住所 / 読み）
- テキスト入力すると、300ms のデバウンス後に自動で検索結果が更新される（htmx）
- ページネーションで次の候補を表示

### JSON API（curl / システム連携）

#### ヘルスチェック

```bash
curl http://localhost:3000/api/health
```

期待レスポンス:
```json
{
  "status": "ok",
  "database": {
    "connected": true,
    "recordCount": 124370
  }
}
```

#### 郵便番号で検索（前方一致）

```bash
# 先頭3桁で検索
curl "http://localhost:3000/api/search/postal-code?q=100"

# 7桁で検索
curl "http://localhost:3000/api/search/postal-code?q=1000001"

# ハイフン付きでも検索可能
curl "http://localhost:3000/api/search/postal-code?q=100-0001"
```

#### 住所で検索（全文検索）

```bash
# 都道府県＋市区町村で検索
curl "http://localhost:3000/api/search/address?q=東京都 千代田区"

# 町域名で検索
curl "http://localhost:3000/api/search/address?q=永田町"
```

#### 住所の読みで検索（全文検索）

```bash
# カタカナで検索
curl "http://localhost:3000/api/search/address-reading?q=トウキョウト チヨダク"

# ひらがなでも検索可能（自動変換）
curl "http://localhost:3000/api/search/address-reading?q=ながたちょう"
```

#### ページネーション

```bash
# 2ページ目（21件目から）を取得
curl "http://localhost:3000/api/search/postal-code?q=100&limit=20&offset=20"
```

---

## テストの実行

```bash
# 全テスト実行
npx vitest run

# ウォッチモード
npx vitest

# カバレッジ付き
npx vitest run --coverage
```

---

## プロジェクト構成

```text
src/
├── index.ts              # エントリポイント（Honoアプリ起動）
├── routes/
│   ├── api/
│   │   ├── search.ts     # JSON APIエンドポイント（/api/search/*）
│   │   └── health.ts     # ヘルスチェック（/api/health）
│   └── pages/
│       └── search.ts     # Web UIページ（/ および /search HTML断片）
├── views/
│   ├── layout.tsx        # 共通HTMLレイアウト（<html><head>等、htmx読み込み含む）
│   ├── search-page.tsx   # 検索ページ全体のJSXコンポーネント
│   └── components/
│       ├── search-form.tsx    # 検索フォーム（タブ切替: 郵便番号/住所/読み）
│       ├── results-list.tsx   # 検索結果一覧（HTML断片としても返却）
│       ├── result-card.tsx    # 1件の郵便番号情報カード
│       ├── pagination.tsx     # ページネーション
│       └── empty-state.tsx    # 0件時の案内表示
├── services/
│   ├── search-service.ts # 検索ロジック（JSON API・HTML断片で共有）
│   └── normalize.ts      # 入力正規化（ハイフン除去、カナ変換）
├── models/
│   └── types.ts          # 型定義（PostalCodeEntry, SearchResponse等）
├── db/
│   └── database.ts       # SQLite接続管理・クエリ実行
├── scripts/
│   └── build-database.ts # KEN_ALL.CSV → SQLite変換スクリプト
├── lib/
│   └── kana.ts           # ひらがな↔カタカナ変換ユーティリティ
└── public/
    └── style.css          # レイアウト用の最小限スタイル

tests/
├── unit/
│   ├── normalize.test.ts    # 正規化ロジックのテスト
│   └── kana.test.ts         # カナ変換のテスト
├── integration/
│   ├── search.test.ts       # SQLite含む検索フローのテスト
│   └── pages.test.ts        # SSRページのレンダリングテスト
└── contract/
    └── api.test.ts          # APIレスポンス形式の検証

data/
└── postal_codes.db          # ビルド済みSQLiteデータベース（git管理外）
```

---

## 環境変数

| 変数名 | デフォルト値 | 説明 |
|--------|------------|------|
| `PORT` | `3000` | サーバーのリッスンポート |
| `DATABASE_PATH` | `data/postal_codes.db` | SQLiteデータベースファイルのパス |
| `NODE_ENV` | `development` | 実行環境（development / production） |

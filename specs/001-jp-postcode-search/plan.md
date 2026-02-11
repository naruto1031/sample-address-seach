# Implementation Plan: 日本の郵便番号検索サービス

**Branch**: `001-jp-postcode-search` | **Date**: 2026-02-11 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-jp-postcode-search/spec.md`

## Summary

日本の郵便番号情報（郵便番号・住所・住所の読み）を読み取り専用で提供する検索サービスを構築する。郵便番号の前方一致検索、住所の全文検索、住所の読みの全文検索の3つの検索手段を備え、人間・システムの両方から利用可能とする。人間向けにはHono JSX + htmxによるサーバーサイドレンダリングのWeb UIを提供し、システム向けにはJSON APIを提供する。Web UIとAPIは同一のHonoアプリケーション内で一体として動作する。

## Technical Context

**Language/Version**: TypeScript 5.x / Node.js 20 LTS  
**Primary Dependencies**: Hono (Web framework + JSX SSR), htmx (サーバー駆動UI), better-sqlite3 (SQLite binding), papaparse (CSV parser)  
**Storage**: SQLite + FTS5 (trigram tokenizer)  
**Testing**: Vitest  
**Target Platform**: Node.js 20 LTS server (Docker-ready)  
**Project Type**: single（API + SSR一体型。Hono JSX でHTMLを生成し、htmx でインタラクティブな検索UIを提供）  
**Performance Goals**: 95%の検索で < 1秒（実測見込み < 50ms）  
**Constraints**: SQLiteファイル < 50MB, メモリ < 100MB。データ量はKEN_ALL相当＝約124,000件  
**Scale/Scope**: 単一プロセスで中規模同時接続に対応。読み取り専用のためスケール戦略はシンプル（水平複製可能）

*詳細な選定根拠は [research.md](./research.md) を参照。*

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

**結果: PASS（ゲートなし）**

`constitution.md` はテンプレート状態（プレースホルダーのみ）であり、プロジェクト固有の原則・制約・ゲートが未定義。よって、現時点では違反判定の対象となるルールが存在しない。設計判断はフィーチャー仕様の要件とベストプラクティスに基づいて行う。

## Project Structure

### Documentation (this feature)

```text
specs/001-jp-postcode-search/
├── plan.md              # 本ファイル（実装計画）
├── research.md          # Phase 0: 技術選定の調査結果
├── data-model.md        # Phase 1: データモデル定義
├── quickstart.md        # Phase 1: 開発者向けクイックスタート
├── contracts/
│   ├── openapi.yaml     # Phase 1: OpenAPI 3.1 スキーマ
│   └── requirements-mapping.md  # API↔仕様要件マッピング
└── tasks.md             # Phase 2: タスク分解（/speckit.tasks で生成）
```

### Source Code (repository root)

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
│   ├── layout.tsx        # 共通HTMLレイアウト（<html><head>等）
│   ├── search-page.tsx   # 検索ページ全体のJSXコンポーネント
│   └── components/
│       ├── search-form.tsx    # 検索フォーム（タブ切替: 郵便番号/住所/読み）
│       ├── results-list.tsx   # 検索結果一覧（HTML断片としても返却）
│       ├── result-card.tsx    # 1件の郵便番号情報カード
│       ├── pagination.tsx     # ページネーション
│       └── empty-state.tsx    # 0件時の案内表示
├── services/
│   ├── search-service.ts # 検索ロジック（SQLiteクエリ組み立て）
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
    └── style.css          # 最小限のスタイル（htmxはCSS不要だがレイアウト用）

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

**Structure Decision**: Single project（API + SSR一体型）構成を採用。`src/routes/` を `api/`（JSON API）と `pages/`（HTMLページ）に分割し、検索ロジック（`services/`）を両者で共有する。ビュー層は `src/views/` にHono JSXコンポーネントとして配置し、htmxによるHTML断片の返却にも対応する。フロントエンドのビルドパイプラインは不要（Hono JSXがサーバーサイドでHTMLを生成）。

## Complexity Tracking

> Constitution Check に違反なし。このセクションは該当なし。

## Constitution Check（Phase 1 設計後の再評価）

**結果: PASS（ゲートなし）**

Phase 1 で生成した設計成果物（data-model.md, contracts/, quickstart.md）を踏まえても、`constitution.md` にプロジェクト固有のルールが未定義であるため、違反判定の対象なし。設計はフィーチャー仕様の要件に忠実であり、以下の点を確認済み:

- FR-001〜FR-010 のすべてが API 契約でカバーされている（[requirements-mapping.md](./contracts/requirements-mapping.md) 参照）
- データモデルはKey Entities（PostalCodeInfo, Address, AddressReading）を網羅
- Edge Case がすべて API 設計に反映されている
- 性能目標（SC-001: < 1秒）は技術選定（SQLite FTS5）で十分に達成可能

# Tasks: 日本の郵便番号検索サービス

**Input**: Design documents from `/specs/001-jp-postcode-search/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: テスト用ファイルが plan.md のプロジェクト構造に明示的に含まれているため、テストタスクを Polish フェーズに含める。

**Organization**: タスクはユーザーストーリー単位で整理し、各ストーリーを独立して実装・テストできるようにする。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 並列実行可能（異なるファイル、未完了タスクへの依存なし）
- **[Story]**: 対応するユーザーストーリー（US1, US2, US3）
- 各タスクに正確なファイルパスを含む

## Path Conventions

- **Single project**: `src/`, `tests/` at repository root

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: プロジェクト初期化と基本構造の作成

- [X] T001 Create project directory structure per implementation plan (src/routes/api/, src/routes/pages/, src/views/components/, src/services/, src/models/, src/db/, src/scripts/, src/lib/, src/public/, tests/unit/, tests/integration/, tests/contract/, data/)
- [X] T002 Initialize package.json with dependencies: hono, @hono/node-server, better-sqlite3, papaparse (runtime); typescript, vitest, @types/better-sqlite3, @types/papaparse, tsx (dev)
- [X] T003 [P] Configure TypeScript in tsconfig.json with strict mode, JSX factory set to hono/jsx, module resolution for Node.js 20, output to dist/
- [X] T004 [P] Configure Vitest test runner in vitest.config.ts with TypeScript support
- [X] T005 [P] Create .gitignore for node_modules/, dist/, data/*.db, KEN_ALL.CSV, *.zip

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: すべてのユーザーストーリーの実装に先立って完了しなければならない共通基盤

**⚠️ CRITICAL**: このフェーズが完了するまで、ユーザーストーリーの作業は開始できない

- [X] T006 [P] Define all TypeScript types in src/models/types.ts: PostalCodeEntry (postalCode, address, addressReading), Address (prefecture, city, town), AddressReading (prefecture, city, town), SearchResponse (results, total, limit, offset), ErrorResponse (error, message), HealthResponse (status, database), SearchType enum (postal-code, address, address-reading)
- [X] T007 [P] Implement hiragana↔katakana conversion and NFKC normalization utility in src/lib/kana.ts: hiraganaToKatakana (Unicode +0x60), katakanaToHiragana, normalizeToKatakana (NFKC + half-width→full-width + hiragana→katakana)
- [X] T008 [P] Create common HTML layout JSX component in src/views/layout.tsx: html head with charset UTF-8, viewport meta, htmx CDN script tag (unpkg), link to /public/style.css, body wrapper with children slot
- [X] T009 [P] Create minimal CSS for search page layout in src/public/style.css: responsive container, tab navigation styles, result card styles, pagination controls, empty-state styling
- [X] T010 Implement input normalization functions in src/services/normalize.ts: normalizePostalCode (strip hyphens/spaces, validate /^\d{1,7}$/), normalizeAddressQuery (trim, validate non-empty), normalizeReadingQuery (trim, validate non-empty, convert to katakana via src/lib/kana.ts), normalizePaginationParams (limit 1-100 default 20, offset >= 0 default 0)
- [X] T011 Implement SQLite database connection manager in src/db/database.ts: open database in read-only mode from DATABASE_PATH env or data/postal_codes.db, singleton connection, close handler, query helpers for postal_codes and postal_codes_fts tables, getRecordCount for health check
- [X] T012 Implement KEN_ALL.CSV→SQLite build script in src/scripts/build-database.ts: accept --input and --output CLI args, read CSV with papaparse (Shift_JIS via encoding option or iconv), extract columns 2(postal_code)/3-5(kana)/6-8(address), merge multi-line town names using flag columns, normalize kana to full-width katakana via src/lib/kana.ts, execute DDL (CREATE TABLE postal_codes, CREATE INDEX idx_postal_code, CREATE VIRTUAL TABLE postal_codes_fts USING fts5 with trigram tokenizer), INSERT data, populate FTS5 table
- [X] T013 [P] Implement health check endpoint in src/routes/api/health.ts: GET /api/health returning JSON { status: "ok", database: { connected: boolean, recordCount: number } } using src/db/database.ts getRecordCount
- [X] T014 Create Hono application entry point in src/index.ts: instantiate Hono app, serve static files from src/public/ at /public, mount /api/health route, configure PORT from env (default 3000), start @hono/node-server

**Checkpoint**: 基盤完了 — ユーザーストーリーの実装を開始可能

---

## Phase 3: User Story 1 — 郵便番号の前方一致で住所を調べる (Priority: P1) 🎯 MVP

**Goal**: 郵便番号の先頭1〜7桁を入力し、前方一致で候補の郵便番号情報（郵便番号・住所・読み）を取得できる

**Independent Test**: 郵便番号の先頭桁を指定して検索 → 候補の郵便番号情報が返る。JSON API（curl）と Web UI（ブラウザ）の両方で動作確認可能

### Implementation for User Story 1

- [X] T015 [P] [US1] Implement postal code prefix search function in src/services/search-service.ts: searchByPostalCode(query, limit, offset) — normalize input via normalizePostalCode, execute SQL `SELECT * FROM postal_codes WHERE postal_code LIKE ? ORDER BY postal_code ASC` with `${normalized}%` parameter, return SearchResponse with total count via separate COUNT query
- [X] T016 [P] [US1] Create result-card JSX component in src/views/components/result-card.tsx: display postal code (formatted as 〒NNN-NNNN), address (prefecture + city + town), address reading (prefecture_kana + city_kana + town_kana) from PostalCodeEntry type
- [X] T017 [P] [US1] Create pagination JSX component in src/views/components/pagination.tsx: offset-based prev/next navigation, render hx-get attributes for htmx partial updates targeting #results, display current page info (e.g., "21-40 / 125件")
- [X] T018 [P] [US1] Create empty-state JSX component in src/views/components/empty-state.tsx: display "検索結果が見つかりませんでした" message with guidance to modify input or try different search type (FR-008, SC-004)
- [X] T019 [US1] Create results-list JSX component in src/views/components/results-list.tsx: render array of result-card components, pagination component, or empty-state if results are empty; wrap in div#results for htmx target
- [X] T020 [US1] Create search-form JSX component with postal-code tab active in src/views/components/search-form.tsx: tab navigation UI (郵便番号/住所/読み — only postal-code active for US1), text input with hx-get="/search" hx-trigger="input changed delay:300ms" hx-target="#results" hx-swap="innerHTML", include hidden type=postal-code parameter
- [X] T021 [US1] Create search-page JSX component in src/views/search-page.tsx: compose layout.tsx wrapper with search-form and results-list, pass initial empty results state
- [X] T022 [US1] Implement GET /api/search/postal-code endpoint in src/routes/api/search.ts: parse q/limit/offset query params, validate via normalizePostalCode (return 400 ErrorResponse on invalid), call searchByPostalCode from search-service, return JSON SearchResponse
- [X] T023 [US1] Implement page routes in src/routes/pages/search.ts: GET / returns full search-page HTML (c.html), GET /search returns results-list HTML fragment for htmx (parse q/type/limit/offset, call searchByPostalCode, render results-list component)
- [X] T024 [US1] Mount US1 routes in src/index.ts: mount /api/search/* from src/routes/api/search.ts, mount / and /search from src/routes/pages/search.ts, verify end-to-end flow (start server, open browser, type postal code, see results)

**Checkpoint**: ユーザーストーリー1が完全に動作し、独立してテスト可能。JSON API と Web UI の両方で郵便番号前方一致検索が機能する。MVPとしてデプロイ可能。

---

## Phase 4: User Story 2 — 住所（漢字表記）から郵便番号を探す (Priority: P2)

**Goal**: 住所の一部（都道府県名・市区町村名・町域名）を入力し、全文検索で候補の郵便番号情報を取得できる

**Independent Test**: 住所文字列を指定して検索 → 該当する郵便番号情報が返る。複数候補がある場合も候補一覧として表示される

### Implementation for User Story 2

- [X] T025 [US2] Add address full-text search function in src/services/search-service.ts: searchByAddress(query, limit, offset) — validate via normalizeAddressQuery, execute FTS5 query `SELECT pc.* FROM postal_codes pc JOIN postal_codes_fts fts ON pc.id = fts.rowid WHERE postal_codes_fts MATCH ? ORDER BY pc.prefecture, pc.city, pc.town, pc.postal_code ASC` with trigram match syntax, return SearchResponse with total count
- [X] T026 [US2] Add GET /api/search/address endpoint in src/routes/api/search.ts: parse q/limit/offset query params, validate via normalizeAddressQuery (return 400 ErrorResponse if empty), call searchByAddress from search-service, return JSON SearchResponse
- [X] T027 [US2] Enable address tab in search-form component in src/views/components/search-form.tsx: make address tab clickable, switch hidden type parameter to "address" on tab click, update placeholder text to "住所を入力（例: 東京都 千代田区）"
- [X] T028 [US2] Add type=address handling in GET /search HTML fragment route in src/routes/pages/search.ts: when type=address, call searchByAddress and render results-list

**Checkpoint**: ユーザーストーリー1と2が両方とも独立して動作。住所検索が JSON API と Web UI で機能する。

---

## Phase 5: User Story 3 — 住所の読みから郵便番号を探す (Priority: P3)

**Goal**: 住所の読み（ひらがな/カタカナ）を入力し、全文検索で候補の郵便番号情報を取得できる

**Independent Test**: 住所の読み文字列を指定して検索 → 郵便番号情報が返る。ひらがな入力も自動的にカタカナに変換されて検索される

### Implementation for User Story 3

- [X] T029 [US3] Add address-reading full-text search function in src/services/search-service.ts: searchByAddressReading(query, limit, offset) — normalize via normalizeReadingQuery (hiragana→katakana), execute FTS5 query on address_kana column `SELECT pc.* FROM postal_codes pc JOIN postal_codes_fts fts ON pc.id = fts.rowid WHERE postal_codes_fts MATCH ? ORDER BY pc.prefecture_kana, pc.city_kana, pc.town_kana, pc.postal_code ASC`, return SearchResponse with total count
- [X] T030 [US3] Add GET /api/search/address-reading endpoint in src/routes/api/search.ts: parse q/limit/offset query params, validate via normalizeReadingQuery (return 400 ErrorResponse if empty), call searchByAddressReading from search-service, return JSON SearchResponse
- [X] T031 [US3] Enable address-reading tab in search-form component in src/views/components/search-form.tsx: make reading tab clickable, switch hidden type parameter to "address-reading" on tab click, update placeholder text to "読みを入力（例: トウキョウト チヨダク）"
- [X] T032 [US3] Add type=address-reading handling in GET /search HTML fragment route in src/routes/pages/search.ts: when type=address-reading, call searchByAddressReading and render results-list

**Checkpoint**: 全ユーザーストーリーが独立して動作。3つの検索方式すべてが JSON API と Web UI で機能する。

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: 全ストーリーにまたがる品質向上・テスト・検証

- [X] T033 [P] Add unit tests for kana conversion in tests/unit/kana.test.ts: hiragana→katakana, katakana→hiragana, half-width katakana→full-width (NFKC), mixed input, empty string, non-kana passthrough
- [X] T034 [P] Add unit tests for input normalization in tests/unit/normalize.test.ts: postal code stripping (100-0001→1000001, spaces), validation (reject non-digits after strip), reading conversion (ひらがな→カタカナ), pagination defaults
- [X] T035 [P] Add integration tests for search flow in tests/integration/search.test.ts: postal code prefix search with test SQLite DB, address FTS5 search, address-reading FTS5 search with kana normalization, pagination, empty results, edge cases (hyphen input, leading-zero postal codes)
- [X] T036 [P] Add SSR rendering tests in tests/integration/pages.test.ts: GET / returns full HTML with search form, GET /search?q=100&type=postal-code returns HTML fragment with results, GET /search with invalid input returns error HTML fragment
- [X] T037 [P] Add API contract tests in tests/contract/api.test.ts: verify /api/search/postal-code, /api/search/address, /api/search/address-reading JSON responses match OpenAPI schema (PostalCodeEntry shape, SearchResponse shape, ErrorResponse shape, pagination fields)
- [X] T038 Run quickstart.md end-to-end validation: npm install, download KEN_ALL.CSV, build database, start server, test all API endpoints via curl, verify Web UI in browser, run vitest

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: 依存なし — 即座に開始可能
- **Foundational (Phase 2)**: Setup 完了に依存 — **全ユーザーストーリーをブロック**
- **User Stories (Phase 3-5)**: Foundational 完了に依存
  - 各ストーリーは優先順に逐次実行（P1 → P2 → P3）
  - チームがあれば並列実行も可能（各ストーリーは独立してテスト可能）
- **Polish (Phase 6)**: 全ユーザーストーリー完了に依存

### User Story Dependencies

- **User Story 1 (P1)**: Foundational (Phase 2) 完了後に開始可能 — 他ストーリーへの依存なし
- **User Story 2 (P2)**: Foundational (Phase 2) 完了後に開始可能 — US1の共通UIコンポーネント（result-card, results-list, pagination, empty-state）を再利用するため、実質的にはUS1完了後が効率的
- **User Story 3 (P3)**: Foundational (Phase 2) 完了後に開始可能 — US1/US2と同様のUI構造を共有するため、US1完了後が効率的

### Within Each User Story

- モデル/型 → サービス → エンドポイント → ビュー の順
- サービス実装前にUIコンポーネントを並列で作成可能
- ストーリー完了後に次の優先度のストーリーに移行

### Parallel Opportunities

- **Phase 1**: T003, T004, T005 は並列実行可能
- **Phase 2**: T006, T007, T008, T009 は並列実行可能（相互依存なし）; T013 は T011 完了後に並列実行可能
- **Phase 3 (US1)**: T015, T016, T017, T018 は並列実行可能（異なるファイル、相互依存なし）
- **Phase 6**: T033, T034, T035, T036, T037 はすべて並列実行可能

---

## Parallel Example: User Story 1

```text
# 並列バッチ 1 — サービスとUIコンポーネントを同時作成:
Task: T015 "Implement postal code prefix search in src/services/search-service.ts"
Task: T016 "Create result-card component in src/views/components/result-card.tsx"
Task: T017 "Create pagination component in src/views/components/pagination.tsx"
Task: T018 "Create empty-state component in src/views/components/empty-state.tsx"

# 逐次バッチ 2 — 上記に依存するコンポーネント:
Task: T019 "Create results-list component in src/views/components/results-list.tsx"
Task: T020 "Create search-form component in src/views/components/search-form.tsx"

# 逐次バッチ 3 — ページとルート:
Task: T021 "Create search-page component in src/views/search-page.tsx"
Task: T022 "Implement /api/search/postal-code endpoint in src/routes/api/search.ts"
Task: T023 "Implement page routes in src/routes/pages/search.ts"

# 最終: ルートマウントとE2E検証:
Task: T024 "Mount routes in src/index.ts and verify end-to-end"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1: Setup を完了
2. Phase 2: Foundational を完了（**CRITICAL — 全ストーリーをブロック**）
3. Phase 3: User Story 1 を完了
4. **停止して検証**: 郵便番号前方一致検索を独立テスト（curl + ブラウザ）
5. デプロイ/デモ可能

### Incremental Delivery

1. Setup + Foundational → 基盤完了
2. User Story 1 追加 → 独立テスト → デプロイ/デモ（**MVP!**）
3. User Story 2 追加 → 独立テスト → デプロイ/デモ
4. User Story 3 追加 → 独立テスト → デプロイ/デモ
5. 各ストーリーが既存ストーリーを壊さずに価値を追加

### Parallel Team Strategy

複数開発者がいる場合:

1. チーム全員で Setup + Foundational を完了
2. Foundational 完了後:
   - 開発者 A: User Story 1（郵便番号検索）
   - 開発者 B: User Story 2（住所検索）
   - 開発者 C: User Story 3（読み検索）
3. 各ストーリーが独立して完了・統合

---

## Notes

- [P] タスク = 異なるファイル、依存関係なし
- [Story] ラベルで各タスクをユーザーストーリーに紐付け
- 各ユーザーストーリーは独立して完了・テスト可能
- 各タスクまたは論理グループ完了後にコミット
- チェックポイントで停止してストーリーを独立検証
- 避けること: 曖昧なタスク、同一ファイルの競合、ストーリー間の独立性を壊す依存関係

# Data Model: 日本の郵便番号検索サービス

**Branch**: `001-jp-postcode-search` | **Date**: 2026-02-11

---

## エンティティ概要

本サービスのデータモデルは「郵便番号情報」を中心とするシンプルな構造である。データは読み取り専用（FR-006）であり、利用者がCRUD操作を行うことはない。データの投入はKEN_ALL.CSVからのバッチ変換のみで行う。

```text
┌─────────────────────────────────────────────────┐
│                PostalCodeEntry                    │
│  (SQLite: postal_codes テーブル)                  │
├─────────────────────────────────────────────────┤
│  id            : INTEGER  (PK, AUTOINCREMENT)    │
│  postal_code   : TEXT     (7桁数字, NOT NULL)     │
│  prefecture    : TEXT     (都道府県名, NOT NULL)   │
│  city          : TEXT     (市区町村名, NOT NULL)   │
│  town          : TEXT     (町域名, NOT NULL)       │
│  prefecture_kana: TEXT    (都道府県名の読み)       │
│  city_kana     : TEXT     (市区町村名の読み)       │
│  town_kana     : TEXT     (町域名の読み)           │
└─────────────────────────────────────────────────┘
         │
         │ content sync (id で紐付け)
         ▼
┌─────────────────────────────────────────────────┐
│          postal_codes_fts (FTS5仮想テーブル)       │
│  (全文検索用。trigramトークナイザー使用)            │
├─────────────────────────────────────────────────┤
│  address       : TEXT  (都道府県名+市区町村名+町域名│
│                         を空白連結)               │
│  address_kana  : TEXT  (読みを全角カタカナ正規化    │
│                         して空白連結)              │
│  content='postal_codes'                           │
│  content_rowid='id'                               │
└─────────────────────────────────────────────────┘
```

---

## エンティティ詳細

### PostalCodeEntry（postal_codes テーブル）

仕様のKey Entities「PostalCodeInfo」「Address」「AddressReading」を1つのフラットなテーブルに統合する。理由は以下のとおり。

- 読み取り専用データであり、正規化による更新整合性のメリットがない
- 検索結果は常に「郵便番号＋住所＋読み」の3点セット（FR-001, FR-005）であり、JOINのコストを避けられる
- KEN_ALL.CSVの元データ構造がフラットであり、変換がシンプル

| カラム | 型 | 制約 | 仕様との対応 | 説明 |
|--------|------|------|-------------|------|
| `id` | INTEGER | PK, AUTOINCREMENT | - | 内部ID。FTS5のcontent_rowidとして使用 |
| `postal_code` | TEXT | NOT NULL, INDEX | PostalCodeInfo.postalCode | 7桁の郵便番号（ハイフンなし）。TEXTにするのは先頭0を保持するため |
| `prefecture` | TEXT | NOT NULL | Address.prefecture | 都道府県名（漢字） |
| `city` | TEXT | NOT NULL | Address.city | 市区町村名（漢字） |
| `town` | TEXT | NOT NULL | Address.town | 町域名（漢字）。「以下に掲載がない場合」等の特殊表現含む |
| `prefecture_kana` | TEXT | NOT NULL | AddressReading.prefecture | 都道府県名の読み（全角カタカナ正規化済み） |
| `city_kana` | TEXT | NOT NULL | AddressReading.city | 市区町村名の読み（全角カタカナ正規化済み） |
| `town_kana` | TEXT | NOT NULL | AddressReading.town | 町域名の読み（全角カタカナ正規化済み） |

**インデックス**:
- `idx_postal_code`: `postal_code` カラムへのB-treeインデックス。前方一致検索（FR-002）の高速化に使用

### postal_codes_fts（FTS5仮想テーブル）

住所と読みの全文検索（FR-003, FR-004）を担当する。`postal_codes` テーブルの content table として紐付け、データの二重管理を避ける。

| カラム | 内容 | 生成方法 |
|--------|------|---------|
| `address` | 住所の全文検索用テキスト | `prefecture \|\| ' ' \|\| city \|\| ' ' \|\| town` |
| `address_kana` | 読みの全文検索用テキスト | `prefecture_kana \|\| ' ' \|\| city_kana \|\| ' ' \|\| town_kana` |

**トークナイザー**: `trigram`（FTS5組み込み）。任意の部分文字列マッチを可能にする。

---

## バリデーションルール

データ投入時（KEN_ALL.CSV → SQLite変換）に適用するルール。APIレイヤーではデータは読み取り専用であるため、入力バリデーションは検索パラメータに対してのみ行う。

### データ投入時

| ルール | 対象 | 説明 |
|--------|------|------|
| 郵便番号は7桁の数字 | `postal_code` | `/^\d{7}$/` に一致しない場合はスキップまたはエラーログ |
| 都道府県名は空でない | `prefecture` | 空文字の場合はエラーログ |
| 市区町村名は空でない | `city` | 空文字の場合はエラーログ |
| 町域名は空を許容 | `town` | KEN_ALL.CSVで町域名がない場合は空文字で格納 |
| 読みは全角カタカナに正規化 | `*_kana` | 半角カタカナ → NFKC正規化 → 全角カタカナ |
| 複数行にまたがる町域名の結合 | `town` | KEN_ALL.CSVの分割フラグを参照して結合 |

### 検索パラメータ（APIリクエスト時）

| ルール | 対象 | 説明 |
|--------|------|------|
| 郵便番号からハイフン・空白を除去 | 郵便番号検索 | FR-007: `100-0001` → `1000001` |
| 郵便番号は1〜7桁の数字 | 郵便番号検索 | 除去後に `/^\d{1,7}$/` に一致しない場合は400エラー |
| 住所検索は1文字以上 | 住所検索 | 空文字は400エラー |
| 読み検索は全角カタカナに正規化 | 読み検索 | ひらがな → カタカナ変換後に検索 |

---

## 状態遷移

本サービスのデータに状態遷移はない。データは外部バッチ（KEN_ALL.CSV変換）で一括投入され、投入後は不変である。データの更新は「新しいKEN_ALL.CSVでDBファイルを再構築→デプロイ」のフローで行い、インプレース更新は行わない。

---

## KEN_ALL.CSV → PostalCodeEntry マッピング

KEN_ALL.CSVの各カラム（JIS X 0401準拠）と`postal_codes`テーブルのカラムの対応関係を示す。

| KEN_ALL.CSV カラム番号 | KEN_ALL.CSV 内容 | postal_codes カラム |
|------------------------|------------------|-------------------|
| 3 | 郵便番号（7桁） | `postal_code` |
| 4 | 都道府県名（半角カタカナ） | `prefecture_kana`（正規化後） |
| 5 | 市区町村名（半角カタカナ） | `city_kana`（正規化後） |
| 6 | 町域名（半角カタカナ） | `town_kana`（正規化後） |
| 7 | 都道府県名（漢字） | `prefecture` |
| 8 | 市区町村名（漢字） | `city` |
| 9 | 町域名（漢字） | `town` |

※ カラム番号は0始まり。KEN_ALL.CSVのカラム10〜14のフラグ情報はデータ品質管理（複数行結合判定等）に使用するが、テーブルには格納しない。

---

## DDL（参考）

```sql
-- 通常テーブル
CREATE TABLE postal_codes (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  postal_code     TEXT    NOT NULL,
  prefecture      TEXT    NOT NULL,
  city            TEXT    NOT NULL,
  town            TEXT    NOT NULL DEFAULT '',
  prefecture_kana TEXT    NOT NULL,
  city_kana       TEXT    NOT NULL,
  town_kana       TEXT    NOT NULL DEFAULT ''
);

CREATE INDEX idx_postal_code ON postal_codes(postal_code);

-- FTS5仮想テーブル（trigramトークナイザー、content tableとして postal_codes を参照）
CREATE VIRTUAL TABLE postal_codes_fts USING fts5(
  address,
  address_kana,
  content='postal_codes',
  content_rowid='id',
  tokenize='trigram'
);

-- FTS5テーブルへのデータ投入（postal_codesテーブル投入後に実行）
INSERT INTO postal_codes_fts(rowid, address, address_kana)
  SELECT
    id,
    prefecture || ' ' || city || ' ' || town,
    prefecture_kana || ' ' || city_kana || ' ' || town_kana
  FROM postal_codes;
```

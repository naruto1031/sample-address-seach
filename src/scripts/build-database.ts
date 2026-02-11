/**
 * KEN_ALL.CSV → SQLite データベース構築スクリプト
 *
 * Usage:
 *   npx tsx src/scripts/build-database.ts --input KEN_ALL.CSV --output data/postal_codes.db
 */

import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import Papa from 'papaparse';
import { normalizeToKatakana } from '../lib/kana.js';

interface ParsedRow {
  postalCode: string;
  prefecture: string;
  city: string;
  town: string;
  prefectureKana: string;
  cityKana: string;
  townKana: string;
}

function parseArgs(): { input: string; output: string } {
  const args = process.argv.slice(2);
  let input = '';
  let output = '';

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--input' && args[i + 1]) {
      input = args[++i];
    } else if (args[i] === '--output' && args[i + 1]) {
      output = args[++i];
    }
  }

  if (!input || !output) {
    console.error('Usage: npx tsx src/scripts/build-database.ts --input KEN_ALL.CSV --output data/postal_codes.db');
    process.exit(1);
  }

  return { input, output };
}

function readCsvFile(filePath: string): string[][] {
  // KEN_ALL.CSV is Shift_JIS encoded
  // Node.js TextDecoder supports Shift_JIS
  const buffer = fs.readFileSync(filePath);
  const decoder = new TextDecoder('shift_jis');
  const csvText = decoder.decode(buffer);

  const result = Papa.parse<string[]>(csvText, {
    header: false,
    skipEmptyLines: true,
  });

  if (result.errors.length > 0) {
    console.warn(`CSV parse warnings: ${result.errors.length} issues`);
    for (const err of result.errors.slice(0, 5)) {
      console.warn(`  Row ${err.row}: ${err.message}`);
    }
  }

  return result.data;
}

/**
 * KEN_ALL.CSV の複数行にまたがる町域名を結合する
 * カラム12（0-indexed）: 0=複数行でない, 1=複数行の開始or中間
 * カラム8の町域名に「（」が含まれるが「）」が含まれない場合は次の行に続く
 */
function mergeMultiLineRows(rawRows: string[][]): ParsedRow[] {
  const results: ParsedRow[] = [];
  let pendingTown = '';
  let pendingTownKana = '';
  let pendingRow: string[] | null = null;

  for (const row of rawRows) {
    if (row.length < 15) continue;

    const postalCode = row[2];
    const prefectureKana = row[3];
    const cityKana = row[4];
    let townKana = row[5];
    const prefecture = row[6];
    const city = row[7];
    let town = row[8];

    // 郵便番号の検証（7桁の数字）
    if (!/^\d{7}$/.test(postalCode)) continue;

    // 「以下に掲載がない場合」等の特殊町域名を空文字に置換
    if (town === '以下に掲載がない場合') {
      town = '';
      townKana = '';
    }

    // 複数行結合のロジック
    if (pendingRow !== null) {
      // 前の行からの続き
      if (town.includes('）') || town.includes(')')) {
        // 終端行: 結合して確定
        pendingTown += town;
        pendingTownKana += townKana;
        results.push({
          postalCode: pendingRow[2],
          prefecture: pendingRow[6],
          city: pendingRow[7],
          town: cleanTown(pendingTown),
          prefectureKana: normalizeToKatakana(pendingRow[3]),
          cityKana: normalizeToKatakana(pendingRow[4]),
          townKana: normalizeToKatakana(cleanTown(pendingTownKana)),
        });
        pendingRow = null;
        pendingTown = '';
        pendingTownKana = '';
        continue;
      } else {
        // 中間行: 追記
        pendingTown += town;
        pendingTownKana += townKana;
        continue;
      }
    }

    // 複数行の開始を検出: 「（」があるが「）」がない場合
    if (
      (town.includes('（') || town.includes('(')) &&
      !town.includes('）') && !town.includes(')')
    ) {
      pendingRow = row;
      pendingTown = town;
      pendingTownKana = townKana;
      continue;
    }

    // 通常の行
    results.push({
      postalCode,
      prefecture,
      city,
      town: cleanTown(town),
      prefectureKana: normalizeToKatakana(prefectureKana),
      cityKana: normalizeToKatakana(cityKana),
      townKana: normalizeToKatakana(cleanTown(townKana)),
    });
  }

  // 未確定の行があれば確定する
  if (pendingRow !== null) {
    results.push({
      postalCode: pendingRow[2],
      prefecture: pendingRow[6],
      city: pendingRow[7],
      town: cleanTown(pendingTown),
      prefectureKana: normalizeToKatakana(pendingRow[3]),
      cityKana: normalizeToKatakana(pendingRow[4]),
      townKana: normalizeToKatakana(cleanTown(pendingTownKana)),
    });
  }

  return results;
}

/** 町域名のクリーニング */
function cleanTown(town: string): string {
  // 「一円」のような特殊値はそのまま保持
  return town;
}

function buildDatabase(rows: ParsedRow[], outputPath: string): void {
  // 出力先ディレクトリがなければ作成
  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  // 既存ファイルを削除
  if (fs.existsSync(outputPath)) {
    fs.unlinkSync(outputPath);
  }

  const db = new Database(outputPath);

  // WALモードで高速書き込み
  db.pragma('journal_mode = WAL');

  // テーブル作成
  db.exec(`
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
  `);

  db.exec('CREATE INDEX idx_postal_code ON postal_codes(postal_code);');

  // データ投入
  const insertStmt = db.prepare(`
    INSERT INTO postal_codes (postal_code, prefecture, city, town, prefecture_kana, city_kana, town_kana)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const insertMany = db.transaction((data: ParsedRow[]) => {
    for (const row of data) {
      insertStmt.run(
        row.postalCode,
        row.prefecture,
        row.city,
        row.town,
        row.prefectureKana,
        row.cityKana,
        row.townKana
      );
    }
  });

  console.log(`Inserting ${rows.length} records...`);
  insertMany(rows);

  // FTS5仮想テーブル作成
  console.log('Building FTS5 index...');
  db.exec(`
    CREATE VIRTUAL TABLE postal_codes_fts USING fts5(
      address,
      address_kana,
      content='postal_codes',
      content_rowid='id',
      tokenize='trigram'
    );
  `);

  db.exec(`
    INSERT INTO postal_codes_fts(rowid, address, address_kana)
      SELECT
        id,
        prefecture || ' ' || city || ' ' || town,
        prefecture_kana || ' ' || city_kana || ' ' || town_kana
      FROM postal_codes;
  `);

  // 統計情報
  const countResult = db.prepare('SELECT COUNT(*) as count FROM postal_codes').get() as { count: number };
  console.log(`Database built successfully: ${countResult.count} records`);

  db.close();
}

// Main
const { input, output } = parseArgs();

console.log(`Reading CSV: ${input}`);
const rawRows = readCsvFile(input);
console.log(`Parsed ${rawRows.length} raw rows`);

const parsedRows = mergeMultiLineRows(rawRows);
console.log(`After merge: ${parsedRows.length} records`);

console.log(`Building database: ${output}`);
buildDatabase(parsedRows, output);
console.log('Done!');

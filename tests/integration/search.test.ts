import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

// テスト用の一時DBを作成する
const TEST_DB_PATH = path.join(import.meta.dirname ?? '.', 'test_postal_codes.db');

function createTestDatabase(): void {
  if (fs.existsSync(TEST_DB_PATH)) {
    fs.unlinkSync(TEST_DB_PATH);
  }

  const db = new Database(TEST_DB_PATH);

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
    CREATE INDEX idx_postal_code ON postal_codes(postal_code);
    CREATE VIRTUAL TABLE postal_codes_fts USING fts5(
      address,
      address_kana,
      content='postal_codes',
      content_rowid='id',
      tokenize='trigram'
    );
  `);

  const insert = db.prepare(`
    INSERT INTO postal_codes (postal_code, prefecture, city, town, prefecture_kana, city_kana, town_kana)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const testData = [
    ['1000001', '東京都', '千代田区', '千代田', 'トウキョウト', 'チヨダク', 'チヨダ'],
    ['1000002', '東京都', '千代田区', '皇居外苑', 'トウキョウト', 'チヨダク', 'コウキョガイエン'],
    ['1000014', '東京都', '千代田区', '永田町', 'トウキョウト', 'チヨダク', 'ナガタチョウ'],
    ['1500001', '東京都', '渋谷区', '神宮前', 'トウキョウト', 'シブヤク', 'ジングウマエ'],
    ['0010001', '北海道', '札幌市北区', '北一条西', 'ホッカイドウ', 'サッポロシキタク', 'キタイチジョウニシ'],
    ['4600001', '愛知県', '名古屋市中区', '三の丸', 'アイチケン', 'ナゴヤシナカク', 'サンノマル'],
  ];

  const insertMany = db.transaction((data: string[][]) => {
    for (const row of data) {
      insert.run(...row);
    }
  });
  insertMany(testData);

  db.exec(`
    INSERT INTO postal_codes_fts(rowid, address, address_kana)
      SELECT id,
        prefecture || ' ' || city || ' ' || town,
        prefecture_kana || ' ' || city_kana || ' ' || town_kana
      FROM postal_codes;
  `);

  db.close();
}

beforeAll(() => {
  createTestDatabase();
  process.env.DATABASE_PATH = TEST_DB_PATH;
});

afterAll(() => {
  // dynamic import でロードされたモジュールのDB接続を閉じる
  try {
    const { closeDatabase } = require('../../src/db/database.js');
    closeDatabase();
  } catch {
    // ignore
  }
  if (fs.existsSync(TEST_DB_PATH)) {
    fs.unlinkSync(TEST_DB_PATH);
  }
});

describe('Search Integration Tests', () => {
  it('郵便番号前方一致検索: 先頭3桁', async () => {
    const { searchByPostalCode } = await import('../../src/services/search-service.js');
    const result = searchByPostalCode('100', 20, 0);
    expect(result.total).toBe(3);
    expect(result.results).toHaveLength(3);
    expect(result.results[0].postalCode).toBe('1000001');
  });

  it('郵便番号前方一致検索: 7桁完全一致', async () => {
    const { searchByPostalCode } = await import('../../src/services/search-service.js');
    const result = searchByPostalCode('1000001', 20, 0);
    expect(result.total).toBe(1);
    expect(result.results[0].address.town).toBe('千代田');
  });

  it('郵便番号前方一致検索: 先頭0のある番号', async () => {
    const { searchByPostalCode } = await import('../../src/services/search-service.js');
    const result = searchByPostalCode('001', 20, 0);
    expect(result.total).toBe(1);
    expect(result.results[0].address.prefecture).toBe('北海道');
  });

  it('郵便番号前方一致検索: ハイフン付き入力', async () => {
    const { searchByPostalCode } = await import('../../src/services/search-service.js');
    const result = searchByPostalCode('100-0001', 20, 0);
    expect(result.total).toBe(1);
  });

  it('郵便番号前方一致検索: 該当なし', async () => {
    const { searchByPostalCode } = await import('../../src/services/search-service.js');
    const result = searchByPostalCode('999', 20, 0);
    expect(result.total).toBe(0);
    expect(result.results).toHaveLength(0);
  });

  it('住所全文検索: 都道府県+市区町村', async () => {
    const { searchByAddress } = await import('../../src/services/search-service.js');
    const result = searchByAddress('千代田区', 20, 0);
    expect(result.total).toBe(3);
  });

  it('住所全文検索: 町域名', async () => {
    const { searchByAddress } = await import('../../src/services/search-service.js');
    const result = searchByAddress('永田町', 20, 0);
    expect(result.total).toBeGreaterThanOrEqual(1);
    expect(result.results.some(r => r.address.town === '永田町')).toBe(true);
  });

  it('読み全文検索: カタカナ', async () => {
    const { searchByAddressReading } = await import('../../src/services/search-service.js');
    const result = searchByAddressReading('チヨダク', 20, 0);
    expect(result.total).toBeGreaterThanOrEqual(1);
  });

  it('読み全文検索: ひらがな入力（自動変換）', async () => {
    const { searchByAddressReading } = await import('../../src/services/search-service.js');
    const result = searchByAddressReading('ちよだく', 20, 0);
    expect(result.total).toBeGreaterThanOrEqual(1);
  });

  it('ページネーション', async () => {
    const { searchByPostalCode } = await import('../../src/services/search-service.js');
    const result = searchByPostalCode('1', 2, 0);
    expect(result.limit).toBe(2);
    expect(result.offset).toBe(0);
    expect(result.results).toHaveLength(2);
    expect(result.total).toBeGreaterThan(2);

    const page2 = searchByPostalCode('1', 2, 2);
    expect(page2.offset).toBe(2);
    expect(page2.results).toHaveLength(2);
  });

  it('空結果のレスポンス形式', async () => {
    const { searchByPostalCode } = await import('../../src/services/search-service.js');
    const result = searchByPostalCode('999', 20, 0);
    expect(result).toEqual({
      results: [],
      total: 0,
      limit: 20,
      offset: 0,
    });
  });
});

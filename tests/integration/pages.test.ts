import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

const TEST_DB_PATH = path.join(import.meta.dirname ?? '.', 'test_pages_postal_codes.db');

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

  insert.run('1000001', '東京都', '千代田区', '千代田', 'トウキョウト', 'チヨダク', 'チヨダ');
  insert.run('1000014', '東京都', '千代田区', '永田町', 'トウキョウト', 'チヨダク', 'ナガタチョウ');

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

describe('SSR Pages Tests', () => {
  it('GET / は検索フォームを含むHTMLを返す', async () => {
    const app = (await import('../../src/index.js')).default;
    const res = await app.request('/');
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('郵便番号検索');
    expect(html).toContain('search-input');
    expect(html).toContain('htmx');
  });

  it('GET /search?q=100&type=postal-code は結果HTML断片を返す', async () => {
    const app = (await import('../../src/index.js')).default;
    const res = await app.request('/search?q=100&type=postal-code');
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('result-card');
    expect(html).toContain('千代田');
  });

  it('GET /search?q=&type=postal-code は空結果を返す', async () => {
    const app = (await import('../../src/index.js')).default;
    const res = await app.request('/search?q=&type=postal-code');
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('empty-state');
  });
});

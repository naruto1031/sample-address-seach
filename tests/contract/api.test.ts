import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

const TEST_DB_PATH = path.join(import.meta.dirname ?? '.', 'test_contract_postal_codes.db');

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

/**
 * PostalCodeEntryの形式を検証する
 */
function validatePostalCodeEntry(entry: Record<string, unknown>): void {
  expect(entry).toHaveProperty('postalCode');
  expect(entry).toHaveProperty('address');
  expect(entry).toHaveProperty('addressReading');

  expect(typeof entry.postalCode).toBe('string');
  expect((entry.postalCode as string)).toMatch(/^\d{7}$/);

  const address = entry.address as Record<string, unknown>;
  expect(address).toHaveProperty('prefecture');
  expect(address).toHaveProperty('city');
  expect(address).toHaveProperty('town');
  expect(typeof address.prefecture).toBe('string');
  expect(typeof address.city).toBe('string');
  expect(typeof address.town).toBe('string');

  const reading = entry.addressReading as Record<string, unknown>;
  expect(reading).toHaveProperty('prefecture');
  expect(reading).toHaveProperty('city');
  expect(reading).toHaveProperty('town');
  expect(typeof reading.prefecture).toBe('string');
  expect(typeof reading.city).toBe('string');
  expect(typeof reading.town).toBe('string');
}

/**
 * SearchResponseの形式を検証する
 */
function validateSearchResponse(body: Record<string, unknown>): void {
  expect(body).toHaveProperty('results');
  expect(body).toHaveProperty('total');
  expect(body).toHaveProperty('limit');
  expect(body).toHaveProperty('offset');

  expect(Array.isArray(body.results)).toBe(true);
  expect(typeof body.total).toBe('number');
  expect(typeof body.limit).toBe('number');
  expect(typeof body.offset).toBe('number');
  expect(body.total).toBeGreaterThanOrEqual(0);
  expect(body.limit).toBeGreaterThanOrEqual(1);
  expect(body.limit).toBeLessThanOrEqual(100);
  expect(body.offset).toBeGreaterThanOrEqual(0);
}

/**
 * ErrorResponseの形式を検証する
 */
function validateErrorResponse(body: Record<string, unknown>): void {
  expect(body).toHaveProperty('error');
  expect(body).toHaveProperty('message');
  expect(typeof body.error).toBe('string');
  expect(typeof body.message).toBe('string');
}

describe('API Contract Tests', () => {
  let app: { request: (url: string) => Promise<Response> };

  beforeAll(async () => {
    app = (await import('../../src/index.js')).default;
  });

  describe('GET /api/search/postal-code', () => {
    it('正常レスポンスがSearchResponse形式に合致する', async () => {
      const res = await app.request('/api/search/postal-code?q=100');
      expect(res.status).toBe(200);
      const body = await res.json();
      validateSearchResponse(body);

      for (const entry of body.results) {
        validatePostalCodeEntry(entry);
      }
    });

    it('不正な入力で400 ErrorResponseを返す', async () => {
      const res = await app.request('/api/search/postal-code?q=abc');
      expect(res.status).toBe(400);
      const body = await res.json();
      validateErrorResponse(body);
    });

    it('ページネーションフィールドが正しい', async () => {
      const res = await app.request('/api/search/postal-code?q=100&limit=1&offset=0');
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.limit).toBe(1);
      expect(body.offset).toBe(0);
      expect(body.results).toHaveLength(1);
    });
  });

  describe('GET /api/search/address', () => {
    it('正常レスポンスがSearchResponse形式に合致する', async () => {
      const res = await app.request('/api/search/address?q=' + encodeURIComponent('千代田'));
      expect(res.status).toBe(200);
      const body = await res.json();
      validateSearchResponse(body);

      for (const entry of body.results) {
        validatePostalCodeEntry(entry);
      }
    });

    it('空クエリで400 ErrorResponseを返す', async () => {
      const res = await app.request('/api/search/address?q=');
      expect(res.status).toBe(400);
      const body = await res.json();
      validateErrorResponse(body);
    });
  });

  describe('GET /api/search/address-reading', () => {
    it('正常レスポンスがSearchResponse形式に合致する', async () => {
      const res = await app.request('/api/search/address-reading?q=' + encodeURIComponent('チヨダ'));
      expect(res.status).toBe(200);
      const body = await res.json();
      validateSearchResponse(body);

      for (const entry of body.results) {
        validatePostalCodeEntry(entry);
      }
    });

    it('空クエリで400 ErrorResponseを返す', async () => {
      const res = await app.request('/api/search/address-reading?q=');
      expect(res.status).toBe(400);
      const body = await res.json();
      validateErrorResponse(body);
    });
  });

  describe('GET /api/health', () => {
    it('HealthResponse形式に合致する', async () => {
      const res = await app.request('/api/health');
      expect(res.status).toBe(200);
      const body = await res.json();

      expect(body).toHaveProperty('status');
      expect(body).toHaveProperty('database');
      expect(['ok', 'degraded']).toContain(body.status);
      expect(body.database).toHaveProperty('connected');
      expect(body.database).toHaveProperty('recordCount');
      expect(typeof body.database.connected).toBe('boolean');
      expect(typeof body.database.recordCount).toBe('number');
    });
  });
});

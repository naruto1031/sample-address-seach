import Database from 'better-sqlite3';
import type { PostalCodeRow } from '../models/types.js';

let db: Database.Database | null = null;

/**
 * データベースのパスを取得する
 */
function getDatabasePath(): string {
  return process.env.DATABASE_PATH || 'data/postal_codes.db';
}

/**
 * データベース接続を取得する（シングルトン）
 */
export function getDatabase(): Database.Database {
  if (!db) {
    db = new Database(getDatabasePath(), { readonly: true });
    db.pragma('cache_size = -64000'); // 64MB cache
  }
  return db;
}

/**
 * データベース接続を閉じる
 */
export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
  }
}

/**
 * 郵便番号の前方一致検索
 */
export function queryPostalCodePrefix(
  prefix: string,
  limit: number,
  offset: number
): { rows: PostalCodeRow[]; total: number } {
  const database = getDatabase();
  const pattern = `${prefix}%`;

  const countStmt = database.prepare(
    'SELECT COUNT(*) as count FROM postal_codes WHERE postal_code LIKE ?'
  );
  const { count: total } = countStmt.get(pattern) as { count: number };

  const stmt = database.prepare(
    'SELECT * FROM postal_codes WHERE postal_code LIKE ? ORDER BY postal_code ASC LIMIT ? OFFSET ?'
  );
  const rows = stmt.all(pattern, limit, offset) as PostalCodeRow[];

  return { rows, total };
}

/**
 * 住所の全文検索（FTS5）
 */
export function queryAddressFts(
  query: string,
  limit: number,
  offset: number
): { rows: PostalCodeRow[]; total: number } {
  const database = getDatabase();
  const ftsQuery = `"${query.replace(/"/g, '""')}"`;

  const countStmt = database.prepare(
    `SELECT COUNT(*) as count FROM postal_codes pc
     JOIN postal_codes_fts fts ON pc.id = fts.rowid
     WHERE postal_codes_fts MATCH ?`
  );
  const { count: total } = countStmt.get(`address : ${ftsQuery}`) as { count: number };

  const stmt = database.prepare(
    `SELECT pc.* FROM postal_codes pc
     JOIN postal_codes_fts fts ON pc.id = fts.rowid
     WHERE postal_codes_fts MATCH ?
     ORDER BY pc.prefecture, pc.city, pc.town, pc.postal_code ASC
     LIMIT ? OFFSET ?`
  );
  const rows = stmt.all(`address : ${ftsQuery}`, limit, offset) as PostalCodeRow[];

  return { rows, total };
}

/**
 * 住所の読みの全文検索（FTS5）
 */
export function queryAddressReadingFts(
  query: string,
  limit: number,
  offset: number
): { rows: PostalCodeRow[]; total: number } {
  const database = getDatabase();
  const ftsQuery = `"${query.replace(/"/g, '""')}"`;

  const countStmt = database.prepare(
    `SELECT COUNT(*) as count FROM postal_codes pc
     JOIN postal_codes_fts fts ON pc.id = fts.rowid
     WHERE postal_codes_fts MATCH ?`
  );
  const { count: total } = countStmt.get(`address_kana : ${ftsQuery}`) as { count: number };

  const stmt = database.prepare(
    `SELECT pc.* FROM postal_codes pc
     JOIN postal_codes_fts fts ON pc.id = fts.rowid
     WHERE postal_codes_fts MATCH ?
     ORDER BY pc.prefecture_kana, pc.city_kana, pc.town_kana, pc.postal_code ASC
     LIMIT ? OFFSET ?`
  );
  const rows = stmt.all(`address_kana : ${ftsQuery}`, limit, offset) as PostalCodeRow[];

  return { rows, total };
}

/**
 * レコード数を取得する（ヘルスチェック用）
 */
export function getRecordCount(): number {
  const database = getDatabase();
  const stmt = database.prepare('SELECT COUNT(*) as count FROM postal_codes');
  const result = stmt.get() as { count: number };
  return result.count;
}

/**
 * データベースが接続可能か確認する
 */
export function isDatabaseConnected(): boolean {
  try {
    getRecordCount();
    return true;
  } catch {
    return false;
  }
}

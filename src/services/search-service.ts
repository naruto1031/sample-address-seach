import { queryPostalCodePrefix, queryAddressFts, queryAddressReadingFts } from '../db/database.js';
import { normalizePostalCode, normalizeAddressQuery, normalizeReadingQuery, normalizePaginationParams } from './normalize.js';
import type { PostalCodeEntry, PostalCodeRow, SearchResponse } from '../models/types.js';

/**
 * データベース行をAPIレスポンス型に変換する
 */
function rowToEntry(row: PostalCodeRow): PostalCodeEntry {
  return {
    postalCode: row.postal_code,
    address: {
      prefecture: row.prefecture,
      city: row.city,
      town: row.town,
    },
    addressReading: {
      prefecture: row.prefecture_kana,
      city: row.city_kana,
      town: row.town_kana,
    },
  };
}

/**
 * 郵便番号前方一致検索
 */
export function searchByPostalCode(
  query: string,
  limit: number,
  offset: number
): SearchResponse {
  const normalized = normalizePostalCode(query);
  if (normalized === null) {
    return { results: [], total: 0, limit, offset };
  }

  const { rows, total } = queryPostalCodePrefix(normalized, limit, offset);

  return {
    results: rows.map(rowToEntry),
    total,
    limit,
    offset,
  };
}

/**
 * 住所全文検索
 */
export function searchByAddress(
  query: string,
  limit: number,
  offset: number
): SearchResponse {
  const normalized = normalizeAddressQuery(query);
  if (normalized === null) {
    return { results: [], total: 0, limit, offset };
  }

  const { rows, total } = queryAddressFts(normalized, limit, offset);

  return {
    results: rows.map(rowToEntry),
    total,
    limit,
    offset,
  };
}

/**
 * 住所の読み全文検索
 */
export function searchByAddressReading(
  query: string,
  limit: number,
  offset: number
): SearchResponse {
  const normalized = normalizeReadingQuery(query);
  if (normalized === null) {
    return { results: [], total: 0, limit, offset };
  }

  const { rows, total } = queryAddressReadingFts(normalized, limit, offset);

  return {
    results: rows.map(rowToEntry),
    total,
    limit,
    offset,
  };
}

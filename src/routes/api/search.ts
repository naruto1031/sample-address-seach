import { Hono } from 'hono';
import { searchByPostalCode, searchByAddress, searchByAddressReading } from '../../services/search-service.js';
import { normalizePostalCode, normalizeAddressQuery, normalizeReadingQuery, normalizePaginationParams } from '../../services/normalize.js';
import type { ErrorResponse } from '../../models/types.js';

const search = new Hono();

/** 郵便番号前方一致検索 */
search.get('/postal-code', (c) => {
  const q = c.req.query('q') ?? '';
  const { limit, offset } = normalizePaginationParams(
    c.req.query('limit'),
    c.req.query('offset')
  );

  const normalized = normalizePostalCode(q);
  if (normalized === null) {
    const error: ErrorResponse = {
      error: 'INVALID_QUERY',
      message: '郵便番号は1〜7桁の数字で入力してください。ハイフンや空白は自動的に除去されます。',
    };
    return c.json(error, 400);
  }

  const result = searchByPostalCode(q, limit, offset);
  return c.json(result);
});

/** 住所全文検索 */
search.get('/address', (c) => {
  const q = c.req.query('q') ?? '';
  const { limit, offset } = normalizePaginationParams(
    c.req.query('limit'),
    c.req.query('offset')
  );

  const normalized = normalizeAddressQuery(q);
  if (normalized === null) {
    const error: ErrorResponse = {
      error: 'EMPTY_QUERY',
      message: '検索文字列を1文字以上入力してください。',
    };
    return c.json(error, 400);
  }

  const result = searchByAddress(q, limit, offset);
  return c.json(result);
});

/** 住所の読み全文検索 */
search.get('/address-reading', (c) => {
  const q = c.req.query('q') ?? '';
  const { limit, offset } = normalizePaginationParams(
    c.req.query('limit'),
    c.req.query('offset')
  );

  const normalized = normalizeReadingQuery(q);
  if (normalized === null) {
    const error: ErrorResponse = {
      error: 'EMPTY_QUERY',
      message: '検索文字列を1文字以上入力してください。',
    };
    return c.json(error, 400);
  }

  const result = searchByAddressReading(q, limit, offset);
  return c.json(result);
});

export default search;

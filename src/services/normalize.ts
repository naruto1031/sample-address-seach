import { normalizeToKatakana } from '../lib/kana.js';

/**
 * 郵便番号の正規化
 * ハイフン・空白を除去し、1〜7桁の数字か検証する
 * @returns 正規化された郵便番号文字列、または無効な場合は null
 */
export function normalizePostalCode(input: string): string | null {
  const stripped = input.replace(/[-\s\u3000]/g, '');
  if (!/^\d{1,7}$/.test(stripped)) {
    return null;
  }
  return stripped;
}

/**
 * 住所検索クエリの正規化
 * トリムして空でないか検証する
 * @returns 正規化された文字列、または無効な場合は null
 */
export function normalizeAddressQuery(input: string): string | null {
  const trimmed = input.trim();
  if (trimmed.length === 0) {
    return null;
  }
  return trimmed;
}

/**
 * 読み検索クエリの正規化
 * トリムし、空でないか検証し、カタカナに変換する
 * @returns カタカナに正規化された文字列、または無効な場合は null
 */
export function normalizeReadingQuery(input: string): string | null {
  const trimmed = input.trim();
  if (trimmed.length === 0) {
    return null;
  }
  return normalizeToKatakana(trimmed);
}

/**
 * ページネーションパラメータの正規化
 * limit: 1〜100（デフォルト20）
 * offset: 0以上（デフォルト0）
 */
export function normalizePaginationParams(
  limitInput?: string | number | null,
  offsetInput?: string | number | null
): { limit: number; offset: number } {
  let limit = 20;
  let offset = 0;

  if (limitInput != null) {
    const parsed = typeof limitInput === 'number' ? limitInput : parseInt(String(limitInput), 10);
    if (!isNaN(parsed)) {
      limit = Math.max(1, Math.min(100, parsed));
    }
  }

  if (offsetInput != null) {
    const parsed = typeof offsetInput === 'number' ? offsetInput : parseInt(String(offsetInput), 10);
    if (!isNaN(parsed)) {
      offset = Math.max(0, parsed);
    }
  }

  return { limit, offset };
}

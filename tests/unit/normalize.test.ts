import { describe, it, expect } from 'vitest';
import {
  normalizePostalCode,
  normalizeAddressQuery,
  normalizeReadingQuery,
  normalizePaginationParams,
} from '../../src/services/normalize.js';

describe('normalizePostalCode', () => {
  it('ハイフンを除去する', () => {
    expect(normalizePostalCode('100-0001')).toBe('1000001');
  });

  it('空白を除去する', () => {
    expect(normalizePostalCode('100 0001')).toBe('1000001');
  });

  it('全角空白を除去する', () => {
    expect(normalizePostalCode('100\u30000001')).toBe('1000001');
  });

  it('1桁の入力を受け付ける', () => {
    expect(normalizePostalCode('1')).toBe('1');
  });

  it('7桁の入力を受け付ける', () => {
    expect(normalizePostalCode('1000001')).toBe('1000001');
  });

  it('先頭0を保持する', () => {
    expect(normalizePostalCode('0010001')).toBe('0010001');
  });

  it('数字以外が含まれる場合はnullを返す', () => {
    expect(normalizePostalCode('abc')).toBeNull();
  });

  it('空文字列の場合はnullを返す', () => {
    expect(normalizePostalCode('')).toBeNull();
  });

  it('8桁以上の場合はnullを返す', () => {
    expect(normalizePostalCode('10000011')).toBeNull();
  });
});

describe('normalizeAddressQuery', () => {
  it('トリムして返す', () => {
    expect(normalizeAddressQuery('  東京都  ')).toBe('東京都');
  });

  it('空文字列の場合はnullを返す', () => {
    expect(normalizeAddressQuery('')).toBeNull();
  });

  it('空白のみの場合はnullを返す', () => {
    expect(normalizeAddressQuery('   ')).toBeNull();
  });

  it('有効な文字列はそのまま返す', () => {
    expect(normalizeAddressQuery('千代田区')).toBe('千代田区');
  });
});

describe('normalizeReadingQuery', () => {
  it('ひらがなをカタカナに変換する', () => {
    expect(normalizeReadingQuery('とうきょうと')).toBe('トウキョウト');
  });

  it('カタカナはそのまま返す', () => {
    expect(normalizeReadingQuery('トウキョウト')).toBe('トウキョウト');
  });

  it('空文字列の場合はnullを返す', () => {
    expect(normalizeReadingQuery('')).toBeNull();
  });

  it('空白のみの場合はnullを返す', () => {
    expect(normalizeReadingQuery('   ')).toBeNull();
  });

  it('半角カタカナを正規化する', () => {
    expect(normalizeReadingQuery('ﾄｳｷｮｳﾄ')).toBe('トウキョウト');
  });
});

describe('normalizePaginationParams', () => {
  it('デフォルト値を返す', () => {
    expect(normalizePaginationParams()).toEqual({ limit: 20, offset: 0 });
  });

  it('有効な値を受け付ける', () => {
    expect(normalizePaginationParams('50', '100')).toEqual({ limit: 50, offset: 100 });
  });

  it('limitを1〜100に制限する', () => {
    expect(normalizePaginationParams('0', '0')).toEqual({ limit: 1, offset: 0 });
    expect(normalizePaginationParams('200', '0')).toEqual({ limit: 100, offset: 0 });
  });

  it('offsetを0以上に制限する', () => {
    expect(normalizePaginationParams('20', '-5')).toEqual({ limit: 20, offset: 0 });
  });

  it('不正な値はデフォルトに戻す', () => {
    expect(normalizePaginationParams('abc', 'xyz')).toEqual({ limit: 20, offset: 0 });
  });

  it('数値型も受け付ける', () => {
    expect(normalizePaginationParams(30, 10)).toEqual({ limit: 30, offset: 10 });
  });

  it('nullはデフォルトに戻す', () => {
    expect(normalizePaginationParams(null, null)).toEqual({ limit: 20, offset: 0 });
  });
});

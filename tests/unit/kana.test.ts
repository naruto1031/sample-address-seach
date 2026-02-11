import { describe, it, expect } from 'vitest';
import { hiraganaToKatakana, katakanaToHiragana, normalizeToKatakana } from '../../src/lib/kana.js';

describe('hiraganaToKatakana', () => {
  it('ひらがなをカタカナに変換する', () => {
    expect(hiraganaToKatakana('とうきょうと')).toBe('トウキョウト');
  });

  it('カタカナはそのまま保持する', () => {
    expect(hiraganaToKatakana('トウキョウト')).toBe('トウキョウト');
  });

  it('混在入力を正しく変換する', () => {
    expect(hiraganaToKatakana('とうきょうトチヨダク')).toBe('トウキョウトチヨダク');
  });

  it('空文字列を処理する', () => {
    expect(hiraganaToKatakana('')).toBe('');
  });

  it('非カナ文字はそのまま通過する', () => {
    expect(hiraganaToKatakana('abc123')).toBe('abc123');
    expect(hiraganaToKatakana('東京都')).toBe('東京都');
  });
});

describe('katakanaToHiragana', () => {
  it('カタカナをひらがなに変換する', () => {
    expect(katakanaToHiragana('トウキョウト')).toBe('とうきょうと');
  });

  it('ひらがなはそのまま保持する', () => {
    expect(katakanaToHiragana('とうきょうと')).toBe('とうきょうと');
  });

  it('空文字列を処理する', () => {
    expect(katakanaToHiragana('')).toBe('');
  });
});

describe('normalizeToKatakana', () => {
  it('ひらがなをカタカナに正規化する', () => {
    expect(normalizeToKatakana('とうきょうと')).toBe('トウキョウト');
  });

  it('半角カタカナを全角カタカナに正規化する（NFKC）', () => {
    expect(normalizeToKatakana('ﾄｳｷｮｳﾄ')).toBe('トウキョウト');
  });

  it('全角カタカナはそのまま保持する', () => {
    expect(normalizeToKatakana('トウキョウト')).toBe('トウキョウト');
  });

  it('混合入力（ひらがな+半角カタカナ）を正規化する', () => {
    expect(normalizeToKatakana('とうきょうﾄ')).toBe('トウキョウト');
  });

  it('空文字列を処理する', () => {
    expect(normalizeToKatakana('')).toBe('');
  });

  it('非カナ文字はそのまま通過する', () => {
    expect(normalizeToKatakana('東京都')).toBe('東京都');
  });
});

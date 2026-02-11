/**
 * ひらがな↔カタカナ変換とNFKC正規化ユーティリティ
 */

/** ひらがなをカタカナに変換（Unicode +0x60） */
export function hiraganaToKatakana(str: string): string {
  return str.replace(/[\u3041-\u3096]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) + 0x60)
  );
}

/** カタカナをひらがなに変換（Unicode -0x60） */
export function katakanaToHiragana(str: string): string {
  return str.replace(/[\u30A1-\u30F6]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0x60)
  );
}

/**
 * カタカナに正規化する
 * 1. NFKC正規化（半角カタカナ→全角カタカナ等）
 * 2. ひらがな→カタカナ変換
 */
export function normalizeToKatakana(str: string): string {
  // NFKC正規化: 半角カタカナ→全角カタカナ、全角英数字→半角英数字 等
  const nfkc = str.normalize('NFKC');
  // ひらがな→カタカナ
  return hiraganaToKatakana(nfkc);
}

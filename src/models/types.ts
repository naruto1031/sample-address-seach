/** 住所（漢字表記） */
export interface Address {
  prefecture: string;
  city: string;
  town: string;
}

/** 住所の読み（全角カタカナ） */
export interface AddressReading {
  prefecture: string;
  city: string;
  town: string;
}

/** 1件の郵便番号情報 */
export interface PostalCodeEntry {
  postalCode: string;
  address: Address;
  addressReading: AddressReading;
}

/** 検索結果レスポンス */
export interface SearchResponse {
  results: PostalCodeEntry[];
  total: number;
  limit: number;
  offset: number;
}

/** エラーレスポンス */
export interface ErrorResponse {
  error: string;
  message: string;
}

/** ヘルスチェックレスポンス */
export interface HealthResponse {
  status: 'ok' | 'degraded';
  database: {
    connected: boolean;
    recordCount: number;
  };
}

/** 検索種別 */
export type SearchType = 'postal-code' | 'address' | 'address-reading';

/** データベース行の型 */
export interface PostalCodeRow {
  id: number;
  postal_code: string;
  prefecture: string;
  city: string;
  town: string;
  prefecture_kana: string;
  city_kana: string;
  town_kana: string;
}

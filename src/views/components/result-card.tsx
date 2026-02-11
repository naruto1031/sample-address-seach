import type { FC } from 'hono/jsx';
import type { PostalCodeEntry } from '../../models/types.js';

interface ResultCardProps {
  entry: PostalCodeEntry;
}

/**
 * 郵便番号を 〒NNN-NNNN 形式にフォーマットする
 */
function formatPostalCode(code: string): string {
  if (code.length === 7) {
    return `〒${code.slice(0, 3)}-${code.slice(3)}`;
  }
  return `〒${code}`;
}

export const ResultCard: FC<ResultCardProps> = ({ entry }) => {
  const { postalCode, address, addressReading } = entry;

  return (
    <div class="result-card">
      <div class="postal-code">{formatPostalCode(postalCode)}</div>
      <div class="address">
        {address.prefecture}{address.city}{address.town}
      </div>
      <div class="address-reading">
        {addressReading.prefecture} {addressReading.city} {addressReading.town}
      </div>
    </div>
  );
};

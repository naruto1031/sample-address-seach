import type { FC } from 'hono/jsx';
import type { SearchType } from '../../models/types.js';

interface PaginationProps {
  total: number;
  limit: number;
  offset: number;
  query: string;
  searchType: SearchType;
}

export const Pagination: FC<PaginationProps> = ({ total, limit, offset, query, searchType }) => {
  if (total <= limit) return null;

  const hasPrev = offset > 0;
  const hasNext = offset + limit < total;
  const start = offset + 1;
  const end = Math.min(offset + limit, total);

  const baseUrl = `/search?q=${encodeURIComponent(query)}&type=${searchType}&limit=${limit}`;

  return (
    <div class="pagination">
      {hasPrev ? (
        <a
          hx-get={`${baseUrl}&offset=${Math.max(0, offset - limit)}`}
          hx-target="#results"
          hx-swap="innerHTML"
          role="button"
        >
          前へ
        </a>
      ) : (
        <button disabled>前へ</button>
      )}
      <span class="page-info">{start}-{end} / {total}件</span>
      {hasNext ? (
        <a
          hx-get={`${baseUrl}&offset=${offset + limit}`}
          hx-target="#results"
          hx-swap="innerHTML"
          role="button"
        >
          次へ
        </a>
      ) : (
        <button disabled>次へ</button>
      )}
    </div>
  );
};

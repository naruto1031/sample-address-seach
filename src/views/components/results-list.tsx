import type { FC } from 'hono/jsx';
import type { SearchResponse, SearchType } from '../../models/types.js';
import { ResultCard } from './result-card.js';
import { Pagination } from './pagination.js';
import { EmptyState } from './empty-state.js';

interface ResultsListProps {
  response: SearchResponse;
  query: string;
  searchType: SearchType;
}

export const ResultsList: FC<ResultsListProps> = ({ response, query, searchType }) => {
  const { results, total, limit, offset } = response;

  if (results.length === 0) {
    return (
      <div id="results">
        <EmptyState hasQuery={query.length > 0} />
      </div>
    );
  }

  return (
    <div id="results">
      <div class="results-info">
        {offset + 1}-{Math.min(offset + limit, total)} / {total}件
      </div>
      {results.map((entry) => (
        <ResultCard entry={entry} />
      ))}
      <Pagination
        total={total}
        limit={limit}
        offset={offset}
        query={query}
        searchType={searchType}
      />
    </div>
  );
};

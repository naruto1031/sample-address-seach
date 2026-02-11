import type { FC } from 'hono/jsx';
import type { SearchResponse, SearchType } from '../models/types.js';
import { Layout } from './layout.js';
import { SearchForm } from './components/search-form.js';
import { ResultsList } from './components/results-list.js';

interface SearchPageProps {
  activeTab: SearchType;
  response?: SearchResponse;
  query?: string;
}

const emptyResponse: SearchResponse = {
  results: [],
  total: 0,
  limit: 20,
  offset: 0,
};

export const SearchPage: FC<SearchPageProps> = ({ activeTab, response, query }) => {
  return (
    <Layout title="郵便番号検索">
      <h1>郵便番号検索</h1>
      <SearchForm activeTab={activeTab} />
      <ResultsList
        response={response ?? emptyResponse}
        query={query ?? ''}
        searchType={activeTab}
      />
    </Layout>
  );
};

import { Hono } from 'hono';
import type { SearchType } from '../../models/types.js';
import { normalizePaginationParams } from '../../services/normalize.js';
import { searchByPostalCode, searchByAddress, searchByAddressReading } from '../../services/search-service.js';
import { SearchPage } from '../../views/search-page.js';
import { ResultsList } from '../../views/components/results-list.js';

const pages = new Hono();

/** 検索ページ（フルHTML） */
pages.get('/', (c) => {
  const tab = (c.req.query('tab') as SearchType) || 'postal-code';
  const validTabs: SearchType[] = ['postal-code', 'address', 'address-reading'];
  const activeTab = validTabs.includes(tab) ? tab : 'postal-code';

  return c.html(<SearchPage activeTab={activeTab} />);
});

/** 検索結果のHTML断片（htmx用） */
pages.get('/search', (c) => {
  const q = c.req.query('q') ?? '';
  const type = (c.req.query('type') as SearchType) || 'postal-code';
  const { limit, offset } = normalizePaginationParams(
    c.req.query('limit'),
    c.req.query('offset')
  );

  const validTypes: SearchType[] = ['postal-code', 'address', 'address-reading'];
  const searchType = validTypes.includes(type) ? type : 'postal-code';

  // 空のクエリの場合は空の結果を返す
  if (q.trim().length === 0) {
    return c.html(
      <ResultsList
        response={{ results: [], total: 0, limit, offset }}
        query=""
        searchType={searchType}
      />
    );
  }

  let response;
  switch (searchType) {
    case 'postal-code':
      response = searchByPostalCode(q, limit, offset);
      break;
    case 'address':
      response = searchByAddress(q, limit, offset);
      break;
    case 'address-reading':
      response = searchByAddressReading(q, limit, offset);
      break;
    default:
      response = searchByPostalCode(q, limit, offset);
  }

  return c.html(
    <ResultsList
      response={response}
      query={q}
      searchType={searchType}
    />
  );
});

export default pages;

import type { FC } from 'hono/jsx';
import type { SearchType } from '../../models/types.js';

interface SearchFormProps {
  activeTab: SearchType;
}

interface TabConfig {
  type: SearchType;
  label: string;
  placeholder: string;
}

const tabs: TabConfig[] = [
  { type: 'postal-code', label: '郵便番号', placeholder: '郵便番号を入力（例: 100-0001）' },
  { type: 'address', label: '住所', placeholder: '住所を入力（例: 東京都 千代田区）' },
  { type: 'address-reading', label: '読み', placeholder: '読みを入力（例: トウキョウト チヨダク）' },
];

export const SearchForm: FC<SearchFormProps> = ({ activeTab }) => {
  const activeConfig = tabs.find((t) => t.type === activeTab) ?? tabs[0];

  return (
    <div>
      <div class="tabs">
        {tabs.map((tab) => (
          <button
            class={`tab${tab.type === activeTab ? ' active' : ''}`}
            hx-get={`/?tab=${tab.type}`}
            hx-target="body"
            hx-swap="innerHTML"
            hx-push-url={`/?tab=${tab.type}`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div class="search-input-wrapper">
        <input
          type="text"
          class="search-input"
          name="q"
          placeholder={activeConfig.placeholder}
          autocomplete="off"
          hx-get="/search"
          hx-trigger="input changed delay:300ms, search"
          hx-target="#results"
          hx-swap="innerHTML"
          hx-include="this"
          hx-vals={JSON.stringify({ type: activeTab })}
        />
      </div>
    </div>
  );
};

import type { FC } from 'hono/jsx';

interface EmptyStateProps {
  hasQuery?: boolean;
}

export const EmptyState: FC<EmptyStateProps> = ({ hasQuery }) => {
  return (
    <div class="empty-state">
      <div class="icon">🔍</div>
      {hasQuery ? (
        <>
          <div class="message">検索結果が見つかりませんでした</div>
          <div class="hint">検索条件を変更するか、別の検索方法をお試しください</div>
        </>
      ) : (
        <>
          <div class="message">郵便番号または住所を入力してください</div>
          <div class="hint">上のタブで検索方法を切り替えられます</div>
        </>
      )}
    </div>
  );
};

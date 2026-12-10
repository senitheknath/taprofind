import React from 'react';
import { useStrings } from '@/content/useStrings';
import { Button } from './Button';
import { DataState } from './DataState';

export function PageFooter({
  more,
  loading,
  error,
  onMore,
}: {
  more: boolean;
  loading: boolean;
  error?: unknown;
  onMore(): unknown;
}) {
  const t = useStrings();
  if (loading || error) return <DataState loading={loading} error={error} onRetry={onMore} />;
  return more ? (
    <Button
      label={t.data.loadMore}
      variant="secondary"
      pill
      onPress={() => {
        void Promise.resolve(onMore()).catch(() => undefined);
      }}
    />
  ) : null;
}

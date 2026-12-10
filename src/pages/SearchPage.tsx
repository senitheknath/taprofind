import React, { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { queryClient } from '@/cache/queryClient';
import { clearRecentSearches } from '@/cache/recentSearches';
import { DataState } from '@/components/ui/DataState';
import { Icon } from '@/components/ui/Icon';
import { useStrings } from '@/content/useStrings';
import type { RecentSearch } from '@/domain/types';
import { GUEST_SCOPE } from '@/hooks/useBootstrap';
import { useCitizenSearch } from '@/hooks/useCitizenSearch';
import { usePopularSearches, useRecentSearches } from '@/hooks/useSearch';
import { useAuth } from '@/services/auth/AuthProvider';
import { useTheme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';
import { MAX_QUERY_LENGTH } from '@/utils/sanitizeQuery';

export default function SearchPage() {
  const theme = useTheme();
  const strings = useStrings();
  const navigate = useNavigate();
  const { user } = useAuth();
  const scope = user?.uid ?? GUEST_SCOPE;

  const [queryText, setQueryText] = useState('');
  const [tooShort, setTooShort] = useState(false);

  const { data: recentSearches = [] } = useRecentSearches();
  const suggestions = usePopularSearches();
  const popularSearches = suggestions.data ?? [];

  const { openResults } = useCitizenSearch();

  const handleSubmit = useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault();
      const submitted = openResults(queryText);
      if (!submitted && queryText.trim().length > 0) {
        setTooShort(true);
        return;
      }
      setTooShort(false);
    },
    [openResults, queryText],
  );

  const handleCancel = useCallback(() => {
    haptics.selection();
    setTooShort(false);
    if (queryText) {
      setQueryText('');
      return;
    }
    if (window.history.length > 1) {
      navigate(-1);
      return;
    }
    navigate('/');
  }, [queryText, navigate]);

  const handleClearRecent = useCallback(() => {
    haptics.selection();
    void clearRecentSearches(scope)
      .then(() => queryClient.invalidateQueries({ queryKey: [scope, 'recent'] }))
      .catch(() => undefined);
  }, [scope]);

  const handleSelectRecent = useCallback(
    (item: RecentSearch) => {
      haptics.selection();
      setTooShort(false);
      openResults(item.query);
    },
    [openResults],
  );

  return (
    <div className="flex flex-1 flex-col pb-24" style={{ backgroundColor: theme.colors.bgCanvas }}>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 pt-4">
        {/* Top Search Input + Cancel */}
        <form onSubmit={handleSubmit} className="flex items-center gap-3">
          <div
            className="flex min-h-[48px] flex-1 items-center gap-2 rounded-2xl border pr-1.5 pl-4"
            style={{
              backgroundColor: theme.colors.bgSurface,
              borderColor: theme.colors.borderSubtle,
            }}
          >
            <Icon name="Search" size={theme.sizes.iconMd} color={theme.colors.actionPrimary} />
            <input
              type="search"
              autoFocus
              value={queryText}
              onChange={(e) => {
                setQueryText(e.target.value);
                if (tooShort) setTooShort(false);
              }}
              placeholder={strings.header.searchPlaceholder}
              maxLength={MAX_QUERY_LENGTH}
              aria-label={strings.tabs.search}
              className="min-h-[44px] flex-1 bg-transparent text-[15px] outline-none"
              style={{ color: theme.colors.textPrimary }}
            />
            {queryText.trim().length > 0 ? (
              <button
                type="submit"
                aria-label={strings.header.submitSearchA11y}
                className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[14px] transition-opacity hover:opacity-90"
                style={{ backgroundColor: theme.colors.actionPrimary }}
              >
                <Icon name="ArrowUpRight" size={theme.sizes.iconSm} color={theme.colors.textOnPrimary} />
              </button>
            ) : null}
          </div>
          <button
            type="button"
            onClick={handleCancel}
            aria-label={strings.common.cancel}
            className="inline-flex min-h-[44px] cursor-pointer items-center px-1 text-[15px] font-medium transition-opacity hover:opacity-75"
            style={{ color: theme.colors.textLink }}
          >
            {strings.common.cancel}
          </button>
        </form>

        {tooShort ? <DataState message={strings.data.minQuery} /> : null}

        {/* Recent Searches */}
        {recentSearches.length > 0 ? (
          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold" style={{ color: theme.colors.textPrimary }}>
                {strings.search.recentSearchesTitle}
              </h2>
              <button
                type="button"
                onClick={handleClearRecent}
                aria-label={strings.search.clearRecent}
                className="inline-flex min-h-[44px] cursor-pointer items-center pl-3 text-[13px] font-medium transition-opacity hover:opacity-75"
                style={{ color: theme.colors.textLink }}
              >
                {strings.search.clearRecent}
              </button>
            </div>
            <div>
              {recentSearches.map((item, idx) => (
                <div key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleSelectRecent(item)}
                    aria-label={item.query}
                    className="flex min-h-[48px] w-full cursor-pointer items-center gap-3 py-2 text-left transition-opacity hover:opacity-80"
                  >
                    <Icon name="Clock" size={theme.sizes.iconMd} color={theme.colors.textMuted} />
                    <span className="flex-1 truncate text-[15px]" style={{ color: theme.colors.textPrimary }}>
                      {item.query}
                    </span>
                  </button>
                  {idx < recentSearches.length - 1 ? (
                    <div className="h-px" style={{ backgroundColor: theme.colors.borderSubtle }} />
                  ) : null}
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Suggested Searches */}
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold" style={{ color: theme.colors.textPrimary }}>
            {strings.search.popularSearchesTitle}
          </h2>
          <DataState
            loading={suggestions.isPending}
            error={suggestions.error}
            onRetry={suggestions.refresh}
            offline={suggestions.resource?.offline}
            empty={suggestions.isSuccess && !popularSearches.length}
          />
          <div className="flex flex-wrap gap-2">
            {popularSearches.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  haptics.selection();
                  openResults(item.query);
                }}
                aria-label={item.label}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border px-4 py-2.5 text-[13px] font-medium transition-opacity hover:opacity-80"
                style={{
                  backgroundColor: theme.colors.bgSurface,
                  borderColor: theme.colors.borderSubtle,
                  color: theme.colors.textPrimary,
                }}
              >
                <Icon name="TrendingUp" size={theme.sizes.iconSm} color={theme.colors.actionPrimary} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

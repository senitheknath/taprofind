import React, { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { NewsCard } from '@/components/features/NewsCard';
import { AppHeader } from '@/components/ui/AppHeader';
import { Icon } from '@/components/ui/Icon';
import { useStrings } from '@/content/useStrings';
import type { NewsArticle } from '@/domain/news';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useNewsBookmarks } from '@/hooks/useNewsBookmarks';
import { useTheme } from '@/theme/useTheme';
import { safeOpenNewsUrl } from '@/utils/newsUrl';
import { MAX_QUERY_LENGTH } from '@/utils/sanitizeQuery';

export default function NewsBookmarksPage() {
  const theme = useTheme();
  const strings = useStrings();
  const navigate = useNavigate();
  const bookmarks = useNewsBookmarks();

  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query, 200);
  const normalizedQuery = debouncedQuery.normalize('NFC').trim().toLowerCase();

  const filteredItems = useMemo(() => {
    if (!normalizedQuery) return bookmarks.items;
    return bookmarks.items.filter((article) => {
      const categoryLabel = strings.news.categories[article.categoryKey] ?? article.category;
      const haystack = [article.title, article.description ?? '', categoryLabel, article.category]
        .join(' ')
        .normalize('NFC')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [bookmarks.items, normalizedQuery, strings.news.categories]);

  const handleOpenArticle = useCallback(
    (article: NewsArticle) => {
      void safeOpenNewsUrl(article.articleUrl).then((opened) => {
        if (!opened && typeof window !== 'undefined') window.alert(strings.data.linkUnavailable);
      });
    },
    [strings.data.linkUnavailable],
  );

  return (
    <div
      className="flex min-h-screen flex-col pb-10"
      style={{ backgroundColor: theme.colors.bgCanvas }}
    >
      <AppHeader
        title={strings.news.bookmarksTitle}
        subtitle={strings.news.bookmarksSubtitle}
        onBackPress={() => {
          if (window.history.length > 1) navigate(-1);
          else navigate('/news', { replace: true });
        }}
      />

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-3 px-4 pt-3">
        {bookmarks.items.length > 0 ? (
          <div
            className="flex min-h-[44px] items-center gap-2 rounded-2xl border pr-1 pl-3"
            style={{
              backgroundColor: theme.colors.bgSurface,
              borderColor: theme.colors.borderSubtle,
            }}
          >
            <Icon name="Search" size={theme.sizes.iconSm} color={theme.colors.textMuted} />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={strings.news.bookmarksSearchPlaceholder}
              maxLength={MAX_QUERY_LENGTH}
              aria-label={strings.news.bookmarksSearchPlaceholder}
              className="min-h-[44px] flex-1 bg-transparent text-[15px] outline-none"
              style={{ color: theme.colors.textPrimary }}
            />
            {query.length > 0 ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={strings.news.clearSearchA11y}
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center"
              >
                <Icon name="Close" size={theme.sizes.iconSm} color={theme.colors.textMuted} />
              </button>
            ) : null}
          </div>
        ) : null}

        {filteredItems.length > 0 ? (
          <div
            className="overflow-hidden rounded-3xl border"
            style={{
              backgroundColor: theme.colors.bgSurface,
              borderColor: theme.colors.borderSubtle,
            }}
          >
            {filteredItems.map((article, idx) => (
              <div key={article.id}>
                <NewsCard
                  article={article}
                  bookmarked
                  onPress={handleOpenArticle}
                  onToggleBookmark={(a) => bookmarks.remove(a.id)}
                />
                {idx < filteredItems.length - 1 ? (
                  <div
                    className="ml-4 h-px"
                    style={{ backgroundColor: theme.colors.borderSubtle }}
                  />
                ) : null}
              </div>
            ))}
          </div>
        ) : (
          <div
            className="mt-4 flex flex-col items-center gap-3 rounded-3xl border p-6 text-center"
            style={{
              backgroundColor: theme.colors.bgSurface,
              borderColor: theme.colors.borderSubtle,
            }}
          >
            <div
              className="flex h-[52px] w-[52px] items-center justify-center rounded-full"
              style={{ backgroundColor: theme.colors.brand100 }}
            >
              <Icon name="Bookmark" size={theme.sizes.iconLg} color={theme.colors.actionPrimary} />
            </div>
            <p className="text-[15px]" style={{ color: theme.colors.textSecondary }}>
              {normalizedQuery ? strings.news.emptySearch : strings.news.emptyBookmarks}
            </p>
          </div>
        )}

        {filteredItems.length > 0 ? (
          <p className="pt-2 text-center text-xs" style={{ color: theme.colors.textMuted }}>
            {strings.news.departmentAttribution}
          </p>
        ) : null}
      </main>
    </div>
  );
}

import React, { useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '@/components/ui/Icon';
import { useStrings } from '@/content/useStrings';
import type { NewsArticle } from '@/domain/news';
import { useNewsBookmarks } from '@/hooks/useNewsBookmarks';
import { useNewsFeed } from '@/hooks/useNewsFeed';
import { useTheme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';
import { safeOpenNewsUrl } from '@/utils/newsUrl';
import { NewsCard } from './NewsCard';
import { NewsSkeleton } from './NewsSkeleton';

const HOME_PREVIEW_COUNT = 3;

export function HomeNewsSection() {
  const theme = useTheme();
  const strings = useStrings();
  const navigate = useNavigate();
  const feed = useNewsFeed();
  const bookmarks = useNewsBookmarks();

  const previewItems = useMemo(
    () => feed.articles.slice(0, HOME_PREVIEW_COUNT),
    [feed.articles],
  );

  const handleOpenArticle = useCallback(
    (article: NewsArticle) => {
      void safeOpenNewsUrl(article.articleUrl).then((opened) => {
        if (!opened && typeof window !== 'undefined') window.alert(strings.data.linkUnavailable);
      });
    },
    [strings.data.linkUnavailable],
  );

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2
          className="flex-1 text-lg font-semibold"
          style={{ color: theme.colors.textPrimary }}
        >
          {strings.news.homeSectionTitle}
        </h2>
        <button
          type="button"
          onClick={() => {
            haptics.selection();
            navigate('/news');
          }}
          aria-label={strings.news.viewAll}
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-0.5 pl-2 text-[13px] font-semibold transition-opacity hover:opacity-75"
          style={{ color: theme.colors.actionPrimary }}
        >
          <span>{strings.news.viewAll}</span>
          <Icon name="ChevronRight" size={theme.sizes.iconXs} color={theme.colors.actionPrimary} />
        </button>
      </div>

      {feed.isPending ? (
        <NewsSkeleton count={3} />
      ) : previewItems.length > 0 ? (
        <div
          className="overflow-hidden rounded-3xl border"
          style={{
            backgroundColor: theme.colors.bgSurface,
            borderColor: theme.colors.borderSubtle,
          }}
        >
          {previewItems.map((article, idx) => (
            <div key={article.id}>
              <NewsCard
                article={article}
                variant="compact"
                bookmarked={bookmarks.isBookmarked(article.id)}
                onPress={handleOpenArticle}
                onToggleBookmark={bookmarks.toggle}
              />
              {idx < previewItems.length - 1 ? (
                <div
                  className="ml-3 h-px"
                  style={{ backgroundColor: theme.colors.borderSubtle }}
                />
              ) : null}
            </div>
          ))}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            haptics.selection();
            navigate('/news');
          }}
          aria-label={strings.news.headerTitle}
          className="flex min-h-[60px] w-full cursor-pointer items-center gap-3 rounded-3xl border p-4 text-left transition-opacity hover:opacity-85"
          style={{
            backgroundColor: theme.colors.bgSurface,
            borderColor: theme.colors.borderSubtle,
          }}
        >
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
            style={{ backgroundColor: theme.colors.brand100 }}
          >
            <Icon name="Newspaper" size={theme.sizes.iconSm} color={theme.colors.actionPrimary} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold" style={{ color: theme.colors.textPrimary }}>
              {strings.news.headerTitle}
            </p>
            <p className="line-clamp-2 text-[12.5px]" style={{ color: theme.colors.textMuted }}>
              {strings.news.departmentAttribution}
            </p>
          </div>
          <Icon name="ChevronRight" size={theme.sizes.iconSm} color={theme.colors.textMuted} />
        </button>
      )}
    </section>
  );
}

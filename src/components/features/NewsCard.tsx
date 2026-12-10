import React, { useMemo } from 'react';
import { Icon } from '@/components/ui/Icon';
import { useStrings } from '@/content/useStrings';
import { NEWS_CONTENT_POLICY, type NewsArticle } from '@/domain/news';
import { useTheme } from '@/theme/useTheme';
import { formatNewsDate } from '@/utils/formatNewsDate';
import { haptics } from '@/utils/haptics';
import { NewsThumbnail } from './NewsThumbnail';

export interface NewsCardProps {
  article: NewsArticle;
  bookmarked: boolean;
  onPress: (article: NewsArticle) => void;
  onToggleBookmark: (article: NewsArticle) => void;
  variant?: 'default' | 'compact';
}

export const NewsCard = React.memo(function NewsCard({
  article,
  bookmarked,
  onPress,
  onToggleBookmark,
  variant = 'default',
}: NewsCardProps) {
  const theme = useTheme();
  const strings = useStrings();
  const compact = variant === 'compact';

  const categoryLabel =
    strings.news.categories[article.categoryKey] ?? article.category;
  const formattedDate = useMemo(
    () => formatNewsDate(article.publishedAt, strings.news.time),
    [article.publishedAt, strings.news.time],
  );
  const showDescription =
    !compact && NEWS_CONTENT_POLICY.allowDescriptionPreviews && !!article.description;

  const accessibilitySummary = [
    article.title,
    categoryLabel,
    formattedDate,
    strings.news.sourceAttribution,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div
      className={`flex items-start gap-1 ${compact ? 'py-2.5 pr-1 pl-3' : 'py-3 pr-1 pl-4'}`}
      style={{ backgroundColor: theme.colors.bgSurface }}
    >
      <button
        type="button"
        onClick={() => {
          haptics.selection();
          onPress(article);
        }}
        aria-label={accessibilitySummary}
        className="flex min-h-[44px] min-w-0 flex-1 cursor-pointer items-start gap-3 text-left transition-opacity hover:opacity-85"
      >
        <NewsThumbnail
          imageUrl={article.imageUrl}
          categoryKey={article.categoryKey}
          compact={compact}
        />
        <div className="min-w-0 flex-1 space-y-1">
          <h3
            className={`line-clamp-2 font-semibold ${compact ? 'text-[13.5px] leading-5' : 'text-base leading-6'}`}
            style={{ color: theme.colors.textPrimary }}
          >
            {article.title}
          </h3>

          {showDescription ? (
            <p className="line-clamp-2 text-[12.5px] leading-5" style={{ color: theme.colors.textMuted }}>
              {article.description}
            </p>
          ) : null}

          <div className="flex items-center gap-1 pt-0.5 text-xs">
            <span className="truncate font-semibold" style={{ color: theme.colors.actionPrimary }}>
              {categoryLabel}
            </span>
            {formattedDate ? (
              <>
                <span style={{ color: theme.colors.textMuted }}>·</span>
                <span className="shrink-0 tabular-nums" style={{ color: theme.colors.textMuted }}>
                  {formattedDate}
                </span>
              </>
            ) : null}
          </div>
        </div>
      </button>

      <button
        type="button"
        onClick={() => {
          haptics.selection();
          onToggleBookmark(article);
        }}
        aria-pressed={bookmarked}
        aria-label={
          bookmarked
            ? `${strings.news.bookmarkRemoveA11y}: ${article.title}`
            : `${strings.news.bookmarkAddA11y}: ${article.title}`
        }
        className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-opacity hover:opacity-75"
      >
        <Icon
          name="Bookmark"
          size={theme.sizes.iconMd}
          color={bookmarked ? theme.colors.actionPrimary : theme.colors.textMuted}
          strokeWidth={bookmarked ? 2.4 : 1.6}
        />
      </button>
    </div>
  );
});

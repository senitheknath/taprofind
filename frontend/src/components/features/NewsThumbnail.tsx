import React, { useMemo, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { NEWS_CONTENT_POLICY, type NewsCategoryKey } from '@/domain/news';
import type { IconName } from '@/domain/types';
import { useTheme } from '@/theme/useTheme';
import { validateNewsImageUrl } from '@/utils/newsUrl';

export interface NewsThumbnailProps {
  imageUrl: string | null;
  categoryKey: Exclude<NewsCategoryKey, 'all'>;
  compact?: boolean;
  alt?: string;
}

function resolveCategoryFallbackIcon(categoryKey: Exclude<NewsCategoryKey, 'all'>): IconName {
  switch (categoryKey) {
    case 'economy_development':
      return 'BarChart';
    case 'parliament':
    case 'cabinet_decisions':
      return 'Scale';
    case 'district_news':
      return 'MapPin';
    case 'press_releases':
      return 'FileText';
    case 'foreign_affairs':
      return 'Globe';
    case 'sports':
      return 'TrendingUp';
    default:
      return 'Newspaper';
  }
}

export const NewsThumbnail = React.memo(function NewsThumbnail({
  imageUrl,
  categoryKey,
  compact = false,
  alt,
}: NewsThumbnailProps) {
  const theme = useTheme();
  const validatedUrl = useMemo(
    () => (NEWS_CONTENT_POLICY.allowImagePreviews && imageUrl ? validateNewsImageUrl(imageUrl) : null),
    [imageUrl],
  );
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const failed = !!validatedUrl && failedUrl === validatedUrl;
  const dim = compact ? 76 : 92;

  if (!validatedUrl || failed) {
    return (
      <div
        aria-hidden="true"
        className="flex shrink-0 items-center justify-center rounded-[14px] border"
        style={{
          width: dim,
          height: dim,
          backgroundColor: theme.colors.brand100,
          borderColor: theme.colors.borderSubtle,
        }}
      >
        <Icon
          name={resolveCategoryFallbackIcon(categoryKey)}
          size={compact ? theme.sizes.iconMd : theme.sizes.iconLg}
          color={theme.colors.actionPrimary}
        />
      </div>
    );
  }

  return (
    <img
      data-testid="news-thumbnail-image"
      src={validatedUrl}
      alt={alt ?? ''}
      loading="lazy"
      className="shrink-0 rounded-[14px] object-cover"
      style={{
        width: dim,
        height: dim,
        backgroundColor: theme.colors.bgInset,
      }}
      onError={() => setFailedUrl(validatedUrl)}
    />
  );
});

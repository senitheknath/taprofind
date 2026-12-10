import React, { useMemo, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui/Icon';
import { NEWS_CONTENT_POLICY, type NewsCategoryKey } from '@/domain/news';
import type { IconName } from '@/domain/types';
import { useTheme, type Theme } from '@/theme/useTheme';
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

/**
 * Fixed-aspect rounded thumbnail for News.lk cards.
 * Validates HTTPS official News.lk image URLs and falls back cleanly to a local category icon.
 */
export const NewsThumbnail = React.memo(function NewsThumbnail({
  imageUrl,
  categoryKey,
  compact = false,
  alt,
}: NewsThumbnailProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const validatedUrl = useMemo(
    () => (NEWS_CONTENT_POLICY.allowImagePreviews && imageUrl ? validateNewsImageUrl(imageUrl) : null),
    [imageUrl],
  );
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const failed = !!validatedUrl && failedUrl === validatedUrl;
  const sizeStyle = compact ? styles.compactFrame : styles.defaultFrame;

  if (!validatedUrl || failed) {
    return (
      <View
        style={[styles.fallback, sizeStyle]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Icon
          name={resolveCategoryFallbackIcon(categoryKey)}
          size={compact ? theme.sizes.iconMd : theme.sizes.iconLg}
          color={theme.colors.actionPrimary}
        />
      </View>
    );
  }

  return (
    <Image
      testID="news-thumbnail-image"
      source={{ uri: validatedUrl }}
      style={[styles.image, sizeStyle]}
      resizeMode="cover"
      accessibilityIgnoresInvertColors
      accessible={!!alt}
      accessibilityLabel={alt}
      onError={() => setFailedUrl(validatedUrl)}
    />
  );
});

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    defaultFrame: {
      width: 92,
      height: 92,
      borderRadius: theme.radius.md,
    },
    compactFrame: {
      width: 76,
      height: 76,
      borderRadius: theme.radius.md,
    },
    image: {
      backgroundColor: theme.colors.bgInset,
      flexShrink: 0,
    },
    fallback: {
      backgroundColor: theme.colors.brand100,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
  });
  return styles;
}

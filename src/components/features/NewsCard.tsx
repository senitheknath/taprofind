import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/ui/Icon';
import { useStrings } from '@/content/useStrings';
import { NEWS_CONTENT_POLICY, type NewsArticle } from '@/domain/news';
import { useTheme, type Theme } from '@/theme/useTheme';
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

/**
 * Editorial horizontal news card modeled on compact mobile news readers:
 * - Left: fixed rounded square thumbnail (with local fallback illustration)
 * - Right: 2-line headline, optional 2-line description, colored category + relative date
 * - Independent 44x44 bookmark toggle
 */
export const NewsCard = React.memo(function NewsCard({
  article,
  bookmarked,
  onPress,
  onToggleBookmark,
  variant = 'default',
}: NewsCardProps) {
  const theme = useTheme();
  const strings = useStrings();
  const styles = useMemo(() => createStyles(theme), [theme]);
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
    <View style={[styles.row, compact && styles.compactRow]}>
      <Pressable
        onPress={() => {
          haptics.selection();
          onPress(article);
        }}
        accessibilityRole="button"
        accessibilityLabel={accessibilitySummary}
        style={({ pressed }) => [styles.mainPressable, pressed && styles.pressed]}
      >
        <NewsThumbnail
          imageUrl={article.imageUrl}
          categoryKey={article.categoryKey}
          compact={compact}
        />
        <View style={styles.content}>
          <Text numberOfLines={2} style={compact ? styles.compactTitle : styles.title}>
            {article.title}
          </Text>

          {showDescription ? (
            <Text numberOfLines={2} style={styles.description}>
              {article.description}
            </Text>
          ) : null}

          <View style={styles.metaRow}>
            <Text numberOfLines={1} style={styles.categoryText}>
              {categoryLabel}
            </Text>
            {formattedDate ? (
              <>
                <Text style={styles.metaDot}>·</Text>
                <Text numberOfLines={1} style={styles.dateText}>
                  {formattedDate}
                </Text>
              </>
            ) : null}
          </View>
        </View>
      </Pressable>

      <Pressable
        onPress={() => {
          haptics.selection();
          onToggleBookmark(article);
        }}
        accessibilityRole="button"
        accessibilityState={{ selected: bookmarked }}
        accessibilityLabel={
          bookmarked
            ? `${strings.news.bookmarkRemoveA11y}: ${article.title}`
            : `${strings.news.bookmarkAddA11y}: ${article.title}`
        }
        style={({ pressed }) => [styles.bookmarkBtn, pressed && styles.pressed]}
      >
        <Icon
          name="Bookmark"
          size={theme.sizes.iconMd}
          color={bookmarked ? theme.colors.actionPrimary : theme.colors.textMuted}
          strokeWidth={bookmarked ? 2.4 : 1.6}
        />
      </Pressable>
    </View>
  );
});

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      backgroundColor: theme.colors.bgSurface,
      paddingLeft: theme.spacing.lg,
      paddingRight: theme.spacing.xs,
      paddingVertical: theme.spacing.md,
      gap: theme.spacing.xs,
    },
    compactRow: {
      paddingLeft: theme.spacing.md,
      paddingRight: theme.spacing.xs,
      paddingVertical: theme.spacing.sm + theme.spacing.xxs,
    },
    mainPressable: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.md,
      minHeight: theme.spacing.tapMin,
    },
    content: {
      flex: 1,
      minWidth: 0,
      gap: theme.spacing.xs,
    },
    title: {
      ...theme.typography.cardTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    compactTitle: {
      ...theme.typography.agency,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    description: {
      ...theme.typography.caption,
      color: theme.colors.textMuted,
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      paddingTop: theme.spacing.xxs,
    },
    categoryText: {
      ...theme.typography.meta,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.actionPrimary,
      flexShrink: 1,
    },
    metaDot: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
    },
    dateText: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
      fontVariant: ['tabular-nums'],
    },
    bookmarkBtn: {
      width: theme.spacing.tapMin,
      height: theme.spacing.tapMin,
      borderRadius: theme.radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    pressed: {
      opacity: 0.72,
    },
  });
  return styles;
}

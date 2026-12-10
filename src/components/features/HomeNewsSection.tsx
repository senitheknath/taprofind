import React, { useCallback, useMemo } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Icon } from '@/components/ui/Icon';
import { useStrings } from '@/content/useStrings';
import type { NewsArticle } from '@/domain/news';
import { useNewsBookmarks } from '@/hooks/useNewsBookmarks';
import { useNewsFeed } from '@/hooks/useNewsFeed';
import { useTheme, type Theme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';
import { safeOpenNewsUrl } from '@/utils/newsUrl';
import { NewsCard } from './NewsCard';
import { NewsSkeleton } from './NewsSkeleton';

const HOME_PREVIEW_COUNT = 3;

/**
 * Compact "Latest Government News" preview section embedded on the mobile Home screen.
 * Intentionally hidden on Web (`Platform.OS === 'web'`).
 */
export function HomeNewsSection() {
  const theme = useTheme();
  const strings = useStrings();
  const router = useRouter();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const feed = useNewsFeed();
  const bookmarks = useNewsBookmarks();

  const previewItems = useMemo(
    () => feed.articles.slice(0, HOME_PREVIEW_COUNT),
    [feed.articles],
  );

  const handleOpenArticle = useCallback(
    (article: NewsArticle) => {
      void safeOpenNewsUrl(article.articleUrl).then((opened) => {
        if (!opened) Alert.alert(strings.data.linkUnavailable);
      });
    },
    [strings.data.linkUnavailable],
  );

  if (Platform.OS === 'web') {
    return null;
  }

  return (
    <View style={styles.sectionBlock}>
      <View style={styles.headerRow}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          {strings.news.homeSectionTitle}
        </Text>
        <Pressable
          onPress={() => {
            haptics.selection();
            router.navigate('/(tabs)/news');
          }}
          accessibilityRole="button"
          accessibilityLabel={strings.news.viewAll}
          style={({ pressed }) => [styles.viewAllBtn, pressed && styles.pressed]}
        >
          <Text maxFontSizeMultiplier={1.2} style={styles.viewAllText}>
            {strings.news.viewAll}
          </Text>
          <Icon name="ChevronRight" size={theme.sizes.iconXs} color={theme.colors.actionPrimary} />
        </Pressable>
      </View>

      {feed.isPending ? (
        <NewsSkeleton count={3} />
      ) : previewItems.length > 0 ? (
        <View style={styles.listCard}>
          {previewItems.map((article, idx) => (
            <View key={article.id}>
              <NewsCard
                article={article}
                variant="compact"
                bookmarked={bookmarks.isBookmarked(article.id)}
                onPress={handleOpenArticle}
                onToggleBookmark={bookmarks.toggle}
              />
              {idx < previewItems.length - 1 ? <View style={styles.divider} /> : null}
            </View>
          ))}
        </View>
      ) : (
        <Pressable
          onPress={() => {
            haptics.selection();
            router.navigate('/(tabs)/news');
          }}
          accessibilityRole="button"
          accessibilityLabel={strings.news.headerTitle}
          style={({ pressed }) => [styles.fallbackCard, pressed && styles.pressed]}
        >
          <View style={styles.fallbackIconCircle}>
            <Icon name="Newspaper" size={theme.sizes.iconSm} color={theme.colors.actionPrimary} />
          </View>
          <View style={styles.fallbackCopy}>
            <Text style={styles.fallbackTitle}>{strings.news.headerTitle}</Text>
            <Text numberOfLines={2} style={styles.fallbackSubtitle}>
              {strings.news.departmentAttribution}
            </Text>
          </View>
          <Icon name="ChevronRight" size={theme.sizes.iconSm} color={theme.colors.textMuted} />
        </Pressable>
      )}
    </View>
  );
}

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    sectionBlock: {
      gap: theme.spacing.md,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.sm,
    },
    sectionTitle: {
      ...theme.typography.screenTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
      flex: 1,
    },
    viewAllBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xxs,
      minHeight: theme.spacing.tapMin,
      paddingLeft: theme.spacing.sm,
    },
    viewAllText: {
      ...theme.typography.agency,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.actionPrimary,
    },
    listCard: {
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.xl,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      overflow: 'hidden',
    },
    divider: {
      height: theme.border.hairline,
      backgroundColor: theme.colors.borderSubtle,
      marginLeft: theme.spacing.md,
    },
    fallbackCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.xl,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      padding: theme.spacing.lg,
      minHeight: theme.spacing.tapMin + theme.spacing.lg,
    },
    fallbackIconCircle: {
      width: theme.sizes.avatarSm,
      height: theme.sizes.avatarSm,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.brand100,
      alignItems: 'center',
      justifyContent: 'center',
    },
    fallbackCopy: {
      flex: 1,
      gap: theme.spacing.xxs,
    },
    fallbackTitle: {
      ...theme.typography.cardTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    fallbackSubtitle: {
      ...theme.typography.caption,
      color: theme.colors.textMuted,
    },
    pressed: {
      opacity: 0.72,
    },
  });
  return styles;
}

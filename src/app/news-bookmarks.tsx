import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { NewsCard } from '@/components/features/NewsCard';
import { AppHeader } from '@/components/ui/AppHeader';
import { Icon } from '@/components/ui/Icon';
import { useStrings } from '@/content/useStrings';
import type { NewsArticle } from '@/domain/news';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useNewsBookmarks } from '@/hooks/useNewsBookmarks';
import { useTheme, type Theme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';
import { safeOpenNewsUrl } from '@/utils/newsUrl';
import { MAX_QUERY_LENGTH } from '@/utils/sanitizeQuery';

export default function NewsBookmarksScreen() {
  if (Platform.OS === 'web') {
    return <Redirect href="/(tabs)" />;
  }
  return <NativeNewsBookmarksScreen />;
}

function NativeNewsBookmarksScreen() {
  const theme = useTheme();
  const strings = useStrings();
  const router = useRouter();
  const styles = useMemo(() => createStyles(theme), [theme]);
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
        if (!opened) Alert.alert(strings.data.linkUnavailable);
      });
    },
    [strings.data.linkUnavailable],
  );

  const renderItem = useCallback(
    ({ item }: { item: NewsArticle }) => (
      <NewsCard
        article={item}
        bookmarked
        onPress={handleOpenArticle}
        onToggleBookmark={(article) => bookmarks.remove(article.id)}
      />
    ),
    [bookmarks, handleOpenArticle],
  );

  const renderSeparator = useCallback(() => <View style={styles.divider} />, [styles.divider]);

  return (
    <View style={styles.screen}>
      <AppHeader
        title={strings.news.bookmarksTitle}
        subtitle={strings.news.bookmarksSubtitle}
        onBackPress={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/(tabs)/news');
        }}
      />

      {bookmarks.items.length > 0 ? (
        <View style={styles.searchWrap}>
          <View style={styles.searchCard}>
            <Icon name="Search" size={theme.sizes.iconSm} color={theme.colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={strings.news.bookmarksSearchPlaceholder}
              placeholderTextColor={theme.colors.textMuted}
              keyboardAppearance={theme.mode}
              returnKeyType="search"
              autoCorrect={false}
              autoCapitalize="none"
              maxLength={MAX_QUERY_LENGTH}
              accessibilityLabel={strings.news.bookmarksSearchPlaceholder}
              style={styles.searchInput}
            />
            {query.length > 0 ? (
              <Pressable
                onPress={() => {
                  haptics.selection();
                  setQuery('');
                }}
                accessibilityRole="button"
                accessibilityLabel={strings.news.clearSearchA11y}
                style={({ pressed }) => [styles.clearBtn, pressed && styles.pressed]}
              >
                <Icon name="Close" size={theme.sizes.iconSm} color={theme.colors.textMuted} />
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}

      <FlatList
        data={filteredItems}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ItemSeparatorComponent={renderSeparator}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <Icon name="Bookmark" size={theme.sizes.iconLg} color={theme.colors.actionPrimary} />
            </View>
            <Text style={styles.emptyText}>
              {normalizedQuery ? strings.news.emptySearch : strings.news.emptyBookmarks}
            </Text>
          </View>
        }
        ListFooterComponent={
          filteredItems.length > 0 ? (
            <Text style={styles.footerAttribution}>{strings.news.departmentAttribution}</Text>
          ) : undefined
        }
      />
    </View>
  );
}

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.bgCanvas,
    },
    searchWrap: {
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
    },
    searchCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.lg,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      paddingLeft: theme.spacing.md,
      paddingRight: theme.spacing.xs,
      minHeight: theme.spacing.tapMin,
      gap: theme.spacing.sm,
    },
    searchInput: {
      flex: 1,
      minHeight: theme.spacing.tapMin,
      ...theme.typography.body,
      color: theme.colors.textPrimary,
    },
    clearBtn: {
      width: theme.spacing.tapMin,
      height: theme.spacing.tapMin,
      alignItems: 'center',
      justifyContent: 'center',
    },
    listContent: {
      paddingBottom: theme.spacing['3xl'],
    },
    divider: {
      height: theme.border.hairline,
      backgroundColor: theme.colors.borderSubtle,
      marginLeft: theme.spacing.lg,
    },
    emptyCard: {
      marginHorizontal: theme.spacing.lg,
      marginTop: theme.spacing.xl,
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.xl,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      padding: theme.spacing['2xl'],
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    emptyIconCircle: {
      width: theme.sizes.avatarLg,
      height: theme.sizes.avatarLg,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.brand100,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyText: {
      ...theme.typography.body,
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
    footerAttribution: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
      textAlign: 'center',
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.lg,
    },
    pressed: {
      opacity: 0.72,
    },
  });
  return styles;
}

import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { NewsCard } from '@/components/features/NewsCard';
import { NewsCategoryFilter } from '@/components/features/NewsCategoryFilter';
import { NewsSkeleton } from '@/components/features/NewsSkeleton';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { formatString } from '@/content/format';
import { useStrings } from '@/content/useStrings';
import {
  getNewsEdition,
  NEWS_CONFIG,
  type NewsArticle,
  type NewsCategoryKey,
  type NewsLanguage,
} from '@/domain/news';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useNewsBookmarks } from '@/hooks/useNewsBookmarks';
import { useNewsFeed } from '@/hooks/useNewsFeed';
import { usePreferencesStore } from '@/store/preferences';
import { useTheme, type Theme } from '@/theme/useTheme';
import { formatNewsDate } from '@/utils/formatNewsDate';
import { haptics } from '@/utils/haptics';
import { safeOpenNewsUrl } from '@/utils/newsUrl';
import { MAX_QUERY_LENGTH } from '@/utils/sanitizeQuery';

const CATEGORY_ORDER: readonly Exclude<NewsCategoryKey, 'all'>[] = [
  'current_affairs',
  'economy_development',
  'district_news',
  'parliament',
  'cabinet_decisions',
  'press_releases',
  'sports',
  'foreign_affairs',
  'arts_culture',
  'features',
  'general',
];

export default function NewsFeedScreen() {
  if (Platform.OS === 'web') {
    return <Redirect href="/(tabs)" />;
  }
  return <NativeNewsFeedScreen />;
}

function NativeNewsFeedScreen() {
  const theme = useTheme();
  const strings = useStrings();
  const router = useRouter();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const appLanguage = usePreferencesStore((s) => s.selectedLanguage);

  const [editionOverride, setEditionOverride] = useState<NewsLanguage | null>(null);
  const [prevAppLanguage, setPrevAppLanguage] = useState(appLanguage);
  if (appLanguage !== prevAppLanguage) {
    setPrevAppLanguage(appLanguage);
    setEditionOverride(null);
  }

  const activeLanguage: NewsLanguage = editionOverride ?? appLanguage;
  const feed = useNewsFeed(activeLanguage);
  const bookmarks = useNewsBookmarks();

  const [selectedCategory, setSelectedCategory] = useState<NewsCategoryKey>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [visibleCount, setVisibleCount] = useState<number>(NEWS_CONFIG.initialVisibleArticles);
  const [prevLanguage, setPrevLanguage] = useState<NewsLanguage>(activeLanguage);

  if (activeLanguage !== prevLanguage) {
    setPrevLanguage(activeLanguage);
    setSelectedCategory('all');
    setVisibleCount(NEWS_CONFIG.initialVisibleArticles);
  }

  const debouncedQuery = useDebouncedValue(searchInput, 200);
  const normalizedQuery = debouncedQuery.normalize('NFC').trim().toLowerCase();

  const availableCategories = useMemo(() => {
    const present = new Set(feed.articles.map((item) => item.categoryKey));
    return CATEGORY_ORDER.filter((cat) => present.has(cat));
  }, [feed.articles]);

  const effectiveCategory: NewsCategoryKey =
    selectedCategory !== 'all' && availableCategories.includes(selectedCategory)
      ? selectedCategory
      : 'all';

  const filteredArticles = useMemo(() => {
    return feed.articles.filter((article) => {
      if (effectiveCategory !== 'all' && article.categoryKey !== effectiveCategory) {
        return false;
      }
      if (!normalizedQuery) return true;
      const categoryLabel = strings.news.categories[article.categoryKey] ?? article.category;
      const haystack = [article.title, article.description ?? '', categoryLabel, article.category]
        .join(' ')
        .normalize('NFC')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [effectiveCategory, feed.articles, normalizedQuery, strings.news.categories]);

  const displayedArticles = useMemo(
    () => filteredArticles.slice(0, visibleCount),
    [filteredArticles, visibleCount],
  );

  const hasMoreLocal = displayedArticles.length < filteredArticles.length;

  const handleRefresh = useCallback(() => {
    void feed.refresh().catch(() => undefined);
  }, [feed]);

  const handleOpenArticle = useCallback(
    (article: NewsArticle) => {
      void safeOpenNewsUrl(article.articleUrl).then((opened) => {
        if (!opened) Alert.alert(strings.data.linkUnavailable);
      });
    },
    [strings.data.linkUnavailable],
  );

  const handleOpenOfficialPortal = useCallback(() => {
    const targetUrl = getNewsEdition(activeLanguage).homeUrl;
    void safeOpenNewsUrl(targetUrl).then((opened) => {
      if (!opened) Alert.alert(strings.data.linkUnavailable);
    });
  }, [activeLanguage, strings.data.linkUnavailable]);

  const handleLoadMore = useCallback(() => {
    if (!hasMoreLocal) return;
    setVisibleCount((prev) => prev + NEWS_CONFIG.paginationSize);
  }, [hasMoreLocal]);

  const lastUpdatedLabel = useMemo(() => {
    if (!feed.lastFetchedAt) return null;
    const formatted = formatNewsDate(new Date(feed.lastFetchedAt).toISOString(), strings.news.time);
    return formatted ? formatString(strings.news.lastUpdated, { time: formatted }) : null;
  }, [feed.lastFetchedAt, strings.news.lastUpdated, strings.news.time]);

  const renderItem = useCallback(
    ({ item }: { item: NewsArticle }) => (
      <NewsCard
        article={item}
        bookmarked={bookmarks.isBookmarked(item.id)}
        onPress={handleOpenArticle}
        onToggleBookmark={bookmarks.toggle}
      />
    ),
    [bookmarks, handleOpenArticle],
  );

  const renderSeparator = useCallback(() => <View style={styles.divider} />, [styles.divider]);

  return (
    <View style={styles.screen}>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View style={styles.headerTitleWrap}>
            <Text accessibilityRole="header" style={styles.pageTitle}>
              {strings.news.headerTitle}
            </Text>
            <Text style={styles.attributionSub}>{strings.news.sourceAttribution}</Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              onPress={() => {
                haptics.selection();
                setSearchOpen((prev) => {
                  if (prev) setSearchInput('');
                  return !prev;
                });
              }}
              accessibilityRole="button"
              accessibilityLabel={strings.news.toggleSearchA11y}
              accessibilityState={{ expanded: searchOpen }}
              style={({ pressed }) => [
                styles.iconBtn,
                searchOpen && styles.iconBtnActive,
                pressed && styles.pressed,
              ]}
            >
              <Icon
                name={searchOpen ? 'Close' : 'Search'}
                size={theme.sizes.iconSm}
                color={searchOpen ? theme.colors.textOnPrimary : theme.colors.textPrimary}
              />
            </Pressable>

            <Pressable
              onPress={() => {
                haptics.selection();
                router.push('/news-bookmarks');
              }}
              accessibilityRole="button"
              accessibilityLabel={strings.news.openBookmarksA11y}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            >
              <Icon name="Bookmark" size={theme.sizes.iconSm} color={theme.colors.textPrimary} />
              {bookmarks.count > 0 ? (
                <View style={styles.countBadge}>
                  <Text maxFontSizeMultiplier={1.1} style={styles.countBadgeText}>
                    {bookmarks.count > 99 ? '99+' : bookmarks.count}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          </View>
        </View>

        {/* Expandable Local Search */}
        {searchOpen ? (
          <View style={styles.searchWrap}>
            <View style={styles.searchCard}>
              <Icon name="Search" size={theme.sizes.iconSm} color={theme.colors.textMuted} />
              <TextInput
                value={searchInput}
                onChangeText={setSearchInput}
                placeholder={strings.news.searchPlaceholder}
                placeholderTextColor={theme.colors.textMuted}
                keyboardAppearance={theme.mode}
                returnKeyType="search"
                autoCorrect={false}
                autoCapitalize="none"
                maxLength={MAX_QUERY_LENGTH}
                accessibilityLabel={strings.news.searchPlaceholder}
                style={styles.searchInput}
              />
              {searchInput.length > 0 ? (
                <Pressable
                  onPress={() => {
                    haptics.selection();
                    setSearchInput('');
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={strings.news.clearSearchA11y}
                  style={({ pressed }) => [styles.clearBtn, pressed && styles.pressed]}
                >
                  <Icon name="Close" size={theme.sizes.iconSm} color={theme.colors.textMuted} />
                </Pressable>
              ) : null}
            </View>
            <Text style={styles.searchHint}>{strings.news.searchScopeHint}</Text>
          </View>
        ) : null}

        {/* Category Filter Strip */}
        <NewsCategoryFilter
          availableCategories={availableCategories}
          selected={effectiveCategory}
          onSelect={(category) => {
            setSelectedCategory(category);
            setVisibleCount(NEWS_CONFIG.initialVisibleArticles);
          }}
        />

        {/* Feed List */}
        <FlatList
          data={displayedArticles}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          ItemSeparatorComponent={renderSeparator}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={5}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl
              refreshing={feed.isRefetching}
              onRefresh={handleRefresh}
              tintColor={theme.colors.actionPrimary}
              colors={[theme.colors.actionPrimary]}
            />
          }
          ListHeaderComponent={
            <View style={styles.statusStack}>
              {feed.offline ? (
                <View style={styles.offlineBanner} accessible accessibilityRole="text">
                  <Icon name="WifiOff" size={theme.sizes.iconSm} color={theme.colors.semanticWarning} />
                  <View style={styles.bannerCopy}>
                    <Text style={styles.offlineTitle}>{strings.news.offlineBanner}</Text>
                    {lastUpdatedLabel ? (
                      <Text style={styles.offlineSub}>{lastUpdatedLabel}</Text>
                    ) : null}
                  </View>
                </View>
              ) : lastUpdatedLabel && displayedArticles.length > 0 ? (
                <Text style={styles.updatedMeta}>{lastUpdatedLabel}</Text>
              ) : null}

              {feed.isPending ? (
                <View style={styles.skeletonWrap}>
                  <NewsSkeleton count={5} />
                </View>
              ) : null}

              {feed.sourceStatus === 'bot_protection' && displayedArticles.length === 0 ? (
                <View style={styles.stateCard}>
                  <View style={styles.stateIconCircle}>
                    <Icon name="Newspaper" size={theme.sizes.iconLg} color={theme.colors.actionPrimary} />
                  </View>
                  <Text style={styles.stateBody}>{strings.news.sourceRestricted}</Text>
                  <View style={styles.stateActions}>
                    <Button
                      label={strings.news.openOfficialSite}
                      iconName="ExternalLink"
                      pill
                      onPress={handleOpenOfficialPortal}
                    />
                    {activeLanguage !== 'si' ? (
                      <Button
                        label={strings.news.viewSinhalaEdition}
                        variant="secondary"
                        pill
                        onPress={() => setEditionOverride('si')}
                      />
                    ) : null}
                    {activeLanguage !== 'ta' ? (
                      <Button
                        label={strings.news.viewTamilEdition}
                        variant="secondary"
                        pill
                        onPress={() => setEditionOverride('ta')}
                      />
                    ) : null}
                    {activeLanguage !== 'en' ? (
                      <Button
                        label={strings.news.viewEnglishEdition}
                        variant="secondary"
                        pill
                        onPress={() => setEditionOverride('en')}
                      />
                    ) : null}
                  </View>
                </View>
              ) : null}

              {feed.isError && displayedArticles.length === 0 ? (
                <View style={styles.stateCard}>
                  <View style={styles.stateIconCircle}>
                    <Icon name="Alert" size={theme.sizes.iconLg} color={theme.colors.semanticDanger} />
                  </View>
                  <Text style={styles.stateBody}>{strings.news.loadError}</Text>
                  <View style={styles.stateActions}>
                    <Button
                      label={strings.common.retry}
                      iconName="RotateCw"
                      pill
                      onPress={handleRefresh}
                    />
                    <Button
                      label={strings.news.openOfficialSite}
                      variant="secondary"
                      iconName="ExternalLink"
                      pill
                      onPress={handleOpenOfficialPortal}
                    />
                  </View>
                </View>
              ) : null}
            </View>
          }
          ListEmptyComponent={
            !feed.isPending &&
            !feed.isError &&
            feed.sourceStatus !== 'bot_protection' ? (
              <View style={styles.stateCard}>
                <Text style={styles.stateBody}>
                  {normalizedQuery ? strings.news.emptySearch : strings.news.emptyFeed}
                </Text>
                {!normalizedQuery && activeLanguage !== 'en' ? (
                  <Button
                    label={strings.news.viewEnglishEdition}
                    variant="secondary"
                    pill
                    onPress={() => setEditionOverride('en')}
                  />
                ) : null}
              </View>
            ) : undefined
          }
          ListFooterComponent={
            <View style={styles.footerWrap}>
              {hasMoreLocal ? (
                <Button
                  label={strings.news.loadMore}
                  variant="secondary"
                  pill
                  onPress={handleLoadMore}
                />
              ) : null}
              <Text style={styles.footerAttribution}>{strings.news.departmentAttribution}</Text>
            </View>
          }
        />
      </SafeAreaView>
    </View>
  );
}

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.bgCanvas,
    },
    safeArea: {
      flex: 1,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.md,
      paddingBottom: theme.spacing.sm,
      gap: theme.spacing.sm,
    },
    headerTitleWrap: {
      flex: 1,
      minWidth: 0,
      gap: theme.spacing.xxs,
    },
    pageTitle: {
      ...theme.typography.largeTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    attributionSub: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
    },
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    iconBtn: {
      width: theme.spacing.tapMin,
      height: theme.spacing.tapMin,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.bgSurface,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconBtnActive: {
      backgroundColor: theme.colors.actionPrimary,
      borderColor: theme.colors.actionPrimary,
    },
    countBadge: {
      position: 'absolute',
      top: 4,
      right: 4,
      minWidth: 16,
      height: 16,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.actionPrimary,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 3,
    },
    countBadgeText: {
      ...theme.typography.meta,
      color: theme.colors.textOnPrimary,
      fontSize: 10,
      lineHeight: 12,
    },
    searchWrap: {
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.sm,
      gap: theme.spacing.xs,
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
    searchHint: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
      paddingHorizontal: theme.spacing.xs,
    },
    listContent: {
      paddingBottom: theme.spacing['3xl'],
    },
    statusStack: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.sm,
      paddingBottom: theme.spacing.sm,
      gap: theme.spacing.sm,
    },
    offlineBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      backgroundColor: theme.colors.semanticWarningBg,
      borderRadius: theme.radius.md,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    bannerCopy: {
      flex: 1,
      gap: theme.spacing.xxs,
    },
    offlineTitle: {
      ...theme.typography.caption,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.semanticWarning,
    },
    offlineSub: {
      ...theme.typography.meta,
      color: theme.colors.semanticWarning,
    },
    updatedMeta: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
    },
    skeletonWrap: {
      paddingTop: theme.spacing.xs,
    },
    divider: {
      height: theme.border.hairline,
      backgroundColor: theme.colors.borderSubtle,
      marginLeft: theme.spacing.lg,
    },
    stateCard: {
      marginHorizontal: theme.spacing.lg,
      marginTop: theme.spacing.md,
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.xl,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      padding: theme.spacing.xl,
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    stateIconCircle: {
      width: theme.sizes.avatarLg,
      height: theme.sizes.avatarLg,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.brand100,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stateBody: {
      ...theme.typography.body,
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
    stateActions: {
      width: '100%',
      gap: theme.spacing.sm,
    },
    footerWrap: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.lg,
      gap: theme.spacing.md,
      alignItems: 'center',
    },
    footerAttribution: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
      textAlign: 'center',
    },
    pressed: {
      opacity: 0.72,
    },
  });
  return styles;
}

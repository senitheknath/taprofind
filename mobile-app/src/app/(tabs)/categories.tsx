import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { DataState } from '@/components/ui/DataState';
import { Icon } from '@/components/ui/Icon';
import { PageFooter } from '@/components/ui/PageFooter';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatString } from '@/content/format';
import { useStrings } from '@/content/useStrings';
import type { CatalogSortDirection } from '@/domain/types';
import { isIsoDateString } from '@/domain/verification';
import { useCategories } from '@/hooks/useCategories';
import { useOpenService } from '@/hooks/useOpenService';
import { useSaved } from '@/hooks/useSaved';
import { useAuth } from '@/services/auth/AuthProvider';
import { useTheme, type Theme } from '@/theme/useTheme';
import { resolveCategoryIcon } from '@/utils/categoryVisuals';
import { haptics } from '@/utils/haptics';

type GuidesTab = 'all' | 'saved';

/**
 * Taprofind Guides Screen:
 * - Large bold "Guides" header + Search icon button + "Sort & filter" pill
 * - 2-tab pill segmented bar: All Types | Saved
 * - All Types: compact category cards for every category (tapping opens /category/[id])
 * - Saved: citizen's saved guides list with offline cache & one-tap bookmark removal
 */
export default function CategoriesScreen() {
  const theme = useTheme();
  const strings = useStrings();
  const router = useRouter();
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const { user } = useAuth();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const openService = useOpenService();

  const [activeSegment, setActiveSegment] = useState<GuidesTab>(tab === 'saved' ? 'saved' : 'all');
  const [prevTabParam, setPrevTabParam] = useState(tab);
  if (tab !== prevTabParam) {
    setPrevTabParam(tab);
    if (tab === 'saved' || tab === 'all') {
      setActiveSegment(tab);
    }
  }
  const [sortDir, setSortDir] = useState<CatalogSortDirection>('asc');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [draftSort, setDraftSort] = useState<CatalogSortDirection>('asc');

  const categoriesResult = useCategories();
  const savedResult = useSaved();

  const sortedCategories = useMemo(() => {
    const raw = categoriesResult.data ?? [];
    if (sortDir === 'desc') {
      return [...raw].sort((a, b) => b.name.localeCompare(a.name));
    }
    return raw;
  }, [categoriesResult.data, sortDir]);

  const openFilterSheet = useCallback(() => {
    haptics.selection();
    setDraftSort(sortDir);
    setSheetOpen(true);
  }, [sortDir]);

  const applyFilterSheet = useCallback(() => {
    haptics.selection();
    setSortDir(draftSort);
    setSheetOpen(false);
  }, [draftSort]);

  const resetFilterSheet = useCallback(() => {
    haptics.selection();
    setDraftSort('asc');
    setSortDir('asc');
    setSheetOpen(false);
  }, []);

  const handleRefresh = useCallback(() => {
    if (activeSegment === 'saved') {
      void savedResult.refresh().catch(() => undefined);
      return;
    }
    void categoriesResult.refresh().catch(() => undefined);
  }, [activeSegment, categoriesResult, savedResult]);

  const activeFilterCount = sortDir !== 'asc' ? 1 : 0;
  const isRefreshing =
    activeSegment === 'saved' ? savedResult.isRefetching : categoriesResult.isRefetching;

  return (
    <View style={styles.screen}>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        {/* Top Header: Large "Guides" + Search button + "Sort & filter" pill */}
        <View style={styles.headerRow}>
          <Text accessibilityRole="header" style={styles.pageTitle}>
            {strings.search.filters.guide}
          </Text>
          <View style={styles.headerActions}>
            <Pressable
              onPress={() => {
                haptics.selection();
                router.navigate('/(tabs)/search');
              }}
              accessibilityRole="button"
              accessibilityLabel={strings.header.openSearchA11y}
              style={({ pressed }) => [styles.searchCircleBtn, pressed && styles.pressed]}
            >
              <Icon name="Search" size={theme.sizes.iconSm} color={theme.colors.textPrimary} />
            </Pressable>
            {activeSegment === 'all' ? (
              <Pressable
                onPress={openFilterSheet}
                accessibilityRole="button"
                accessibilityLabel={strings.header.filterA11y}
                style={({ pressed }) => [styles.sortPill, pressed && styles.pressed]}
              >
                <Icon name="Sliders" size={theme.sizes.iconSm} color={theme.colors.textPrimary} />
                <Text maxFontSizeMultiplier={1.2} style={styles.sortPillText}>
                  {activeFilterCount > 0
                    ? formatString(strings.search.filterWithCount, {
                        label: strings.search.filterLabel,
                        count: activeFilterCount,
                      })
                    : strings.search.filterLabel}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>

        {/* 2-Tab Pill Segmented Bar: All Types | Saved */}
        <View style={styles.trackOuter} accessibilityRole="tablist">
          <Pressable
            onPress={() => {
              haptics.selection();
              setActiveSegment('all');
            }}
            accessibilityRole="tab"
            accessibilityLabel={strings.search.filters.all}
            accessibilityState={{ selected: activeSegment === 'all' }}
            style={[styles.trackTab, activeSegment === 'all' && styles.trackTabActive]}
          >
            <Text
              maxFontSizeMultiplier={1.2}
              numberOfLines={1}
              style={[styles.trackTabText, activeSegment === 'all' && styles.trackTabTextActive]}
            >
              {strings.search.filters.all}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              haptics.selection();
              setActiveSegment('saved');
            }}
            accessibilityRole="tab"
            accessibilityLabel={strings.tabs.saved}
            accessibilityState={{ selected: activeSegment === 'saved' }}
            style={[styles.trackTab, activeSegment === 'saved' && styles.trackTabActive]}
          >
            <Text
              maxFontSizeMultiplier={1.2}
              numberOfLines={1}
              style={[styles.trackTabText, activeSegment === 'saved' && styles.trackTabTextActive]}
            >
              {strings.tabs.saved}
            </Text>
          </Pressable>
        </View>

        {activeSegment === 'all' ? (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={handleRefresh}
                tintColor={theme.colors.actionPrimary}
                colors={[theme.colors.actionPrimary]}
              />
            }
          >
            <DataState
              error={categoriesResult.error}
              onRetry={handleRefresh}
              offline={categoriesResult.resource?.offline}
            />

            {categoriesResult.isPending ? (
              <View style={styles.cardsStack}>
                <View style={styles.skeletonCard}>
                  <Skeleton width="55%" height={18} />
                  <Skeleton width="35%" height={14} />
                </View>
                <View style={styles.skeletonCard}>
                  <Skeleton width="65%" height={18} />
                  <Skeleton width="30%" height={14} />
                </View>
                <View style={styles.skeletonCard}>
                  <Skeleton width="50%" height={18} />
                  <Skeleton width="40%" height={14} />
                </View>
              </View>
            ) : sortedCategories.length > 0 ? (
              <View style={styles.cardsStack}>
                {sortedCategories.map((category) => {
                  const countLabel = formatString(strings.categories.guideCountLabel, {
                    count: category.guideCount,
                  });
                  return (
                    <Pressable
                      key={category.id}
                      onPress={() => {
                        haptics.selection();
                        router.push({ pathname: '/category/[id]', params: { id: category.id } });
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`${category.name}, ${countLabel}`}
                      style={({ pressed }) => [styles.directoryCard, pressed && styles.pressed]}
                    >
                      <View style={styles.iconCircle}>
                        <Icon
                          name={resolveCategoryIcon(category.id, category.iconName)}
                          size={theme.sizes.iconMd}
                          color={theme.colors.actionPrimary}
                        />
                      </View>
                      <View style={styles.guideCopy}>
                        <Text numberOfLines={1} style={styles.guideTitle}>
                          {category.name}
                        </Text>
                        <Text style={styles.guideMetaText}>{countLabel}</Text>
                      </View>
                      <Icon
                        name="ChevronRight"
                        size={theme.sizes.iconSm}
                        color={theme.colors.textMuted}
                      />
                    </Pressable>
                  );
                })}
              </View>
            ) : !categoriesResult.error ? (
              <DataState empty />
            ) : null}
          </ScrollView>
        ) : !user ? (
          <View style={styles.guestWrap}>
            <View style={styles.guestCard}>
              <View style={styles.guestIconCircle}>
                <Icon
                  name="Bookmark"
                  size={theme.sizes.iconLg}
                  color={theme.colors.actionPrimary}
                />
              </View>
              <Text style={styles.guestTitle}>{strings.saved.headerTitle}</Text>
              <Text style={styles.guestBody}>{strings.auth.guestPromptSaved}</Text>
              <Button
                label={strings.auth.googleButton}
                iconName="User"
                pill
                onPress={() => router.push('/(onboarding)/welcome')}
              />
            </View>
          </View>
        ) : (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={handleRefresh}
                tintColor={theme.colors.actionPrimary}
                colors={[theme.colors.actionPrimary]}
              />
            }
          >
            <DataState
              error={savedResult.error}
              offline={savedResult.offline}
              onRetry={savedResult.refresh}
            />
            <DataState
              error={savedResult.remove.error}
              onRetry={() => {
                if (savedResult.remove.variables) {
                  savedResult.remove.mutate(savedResult.remove.variables);
                }
              }}
            />

            {savedResult.isPending ? (
              <View style={styles.cardsStack}>
                <View style={styles.skeletonCard}>
                  <Skeleton width="60%" height={18} />
                  <Skeleton width="45%" height={14} />
                </View>
                <View style={styles.skeletonCard}>
                  <Skeleton width="55%" height={18} />
                  <Skeleton width="40%" height={14} />
                </View>
              </View>
            ) : savedResult.items.length > 0 ? (
              <View style={styles.cardsStack}>
                {savedResult.items.map((item) => {
                  const iconName = resolveCategoryIcon(item.categoryId);
                  const verifiedBadge = isIsoDateString(item.lastVerified)
                    ? formatString(strings.guide.verifiedDateLabel, { date: item.lastVerified })
                    : undefined;
                  const subtitle = [item.agencyName || item.sourceDomain, verifiedBadge]
                    .filter(Boolean)
                    .join(' · ');

                  return (
                    <View key={item.catalogId} style={styles.savedCard}>
                      <Pressable
                        onPress={() => {
                          haptics.selection();
                          openService({
                            id: item.catalogId,
                            locale: item.locale,
                            type: item.kind,
                            categoryId: item.categoryId,
                            title: item.title,
                            agency: item.agencyName,
                            description: item.summary,
                            sourceDomain: item.sourceDomain,
                            sourceUrl: item.sourceUrl,
                            verifiedDate: isIsoDateString(item.lastVerified)
                              ? item.lastVerified
                              : undefined,
                          });
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={`${item.title}, ${item.agencyName}`}
                        style={({ pressed }) => [styles.savedCardMain, pressed && styles.pressed]}
                      >
                        <View style={styles.iconCircle}>
                          <Icon
                            name={iconName}
                            size={theme.sizes.iconMd}
                            color={theme.colors.actionPrimary}
                          />
                        </View>
                        <View style={styles.guideCopy}>
                          <Text numberOfLines={2} style={styles.guideTitle}>
                            {item.title}
                          </Text>
                          {subtitle ? (
                            <Text numberOfLines={1} style={styles.guideMetaText}>
                              {subtitle}
                            </Text>
                          ) : null}
                        </View>
                      </Pressable>

                      <Pressable
                        onPress={() => {
                          haptics.selection();
                          savedResult.remove.mutate(item.catalogId);
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={`${strings.data.remove} ${item.title}`}
                        disabled={savedResult.remove.isPending}
                        style={({ pressed }) => [styles.bookmarkBtn, pressed && styles.pressed]}
                      >
                        <Icon
                          name="Bookmark"
                          size={theme.sizes.iconMd}
                          color={theme.colors.actionPrimary}
                          strokeWidth={2.2}
                        />
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            ) : savedResult.isSuccess ? (
              <DataState message={strings.data.savedEmpty} />
            ) : null}

            <PageFooter
              more={!!savedResult.hasNextPage}
              loading={savedResult.isFetchingNextPage}
              error={savedResult.isFetchNextPageError ? savedResult.error : undefined}
              onMore={() => savedResult.fetchNextPage({ cancelRefetch: false })}
            />
          </ScrollView>
        )}
      </SafeAreaView>

      {/* Sort Bottom Sheet */}
      <BottomSheet
        visible={sheetOpen}
        title={strings.search.filterLabel}
        onClose={() => setSheetOpen(false)}
      >
        <View style={styles.sheetSection}>
          <Text style={styles.sheetEyebrow}>{strings.search.sortByTitle.toUpperCase()}</Text>
          <View style={styles.radioGroup}>
            <Pressable
              onPress={() => {
                haptics.selection();
                setDraftSort('asc');
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected: draftSort === 'asc' }}
              style={styles.radioRow}
            >
              <Text style={styles.radioLabel}>{strings.ui.sortTitleAsc}</Text>
              <View
                style={[styles.radioOuter, draftSort === 'asc' && styles.radioOuterSelected]}
              >
                {draftSort === 'asc' ? <View style={styles.radioInner} /> : null}
              </View>
            </Pressable>

            <View style={styles.radioDivider} />

            <Pressable
              onPress={() => {
                haptics.selection();
                setDraftSort('desc');
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected: draftSort === 'desc' }}
              style={styles.radioRow}
            >
              <Text style={styles.radioLabel}>{strings.ui.sortTitleDesc}</Text>
              <View
                style={[styles.radioOuter, draftSort === 'desc' && styles.radioOuterSelected]}
              >
                {draftSort === 'desc' ? <View style={styles.radioInner} /> : null}
              </View>
            </Pressable>
          </View>
        </View>

        <View style={styles.sheetActionsRow}>
          <Pressable
            onPress={resetFilterSheet}
            accessibilityRole="button"
            accessibilityLabel={strings.common.reset}
            style={({ pressed }) => [styles.sheetResetBtn, pressed && styles.pressed]}
          >
            <Text style={styles.sheetResetText}>{strings.common.reset}</Text>
          </Pressable>
          <Pressable
            onPress={applyFilterSheet}
            accessibilityRole="button"
            accessibilityLabel={strings.common.apply}
            style={({ pressed }) => [styles.sheetApplyBtn, pressed && styles.pressed]}
          >
            <Text style={styles.sheetApplyText}>{strings.common.apply}</Text>
          </Pressable>
        </View>
      </BottomSheet>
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
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.md,
      paddingBottom: theme.spacing.md,
      gap: theme.spacing.md,
    },
    headerActions: {
      flexDirection: 'row',
      maxWidth: '100%',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    pageTitle: {
      ...theme.typography.largeTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
      flexGrow: 1,
      maxWidth: '100%',
    },
    searchCircleBtn: {
      width: theme.spacing.tapMin,
      height: theme.spacing.tapMin,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.bgSurface,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sortPill: {
      minHeight: theme.spacing.tapMin,
      flexShrink: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.pill,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      paddingHorizontal: theme.spacing.lg,
    },
    sortPillText: {
      ...theme.typography.agency,
      flexShrink: 1,
      color: theme.colors.textPrimary,
    },
    trackOuter: {
      flexDirection: 'row',
      alignItems: 'center',
      marginHorizontal: theme.spacing.lg,
      marginBottom: theme.spacing.md,
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.pill,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      padding: theme.spacing.xs,
      gap: theme.spacing.xs,
    },
    trackTab: {
      flex: 1,
      minHeight: theme.sizes.iconBox,
      paddingHorizontal: theme.spacing.lg,
      borderRadius: theme.radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    trackTabActive: {
      backgroundColor: theme.colors.actionPrimary,
    },
    trackTabText: {
      ...theme.typography.agency,
      color: theme.colors.textMuted,
    },
    trackTabTextActive: {
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textOnPrimary,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.xs,
      paddingBottom: theme.spacing['3xl'],
      gap: theme.spacing.md,
    },
    cardsStack: {
      gap: theme.spacing.md,
    },
    skeletonCard: {
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.xl,
      padding: theme.spacing.lg,
      gap: theme.spacing.sm,
    },
    directoryCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.xl,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      padding: theme.spacing.lg,
      gap: theme.spacing.md,
    },
    savedCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.xl,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      paddingLeft: theme.spacing.lg,
      paddingRight: theme.spacing.sm,
      paddingVertical: theme.spacing.md,
      gap: theme.spacing.sm,
    },
    savedCardMain: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      minHeight: theme.spacing.tapMin,
    },
    iconCircle: {
      width: theme.sizes.avatarLg - theme.spacing.xs,
      height: theme.sizes.avatarLg - theme.spacing.xs,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.brand100,
      alignItems: 'center',
      justifyContent: 'center',
    },
    guideCopy: {
      flex: 1,
      gap: theme.spacing.xs,
    },
    guideTitle: {
      ...theme.typography.cardTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    guideMetaText: {
      ...theme.typography.caption,
      color: theme.colors.textMuted,
    },
    bookmarkBtn: {
      width: theme.spacing.tapMin,
      height: theme.spacing.tapMin,
      borderRadius: theme.radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    guestWrap: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.xs,
    },
    guestCard: {
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.xl,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      padding: theme.spacing['2xl'],
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    guestIconCircle: {
      width: theme.sizes.avatarLg,
      height: theme.sizes.avatarLg,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.brand100,
      alignItems: 'center',
      justifyContent: 'center',
    },
    guestTitle: {
      ...theme.typography.screenTitle,
      color: theme.colors.textPrimary,
      textAlign: 'center',
    },
    guestBody: {
      ...theme.typography.body,
      color: theme.colors.textMuted,
      textAlign: 'center',
    },
    sheetSection: {
      gap: theme.spacing.sm,
    },
    sheetEyebrow: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
      letterSpacing: 0.6,
    },
    radioGroup: {
      gap: theme.spacing.xs,
    },
    radioRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: theme.spacing.tapMin,
      paddingVertical: theme.spacing.sm,
    },
    radioLabel: {
      ...theme.typography.body,
      color: theme.colors.textPrimary,
    },
    radioOuter: {
      width: 22,
      height: 22,
      borderRadius: theme.radius.pill,
      borderWidth: 1.5,
      borderColor: theme.colors.borderStrong,
      alignItems: 'center',
      justifyContent: 'center',
    },
    radioOuterSelected: {
      borderColor: theme.colors.actionPrimary,
    },
    radioInner: {
      width: 11,
      height: 11,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.actionPrimary,
    },
    radioDivider: {
      height: theme.border.hairline,
      backgroundColor: theme.colors.borderSubtle,
    },
    sheetActionsRow: {
      flexDirection: 'row',
      gap: theme.spacing.md,
      paddingTop: theme.spacing.sm,
    },
    sheetResetBtn: {
      flex: 1,
      minHeight: theme.spacing.tapMin + theme.spacing.xs,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.brand100,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sheetResetText: {
      ...theme.typography.bodyMedium,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.actionPrimary,
    },
    sheetApplyBtn: {
      flex: 1.6,
      minHeight: theme.spacing.tapMin + theme.spacing.xs,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.actionPrimary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sheetApplyText: {
      ...theme.typography.bodyMedium,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textOnPrimary,
    },
    pressed: {
      opacity: 0.72,
    },
  });
  return styles;
}

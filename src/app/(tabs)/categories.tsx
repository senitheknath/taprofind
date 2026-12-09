import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Chip } from '@/components/ui/Chip';
import { DataState } from '@/components/ui/DataState';
import { Icon } from '@/components/ui/Icon';
import { PageFooter } from '@/components/ui/PageFooter';
import { Skeleton } from '@/components/ui/Skeleton';
import { useStrings } from '@/content/useStrings';
import type { CatalogEntry } from '@/domain/public';
import type { Category, ServiceType } from '@/domain/types';
import { useCatalog } from '@/hooks/useCatalog';
import { useCategories } from '@/hooks/useCategories';
import { useOpenService } from '@/hooks/useOpenService';
import { useRemoveSavedGuide, useSaved, useSaveGuide } from '@/hooks/useSaved';
import { toServiceItem } from '@/repositories/catalogRepository';
import { useAuth } from '@/services/auth/AuthProvider';
import { usePreferencesStore } from '@/store/preferences';
import { useTheme, type Theme } from '@/theme/useTheme';
import { resolveCategoryIcon } from '@/utils/categoryVisuals';
import { haptics } from '@/utils/haptics';

type SortKey = 'default' | 'az';
type KindFilter = ServiceType | 'all';

/**
 * Taprofind Guides Screen matching reference designs:
 * - Large bold "Guides" header + white "Sort & filter" pill button
 * - White pill horizontal category track with solid #00629B active capsule
 * - Category-grouped white guide cards with soft-blue icon circles & quick bookmark toggles
 * - Slide-up Sort & filter BottomSheet with radio sort rows, type chips, and Reset / Show buttons
 */
export default function CategoriesScreen() {
  const theme = useTheme();
  const strings = useStrings();
  const router = useRouter();
  const { user } = useAuth();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const openService = useOpenService();

  const selectedLanguage = usePreferencesStore((s) => s.selectedLanguage);

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortKey>('default');
  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const [sheetOpen, setSheetOpen] = useState(false);

  // Draft sheet state applied on confirm
  const [draftSort, setDraftSort] = useState<SortKey>('default');
  const [draftKind, setDraftKind] = useState<KindFilter>('all');

  const categoriesResult = useCategories();
  const categories = useMemo(() => categoriesResult.data ?? [], [categoriesResult.data]);

  const catalog = useCatalog({
    locale: selectedLanguage,
    kind: kindFilter,
    categoryId: selectedCategoryId === 'all' ? undefined : selectedCategoryId,
  });

  const saved = useSaved();
  const saveGuide = useSaveGuide();
  const removeSaved = useRemoveSavedGuide();

  const savedIds = useMemo(
    () => new Set(saved.items.map((item) => item.catalogId)),
    [saved.items],
  );

  const sortedItems = useMemo(() => {
    if (sortBy === 'az') {
      return [...catalog.items].sort((a, b) => a.title.localeCompare(b.title));
    }
    return catalog.items;
  }, [catalog.items, sortBy]);

  const groupedSections = useMemo(() => {
    const byCategory = new Map<string, CatalogEntry[]>();
    for (const item of sortedItems) {
      const list = byCategory.get(item.categoryId) ?? [];
      list.push(item);
      byCategory.set(item.categoryId, list);
    }

    const visibleCategories: Category[] =
      selectedCategoryId === 'all'
        ? categories
        : categories.filter((c) => c.id === selectedCategoryId);

    const sections: { category: Category; items: CatalogEntry[] }[] = [];
    for (const category of visibleCategories) {
      const items = byCategory.get(category.id) ?? [];
      if (items.length > 0 || selectedCategoryId !== 'all') {
        sections.push({ category, items });
      }
    }

    // Include any catalog items whose category isn't in bootstrap yet
    for (const [catId, items] of byCategory.entries()) {
      if (!visibleCategories.some((c) => c.id === catId)) {
        sections.push({
          category: {
            id: catId,
            name: catId,
            guideCount: items.length,
            iconName: resolveCategoryIcon(catId),
          },
          items,
        });
      }
    }

    return sections;
  }, [sortedItems, categories, selectedCategoryId]);

  const remainingCategories = useMemo(() => {
    if (selectedCategoryId !== 'all') return [];
    const shownIds = new Set(groupedSections.map((s) => s.category.id));
    return categories.filter((c) => !shownIds.has(c.id));
  }, [categories, groupedSections, selectedCategoryId]);

  const openFilterSheet = useCallback(() => {
    haptics.selection();
    setDraftSort(sortBy);
    setDraftKind(kindFilter);
    setSheetOpen(true);
  }, [sortBy, kindFilter]);

  const applyFilterSheet = useCallback(() => {
    haptics.selection();
    setSortBy(draftSort);
    setKindFilter(draftKind);
    setSheetOpen(false);
  }, [draftSort, draftKind]);

  const resetFilterSheet = useCallback(() => {
    haptics.selection();
    setDraftSort('default');
    setDraftKind('all');
    setSortBy('default');
    setKindFilter('all');
    setSelectedCategoryId('all');
    setSheetOpen(false);
  }, []);

  const handleToggleBookmark = useCallback(
    (entry: CatalogEntry) => {
      haptics.selection();
      if (!user) {
        router.push('/(onboarding)/welcome');
        return;
      }
      if (savedIds.has(entry.catalogId)) {
        removeSaved.mutate(entry.catalogId);
      } else {
        saveGuide.mutate(entry);
      }
    },
    [user, router, savedIds, removeSaved, saveGuide],
  );

  const handleRefresh = useCallback(() => {
    void Promise.all([
      categoriesResult.refresh().catch(() => undefined),
      catalog.refresh().catch(() => undefined),
    ]);
  }, [categoriesResult, catalog]);

  const activeFilterCount = (sortBy !== 'default' ? 1 : 0) + (kindFilter !== 'all' ? 1 : 0);

  return (
    <View style={styles.screen}>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        {/* Top Header: Large "Guides" + White "Sort & filter" pill */}
        <View style={styles.headerRow}>
          <Text accessibilityRole="header" style={styles.pageTitle}>
            {strings.search.filters.guide}
          </Text>
          <Pressable
            onPress={openFilterSheet}
            accessibilityRole="button"
            accessibilityLabel={strings.header.filterA11y}
            style={({ pressed }) => [styles.sortPill, pressed && styles.pressed]}
          >
            <Icon name="Sliders" size={theme.sizes.iconSm} color={theme.colors.textPrimary} />
            <Text maxFontSizeMultiplier={1.2} style={styles.sortPillText}>
              {activeFilterCount > 0
                ? `${strings.search.filterLabel} (${activeFilterCount})`
                : strings.search.filterLabel}
            </Text>
          </Pressable>
        </View>

        {/* White Pill Segmented Category Track */}
        {categories.length > 0 ? (
          <View style={styles.trackOuter}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.trackScroll}
            >
              <Pressable
                onPress={() => {
                  haptics.selection();
                  setSelectedCategoryId('all');
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected: selectedCategoryId === 'all' }}
                style={[
                  styles.trackTab,
                  selectedCategoryId === 'all' && styles.trackTabActive,
                ]}
              >
                <Text
                  maxFontSizeMultiplier={1.2}
                  style={[
                    styles.trackTabText,
                    selectedCategoryId === 'all' && styles.trackTabTextActive,
                  ]}
                >
                  {strings.search.filters.all}
                </Text>
              </Pressable>

              {categories.map((category) => {
                const active = selectedCategoryId === category.id;
                return (
                  <Pressable
                    key={category.id}
                    onPress={() => {
                      haptics.selection();
                      setSelectedCategoryId(category.id);
                    }}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    style={[styles.trackTab, active && styles.trackTabActive]}
                  >
                    <Text
                      maxFontSizeMultiplier={1.2}
                      numberOfLines={1}
                      style={[styles.trackTabText, active && styles.trackTabTextActive]}
                    >
                      {category.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        ) : null}

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={catalog.isRefetching}
              onRefresh={handleRefresh}
            />
          }
        >
          <DataState
            error={categoriesResult.error ?? catalog.error}
            onRetry={handleRefresh}
            offline={categoriesResult.resource?.offline || catalog.offline}
          />

          {catalog.isPending || categoriesResult.isPending ? (
            <View style={styles.cardsStack}>
              <View style={styles.skeletonCard}>
                <Skeleton width="55%" height={18} />
                <Skeleton width="70%" height={14} />
              </View>
              <View style={styles.skeletonCard}>
                <Skeleton width="65%" height={18} />
                <Skeleton width="60%" height={14} />
              </View>
            </View>
          ) : null}

          {/* Grouped Category Sections */}
          {groupedSections.map(({ category, items }) => (
            <View key={category.id} style={styles.sectionBlock}>
              <Pressable
                onPress={() => {
                  haptics.selection();
                  router.push({ pathname: '/category/[id]', params: { id: category.id } });
                }}
                accessibilityRole="button"
                accessibilityLabel={`${category.name}, ${category.guideCount} ${strings.categories.guidesSuffix}`}
                style={styles.sectionHeaderRow}
              >
                <Text style={styles.sectionTitle}>{category.name}</Text>
                <Text style={styles.sectionCount}>
                  {`${items.length || category.guideCount} ${strings.categories.guidesSuffix}`}
                </Text>
              </Pressable>

              {items.length > 0 ? (
                <View style={styles.cardsStack}>
                  {items.map((entry) => {
                    const isSaved = savedIds.has(entry.catalogId);
                    const iconName = resolveCategoryIcon(entry.categoryId, category.iconName);
                    return (
                      <View key={entry.catalogId} style={styles.guideCard}>
                        <Pressable
                          onPress={() => {
                            haptics.selection();
                            openService(toServiceItem(entry));
                          }}
                          accessibilityRole="button"
                          accessibilityLabel={`${entry.title}, ${entry.agencyName}`}
                          style={({ pressed }) => [styles.guideCardMain, pressed && styles.pressed]}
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
                              {entry.title}
                            </Text>
                            <View style={styles.guideMetaRow}>
                              <Icon
                                name="Clock"
                                size={theme.sizes.iconXs}
                                color={theme.colors.textMuted}
                              />
                              <Text numberOfLines={1} style={styles.guideMetaText}>
                                {entry.lastVerified || entry.agencyName || entry.sourceDomain}
                              </Text>
                            </View>
                          </View>
                        </Pressable>

                        <Pressable
                          onPress={() => handleToggleBookmark(entry)}
                          accessibilityRole="button"
                          accessibilityLabel={isSaved ? strings.data.saved : strings.data.save}
                          accessibilityState={{ selected: isSaved }}
                          disabled={saveGuide.isPending || removeSaved.isPending}
                          style={({ pressed }) => [styles.bookmarkBtn, pressed && styles.pressed]}
                        >
                          <Icon
                            name="Bookmark"
                            size={theme.sizes.iconMd}
                            color={
                              isSaved ? theme.colors.actionPrimary : theme.colors.textMuted
                            }
                            strokeWidth={isSaved ? 2.2 : 1.6}
                          />
                        </Pressable>
                      </View>
                    );
                  })}
                </View>
              ) : (
                <DataState empty />
              )}
            </View>
          ))}

          {/* Directory of remaining categories */}
          {remainingCategories.length > 0 ? (
            <View style={styles.sectionBlock}>
              <Text style={styles.sectionTitle}>{strings.categories.allTitle}</Text>
              <View style={styles.cardsStack}>
                {remainingCategories.map((category) => (
                  <Pressable
                    key={category.id}
                    onPress={() => {
                      haptics.selection();
                      router.push({ pathname: '/category/[id]', params: { id: category.id } });
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`${category.name}, ${category.guideCount} ${strings.categories.guidesSuffix}`}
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
                      <Text style={styles.guideMetaText}>
                        {`${category.guideCount} ${strings.categories.guidesSuffix}`}
                      </Text>
                    </View>
                    <Icon
                      name="ChevronRight"
                      size={theme.sizes.iconSm}
                      color={theme.colors.textMuted}
                    />
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          <PageFooter
            more={!!catalog.hasNextPage}
            loading={catalog.isFetchingNextPage}
            error={catalog.isFetchNextPageError ? catalog.error : undefined}
            onMore={() => catalog.fetchNextPage({ cancelRefetch: false })}
          />
        </ScrollView>
      </SafeAreaView>

      {/* Sort & Filter Bottom Sheet (Reference Screenshot 7) */}
      <BottomSheet
        visible={sheetOpen}
        title={strings.search.filterLabel}
        onClose={() => setSheetOpen(false)}
      >
        <View style={styles.sheetSection}>
          <Text style={styles.sheetEyebrow}>{strings.ui.sortDefault.toUpperCase()}</Text>
          <View style={styles.radioGroup}>
            <Pressable
              onPress={() => {
                haptics.selection();
                setDraftSort('default');
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected: draftSort === 'default' }}
              style={styles.radioRow}
            >
              <Text style={styles.radioLabel}>{strings.ui.sortDefault}</Text>
              <View
                style={[
                  styles.radioOuter,
                  draftSort === 'default' && styles.radioOuterSelected,
                ]}
              >
                {draftSort === 'default' ? <View style={styles.radioInner} /> : null}
              </View>
            </Pressable>

            <View style={styles.radioDivider} />

            <Pressable
              onPress={() => {
                haptics.selection();
                setDraftSort('az');
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected: draftSort === 'az' }}
              style={styles.radioRow}
            >
              <Text style={styles.radioLabel}>{strings.ui.sortTitleAsc}</Text>
              <View
                style={[styles.radioOuter, draftSort === 'az' && styles.radioOuterSelected]}
              >
                {draftSort === 'az' ? <View style={styles.radioInner} /> : null}
              </View>
            </Pressable>
          </View>
        </View>

        <View style={styles.sheetSection}>
          <Text style={styles.sheetEyebrow}>{strings.search.filterLabel.toUpperCase()}</Text>
          <View style={styles.filterChipsWrap}>
            {(
              [
                { key: 'all', label: strings.search.filters.all },
                { key: 'guide', label: strings.search.filters.guide },
                { key: 'form', label: strings.search.filters.form },
                { key: 'gazette', label: strings.search.filters.gazette },
              ] as const
            ).map((opt) => (
              <Chip
                key={opt.key}
                label={opt.label}
                selected={draftKind === opt.key}
                onPress={() => setDraftKind(opt.key)}
              />
            ))}
          </View>
        </View>

        <View style={styles.sheetActionsRow}>
          <Pressable
            onPress={resetFilterSheet}
            accessibilityRole="button"
            accessibilityLabel={strings.data.refresh}
            style={({ pressed }) => [styles.sheetResetBtn, pressed && styles.pressed]}
          >
            <Text style={styles.sheetResetText}>{strings.data.refresh}</Text>
          </Pressable>
          <Pressable
            onPress={applyFilterSheet}
            accessibilityRole="button"
            accessibilityLabel={strings.home.allGuides}
            style={({ pressed }) => [styles.sheetApplyBtn, pressed && styles.pressed]}
          >
            <Text style={styles.sheetApplyText}>{strings.home.allGuides}</Text>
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
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.md,
      paddingBottom: theme.spacing.md,
      gap: theme.spacing.md,
    },
    pageTitle: {
      ...theme.typography.largeTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
      flex: 1,
    },
    sortPill: {
      minHeight: theme.spacing.tapMin,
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
      color: theme.colors.textPrimary,
    },
    trackOuter: {
      marginHorizontal: theme.spacing.lg,
      marginBottom: theme.spacing.md,
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.pill,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      padding: theme.spacing.xs,
    },
    trackScroll: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    trackTab: {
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
      gap: theme.spacing.xl,
    },
    sectionBlock: {
      gap: theme.spacing.md,
    },
    sectionHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.md,
    },
    sectionTitle: {
      ...theme.typography.screenTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
      flex: 1,
    },
    sectionCount: {
      ...theme.typography.caption,
      color: theme.colors.textMuted,
      fontVariant: ['tabular-nums'],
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
    guideCard: {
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
    guideCardMain: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      minHeight: theme.spacing.tapMin,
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
    guideMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    guideMetaText: {
      ...theme.typography.caption,
      color: theme.colors.textMuted,
      flex: 1,
    },
    bookmarkBtn: {
      width: theme.spacing.tapMin,
      height: theme.spacing.tapMin,
      borderRadius: theme.radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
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
    filterChipsWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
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

import React, { useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ResultCard } from '@/components/features/ResultCard';
import { AppHeader } from '@/components/ui/AppHeader';
import { DataState } from '@/components/ui/DataState';
import { FilterTableBar, type FilterChipOption } from '@/components/ui/FilterTable';
import { PageFooter } from '@/components/ui/PageFooter';
import { usePageStyles } from '@/components/ui/Screen';
import { TabBar } from '@/components/ui/TabBar';
import { useStrings } from '@/content/useStrings';
import { useCategory } from '@/hooks/useCategories';
import { useCategoryServices } from '@/hooks/useCategoryServices';
import { useOpenService } from '@/hooks/useOpenService';
import { toServiceItem } from '@/repositories/catalogRepository';

export default function CategoryDetailScreen() {
  const t = useStrings();
  const s = usePageStyles();
  const router = useRouter();
  const open = useOpenService();
  const params = useLocalSearchParams<{ id?: string }>();
  const categoryParam = typeof params.id === 'string' ? params.id : '';
  const category = useCategory(categoryParam);
  const [filterState, setFilterState] = useState({ id: categoryParam, filter: 'all' });
  const filter = filterState.id === categoryParam ? filterState.filter : 'all';
  const setFilter = (next: string) => setFilterState({ id: categoryParam, filter: next });
  const [sortAsc, setSortAsc] = useState(false);

  const result = useCategoryServices(category.data?.id ?? '', filter);
  const notFound = category.isSuccess && !category.data;

  const filterOptions: FilterChipOption[] = useMemo(() => {
    const base: FilterChipOption[] = [{ key: 'all', label: t.search.filters.all }];
    const extras =
      category.data?.subFilters
        ?.filter((entry) => entry.id !== 'all')
        .map((entry) => ({ key: entry.id, label: entry.label, dotTone: 'primary' as const })) ?? [];
    return [...base, ...extras];
  }, [category.data?.subFilters, t.search.filters.all]);

  const displayedItems = useMemo(() => {
    if (!sortAsc) return result.items;
    return [...result.items].sort((a, b) => a.title.localeCompare(b.title));
  }, [result.items, sortAsc]);

  return (
    <View style={s.screen}>
      <AppHeader
        variant="large"
        title={category.data?.fullTitle ?? category.data?.name ?? t.categories.headerTitle}
        subtitle={
          category.data
            ? `${category.data.guideCount} ${t.categories.guidesSuffix}`
            : undefined
        }
        onBackPress={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/(tabs)/categories');
        }}
      />
      <FlatList
        data={displayedItems}
        keyExtractor={(item) => item.catalogId}
        contentContainerStyle={s.body}
        refreshing={result.isRefetching}
        onRefresh={() => {
          void result.refresh().catch(() => undefined);
        }}
        onEndReached={() => {
          if (result.hasNextPage && !result.isFetching) {
            void result.fetchNextPage({ cancelRefetch: false });
          }
        }}
        ListHeaderComponent={
          <>
            <FilterTableBar
              filters={filterOptions}
              selectedKey={filter}
              onSelect={setFilter}
              sortLabel={sortAsc ? t.ui.sortTitleAsc : t.ui.sortDefault}
              sortActive={sortAsc}
              onToggleSort={() => setSortAsc((prev) => !prev)}
            />
            <DataState
              loading={category.isPending || (!!category.data && result.isPending)}
              error={category.error ?? result.error}
              onRetry={category.error ? category.refresh : result.refresh}
              offline={result.offline}
              message={notFound ? t.data.notFound : undefined}
            />
          </>
        }
        ListEmptyComponent={category.data && result.isSuccess ? <DataState empty /> : undefined}
        ListFooterComponent={
          <PageFooter
            more={!!result.hasNextPage}
            loading={result.isFetchingNextPage}
            error={result.isFetchNextPageError ? result.error : undefined}
            onMore={() => result.fetchNextPage({ cancelRefetch: false })}
          />
        }
        renderItem={({ item }) => <ResultCard item={toServiceItem(item)} onPress={open} />}
      />
      <TabBar activeTab="categories" />
    </View>
  );
}

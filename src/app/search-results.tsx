import React, { useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ResultCard } from '@/components/features/ResultCard';
import { AppHeader } from '@/components/ui/AppHeader';
import { DataState } from '@/components/ui/DataState';
import { FilterTableBar, type FilterChipOption } from '@/components/ui/FilterTable';
import { PageFooter } from '@/components/ui/PageFooter';
import { usePageStyles } from '@/components/ui/Screen';
import { SearchBar } from '@/components/ui/SearchBar';
import { TabBar } from '@/components/ui/TabBar';
import { formatString } from '@/content/format';
import { useStrings } from '@/content/useStrings';
import type { CatalogSortDirection, ServiceType } from '@/domain/types';
import { parseCitizenQuery, useCitizenSearch } from '@/hooks/useCitizenSearch';
import { useOpenService } from '@/hooks/useOpenService';
import { useSearch } from '@/hooks/useSearch';
import { toServiceItem } from '@/repositories/catalogRepository';
import { sanitizeQuery } from '@/utils/sanitizeQuery';

const TYPES = ['all', 'guide', 'form', 'gazette'] as const;

export default function SearchResultsScreen() {
  const params = useLocalSearchParams<{ q?: string; type?: string; browse?: string }>();
  const initial = sanitizeQuery(typeof params.q === 'string' ? params.q : '');
  const initialKind = TYPES.find((value) => value === params.type) ?? 'all';
  const initialBrowse = params.browse === '1';
  const routeKey = `${initial}|${initialKind}|${initialBrowse ? '1' : '0'}`;

  return (
    <SearchResultsContent
      key={routeKey}
      initial={initial}
      initialKind={initialKind}
      initialBrowse={initialBrowse}
    />
  );
}

function SearchResultsContent({
  initial,
  initialKind,
  initialBrowse,
}: {
  initial: string;
  initialKind: ServiceType | 'all';
  initialBrowse: boolean;
}) {
  const t = useStrings();
  const s = usePageStyles();
  const router = useRouter();
  const open = useOpenService();
  const { submitQuery } = useCitizenSearch();
  const [input, setInput] = useState(initial);
  const [submitted, setSubmitted] = useState(initial);
  const [kind, setKind] = useState<ServiceType | 'all'>(initialKind);
  const [browse, setBrowse] = useState(initialBrowse);
  const [sortDir, setSortDir] = useState<CatalogSortDirection>('asc');

  const valid = browse || parseCitizenQuery(submitted) !== null;
  const result = useSearch(submitted, { type: kind, sortDir }, browse);

  const displayedItems = valid ? result.items : [];

  const submit = () => {
    setSubmitted(submitQuery(input) ?? '');
    setBrowse(false);
  };

  const filterOptions: FilterChipOption<ServiceType | 'all'>[] = useMemo(
    () => [
      { key: 'all', label: t.search.filters.all },
      { key: 'guide', label: t.search.filters.guide, dotTone: 'primary' },
      { key: 'form', label: t.search.filters.form, dotTone: 'neutral' },
      { key: 'gazette', label: t.search.filters.gazette, dotTone: 'primary' },
    ],
    [t],
  );

  const countText = `${displayedItems.length}${result.hasNextPage ? '+' : ''}`;
  const summaryText = valid
    ? `${formatString(t.data.loadedCount, { count: countText })}${submitted ? ` · ${submitted}` : ''}`
    : t.data.minQuery;

  return (
    <View style={s.screen}>
      <AppHeader
        title={browse ? t.home.allGuides : t.tabs.search}
        onBackPress={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/(tabs)/search');
        }}
      >
        <SearchBar
          value={input}
          onChangeText={setInput}
          onSubmit={submit}
          onPressFilter={() => setKind(TYPES.at((TYPES.indexOf(kind) + 1) % TYPES.length) ?? 'all')}
        />
      </AppHeader>

      <FlatList
        data={displayedItems}
        keyExtractor={(item) => item.catalogId}
        contentContainerStyle={s.body}
        refreshing={result.isRefetching}
        onRefresh={() => {
          if (valid) void result.refresh().catch(() => undefined);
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
              selectedKey={kind}
              onSelect={setKind}
              sortLabel={sortDir === 'desc' ? t.ui.sortTitleDesc : t.ui.sortTitleAsc}
              sortActive={sortDir === 'desc'}
              onToggleSort={() => setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
              summaryText={summaryText}
            />
            <DataState
              loading={valid && result.isPending}
              error={valid ? result.error : undefined}
              onRetry={result.refresh}
              offline={result.offline}
              message={!valid ? t.data.minQuery : undefined}
            />
          </>
        }
        ListEmptyComponent={valid && result.isSuccess ? <DataState empty /> : undefined}
        ListFooterComponent={
          <PageFooter
            more={valid && !!result.hasNextPage}
            loading={result.isFetchingNextPage}
            error={result.isFetchNextPageError ? result.error : undefined}
            onMore={() => result.fetchNextPage({ cancelRefetch: false })}
          />
        }
        renderItem={({ item, index }) => (
          <ResultCard item={toServiceItem(item)} onPress={open} highlighted={index === 0 && !browse} />
        )}
      />
      <TabBar activeTab="search" />
    </View>
  );
}

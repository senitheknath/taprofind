import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ResultCard } from '@/components/features/ResultCard';
import { AppHeader } from '@/components/ui/AppHeader';
import { DataState } from '@/components/ui/DataState';
import { FilterTableBar, type FilterChipOption } from '@/components/ui/FilterTable';
import { PageFooter } from '@/components/ui/PageFooter';
import { SearchBar } from '@/components/ui/SearchBar';
import { TabBar } from '@/components/ui/TabBar';
import { formatString } from '@/content/format';
import { useStrings } from '@/content/useStrings';
import type { CatalogSortDirection, ServiceType } from '@/domain/types';
import { parseCitizenQuery, useCitizenSearch } from '@/hooks/useCitizenSearch';
import { useOpenService } from '@/hooks/useOpenService';
import { useSearch } from '@/hooks/useSearch';
import { toServiceItem } from '@/repositories/catalogRepository';
import { useTheme } from '@/theme/useTheme';
import { sanitizeQuery } from '@/utils/sanitizeQuery';

const TYPES = ['all', 'guide', 'form', 'gazette'] as const;

export default function SearchResultsPage() {
  const [searchParams] = useSearchParams();
  const initial = sanitizeQuery(searchParams.get('q') ?? '');
  const typeParam = searchParams.get('type') ?? undefined;
  const initialKind = TYPES.find((value) => value === typeParam) ?? 'all';
  const initialBrowse = searchParams.get('browse') === '1';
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
  const theme = useTheme();
  const navigate = useNavigate();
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
    <div
      className="flex min-h-screen flex-col"
      style={{ backgroundColor: theme.colors.bgCanvas }}
    >
      <AppHeader
        title={browse ? t.home.allGuides : t.tabs.search}
        onBackPress={() => {
          if (window.history.length > 1) navigate(-1);
          else navigate('/search', { replace: true });
        }}
      >
        <SearchBar
          value={input}
          onChangeText={setInput}
          onSubmit={submit}
          onPressFilter={() => setKind(TYPES.at((TYPES.indexOf(kind) + 1) % TYPES.length) ?? 'all')}
        />
      </AppHeader>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-3 px-4 py-4 pb-24">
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

        {displayedItems.length > 0 ? (
          <div className="flex flex-col gap-3">
            {displayedItems.map((item, index) => (
              <ResultCard
                key={item.catalogId}
                item={toServiceItem(item)}
                onPress={open}
                highlighted={index === 0 && !browse}
              />
            ))}
          </div>
        ) : valid && result.isSuccess ? (
          <DataState empty />
        ) : null}

        <PageFooter
          more={valid && !!result.hasNextPage}
          loading={result.isFetchingNextPage}
          error={result.isFetchNextPageError ? result.error : undefined}
          onMore={() => result.fetchNextPage({ cancelRefetch: false })}
        />
      </main>

      <TabBar activeTab="search" />
    </div>
  );
}

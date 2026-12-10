import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ResultCard } from '@/components/features/ResultCard';
import { AppHeader } from '@/components/ui/AppHeader';
import { DataState } from '@/components/ui/DataState';
import { FilterTableBar, type FilterChipOption } from '@/components/ui/FilterTable';
import { PageFooter } from '@/components/ui/PageFooter';
import { TabBar } from '@/components/ui/TabBar';
import { formatString } from '@/content/format';
import { useStrings } from '@/content/useStrings';
import type { CatalogSortDirection } from '@/domain/types';
import { useCategory } from '@/hooks/useCategories';
import { useCategoryServices } from '@/hooks/useCategoryServices';
import { useOpenService } from '@/hooks/useOpenService';
import { toServiceItem } from '@/repositories/catalogRepository';
import { useTheme } from '@/theme/useTheme';

export default function CategoryDetailPage() {
  const t = useStrings();
  const theme = useTheme();
  const navigate = useNavigate();
  const open = useOpenService();
  const { id } = useParams<{ id: string }>();
  const categoryParam = id ?? '';
  const category = useCategory(categoryParam);
  const [filterState, setFilterState] = useState({ id: categoryParam, filter: 'all' });
  const filter = filterState.id === categoryParam ? filterState.filter : 'all';
  const setFilter = (next: string) => setFilterState({ id: categoryParam, filter: next });
  const [sortDir, setSortDir] = useState<CatalogSortDirection>('asc');

  const result = useCategoryServices(category.data?.id ?? '', filter, sortDir);
  const notFound = category.isSuccess && !category.data;

  const filterOptions: FilterChipOption[] = useMemo(() => {
    const base: FilterChipOption[] = [{ key: 'all', label: t.search.filters.all }];
    const extras =
      category.data?.subFilters
        ?.filter((entry) => entry.id !== 'all')
        .map((entry) => ({ key: entry.id, label: entry.label, dotTone: 'primary' as const })) ?? [];
    return [...base, ...extras];
  }, [category.data?.subFilters, t.search.filters.all]);

  return (
    <div
      className="flex min-h-screen flex-col"
      style={{ backgroundColor: theme.colors.bgCanvas }}
    >
      <AppHeader
        variant="large"
        title={category.data?.fullTitle ?? category.data?.name ?? t.categories.headerTitle}
        subtitle={
          category.data
            ? formatString(t.categories.guideCountLabel, { count: category.data.guideCount })
            : undefined
        }
        onBackPress={() => {
          if (window.history.length > 1) navigate(-1);
          else navigate('/categories', { replace: true });
        }}
      />

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-3 px-4 py-4 pb-24">
        <FilterTableBar
          filters={filterOptions}
          selectedKey={filter}
          onSelect={setFilter}
          sortLabel={sortDir === 'desc' ? t.ui.sortTitleDesc : t.ui.sortTitleAsc}
          sortActive={sortDir === 'desc'}
          onToggleSort={() => setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
        />

        <DataState
          loading={category.isPending || (!!category.data && result.isPending)}
          error={category.error ?? result.error}
          onRetry={category.error ? category.refresh : result.refresh}
          offline={result.offline}
          message={notFound ? t.data.notFound : undefined}
        />

        {result.items.length > 0 ? (
          <div className="flex flex-col gap-3">
            {result.items.map((item) => (
              <ResultCard key={item.catalogId} item={toServiceItem(item)} onPress={open} />
            ))}
          </div>
        ) : category.data && result.isSuccess ? (
          <DataState empty />
        ) : null}

        <PageFooter
          more={!!result.hasNextPage}
          loading={result.isFetchingNextPage}
          error={result.isFetchNextPageError ? result.error : undefined}
          onMore={() => result.fetchNextPage({ cancelRefetch: false })}
        />
      </main>

      <TabBar activeTab="categories" />
    </div>
  );
}

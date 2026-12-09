import { useMemo } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { invalidateDisk, PUBLIC_CACHE_SCOPE } from '@/cache/persistentCache';
import type { CatalogEntry, Cursor } from '@/domain/public';
import { getCatalogPage, type CatalogFilter } from '@/repositories/catalogRepository';
import { useAuth } from '@/services/auth/AuthProvider';

export function useCatalog(filter: CatalogFilter, enabled = true) {
  const { user, guest, setupError } = useAuth();
  const queryEnabled = (!!user || guest) && enabled && !setupError;
  const normalizedFilter: CatalogFilter = {
    ...filter,
    sortDir: filter.sortDir === 'desc' ? 'desc' : 'asc',
  };
  const result = useInfiniteQuery({
    queryKey: [PUBLIC_CACHE_SCOPE, 'catalog', normalizedFilter],
    enabled: queryEnabled,
    initialPageParam: null as Cursor | null,
    queryFn: ({ pageParam }) => getCatalogPage(PUBLIC_CACHE_SCOPE, normalizedFilter, pageParam),
    getNextPageParam: (page) => page.data.nextCursor ?? undefined,
  });

  const items = useMemo(() => {
    const pages = result.data?.pages ?? [];
    const seen = new Set<string>();
    const deduped: CatalogEntry[] = [];
    for (const page of pages) {
      for (const entry of page.data.items) {
        if (!seen.has(entry.catalogId)) {
          seen.add(entry.catalogId);
          deduped.push(entry);
        }
      }
    }
    return deduped;
  }, [result.data?.pages]);

  return {
    ...result,
    isPending: queryEnabled && result.isPending,
    items,
    offline: result.data?.pages.some((page) => page.offline) ?? false,
    refresh: async () => {
      if (!queryEnabled) return undefined;
      await invalidateDisk(PUBLIC_CACHE_SCOPE, 'publicCatalog:');
      return result.refetch();
    },
  };
}

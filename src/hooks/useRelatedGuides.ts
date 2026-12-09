import { useMemo } from 'react';
import { useQuery, type InfiniteData } from '@tanstack/react-query';
import { PUBLIC_CACHE_SCOPE } from '@/cache/persistentCache';
import { queryClient } from '@/cache/queryClient';
import type { CatalogEntry, GuideDetail, Page, Resource } from '@/domain/public';
import { getCatalogEntriesByIds } from '@/repositories/catalogRepository';
import { useAuth } from '@/services/auth/AuthProvider';

/**
 * Resolves localized catalog titles for related guides using already-cached entries first,
 * falling back to a single batched `publicCatalog` query only for uncached IDs.
 */
export function useRelatedGuides(relatedCatalogIds: readonly string[]) {
  const { user, guest, setupError } = useAuth();
  const keyIds = useMemo(() => Array.from(new Set(relatedCatalogIds)).sort(), [relatedCatalogIds]);

  const cachedMap = useMemo(() => {
    const map = new Map<string, CatalogEntry>();
    if (!keyIds.length) return map;
    const needed = new Set(keyIds);
    const catalogQueries = queryClient.getQueriesData<InfiniteData<Resource<Page<CatalogEntry>>>>({
      queryKey: [PUBLIC_CACHE_SCOPE, 'catalog'],
    });
    for (const [, data] of catalogQueries) {
      for (const page of data?.pages ?? []) {
        for (const item of page.data.items) {
          if (needed.has(item.catalogId)) map.set(item.catalogId, item);
        }
      }
    }
    for (const id of keyIds) {
      if (map.has(id)) continue;
      const guide = queryClient.getQueryData<Resource<GuideDetail>>([PUBLIC_CACHE_SCOPE, 'guide', id]);
      if (guide?.data.catalog) map.set(id, guide.data.catalog);
    }
    return map;
  }, [keyIds]);

  const missingIds = useMemo(
    () => keyIds.filter((id) => !cachedMap.has(id)),
    [keyIds, cachedMap],
  );

  const query = useQuery({
    queryKey: [PUBLIC_CACHE_SCOPE, 'related-guides', missingIds],
    enabled: (!!user || guest) && !setupError && missingIds.length > 0,
    queryFn: () => getCatalogEntriesByIds(PUBLIC_CACHE_SCOPE, missingIds),
    staleTime: 60 * 60_000,
  });

  const titles = useMemo(() => {
    const map = new Map<string, CatalogEntry>(cachedMap);
    for (const entry of query.data?.data ?? []) {
      map.set(entry.catalogId, entry);
    }
    return map;
  }, [cachedMap, query.data?.data]);

  return { entriesById: titles, isPending: query.isPending, error: query.error };
}

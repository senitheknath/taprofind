import { useInfiniteQuery } from '@tanstack/react-query';
import { invalidateDisk } from '@/cache/persistentCache';
import type { Cursor } from '@/domain/public';
import { getCatalogPage, type CatalogFilter } from '@/repositories/catalogRepository';
import { useAuth } from '@/services/auth/AuthProvider';
import { GUEST_SCOPE } from './useBootstrap';

export function useCatalog(filter: CatalogFilter, enabled = true) {
  const { user, setupError } = useAuth();
  const scope = user?.uid ?? GUEST_SCOPE;
  const queryEnabled = !!user && enabled && !setupError;
  const result = useInfiniteQuery({
    queryKey: [scope, 'catalog', filter],
    enabled: queryEnabled,
    initialPageParam: null as Cursor | null,
    queryFn: ({ pageParam }) => getCatalogPage(scope, filter, pageParam),
    getNextPageParam: (page) => page.data.nextCursor ?? undefined,
  });
  return {
    ...result,
    isPending: queryEnabled && result.isPending,
    items: result.data?.pages.flatMap((page) => page.data.items) ?? [],
    offline: result.data?.pages.some((page) => page.offline) ?? false,
    refresh: async () => {
      await invalidateDisk(scope, 'publicCatalog:');
      return result.refetch();
    },
  };
}

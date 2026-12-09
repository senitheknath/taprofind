import { useQuery } from '@tanstack/react-query';
import { readRecentSearches } from '@/cache/recentSearches';
import { localize } from '@/domain/public';
import type { SearchFilters } from '@/domain/types';
import { normalizeSearch } from '@/repositories/catalogRepository';
import { useAuth } from '@/services/auth/AuthProvider';
import { usePreferencesStore } from '@/store/preferences';
import { GUEST_SCOPE, useBootstrap } from './useBootstrap';
import { useCatalog } from './useCatalog';
import { useDebouncedValue } from './useDebouncedValue';

export function useSearch(query: string, filters?: SearchFilters, browse = false) {
  const language = usePreferencesStore((s) => s.selectedLanguage);
  const normalized = normalizeSearch(query);
  const clean = useDebouncedValue(normalized);
  const result = useCatalog(
    {
      locale: filters?.language ?? language,
      kind: filters?.type ?? 'all',
      search: clean,
      sortDir: filters?.sortDir ?? 'asc',
    },
    clean === normalized && (browse || Array.from(clean).length >= 2),
  );
  return {
    ...result,
    items: clean === normalized ? result.items : [],
    isPending: clean !== normalized || result.isPending,
  };
}
export function useRecentSearches() {
  const { user, guest } = useAuth();
  const scope = user?.uid ?? (guest ? GUEST_SCOPE : '');
  return useQuery({
    queryKey: [scope, 'recent'],
    enabled: !!scope,
    queryFn: async () => (await readRecentSearches(scope)).map((query) => ({ id: query, query })),
  });
}
export function usePopularSearches() {
  const result = useBootstrap();
  const locale = usePreferencesStore((s) => s.selectedLanguage);
  return { ...result, resource: result.data, data: result.data?.data.suggestedSearches.map((entry) => ({ id: entry.id, label: localize(entry.label, locale), query: localize(entry.query, locale) })) };
}

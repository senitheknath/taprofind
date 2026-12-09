import { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { GUEST_SCOPE } from '@/cache/persistentCache';
import { queryClient } from '@/cache/queryClient';
import { rememberSearch } from '@/cache/recentSearches';
import type { ServiceType } from '@/domain/types';
import { useAuth } from '@/services/auth/AuthProvider';
import { sanitizeQuery } from '@/utils/sanitizeQuery';

export function parseCitizenQuery(raw: string) {
  const q = sanitizeQuery(raw).normalize('NFC');
  return Array.from(q).length >= 2 ? q : null;
}

export function useCitizenSearch() {
  const { user, guest } = useAuth();
  const scope = user?.uid ?? (guest ? GUEST_SCOPE : undefined);
  const router = useRouter();

  const submitQuery = useCallback((raw: string) => {
    const q = parseCitizenQuery(raw);
    if (q && scope) {
      void rememberSearch(scope, q)
        .then(() => queryClient.invalidateQueries({ queryKey: [scope, 'recent'] }))
        .catch(() => undefined);
    }
    return q;
  }, [scope]);

  const openResults = useCallback((raw: string, type?: ServiceType | 'all') => {
    const q = submitQuery(raw);
    if (q) router.push({ pathname: '/search-results', params: type ? { q, type } : { q } });
    return q;
  }, [router, submitQuery]);

  return { submitQuery, openResults };
}

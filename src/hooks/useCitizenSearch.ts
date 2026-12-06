import { useCallback } from 'react';
import { useRouter } from 'expo-router';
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
  const { user } = useAuth();
  const uid = user?.uid;
  const router = useRouter();

  const submitQuery = useCallback((raw: string) => {
    const q = parseCitizenQuery(raw);
    if (q && uid) {
      void rememberSearch(uid, q)
        .then(() => queryClient.invalidateQueries({ queryKey: [uid, 'recent'] }))
        .catch(() => undefined);
    }
    return q;
  }, [uid]);

  const openResults = useCallback((raw: string, type?: ServiceType | 'all') => {
    const q = submitQuery(raw);
    if (q) router.push({ pathname: '/search-results', params: type ? { q, type } : { q } });
    return q;
  }, [router, submitQuery]);

  return { submitQuery, openResults };
}

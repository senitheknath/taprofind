import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PUBLIC_CACHE_SCOPE } from '@/cache/persistentCache';
import { queryClient } from '@/cache/queryClient';
import { localize } from '@/domain/public';
import { getActiveContacts } from '@/repositories/contactsRepository';
import { useAuth } from '@/services/auth/AuthProvider';
import { usePreferencesStore } from '@/store/preferences';

export interface LocalizedContact {
  id: string;
  type: string;
  agencyId: string;
  label: string;
  value: string;
  hours: string;
  address: string;
  lastVerified: string;
}

export function useContacts() {
  const { user, guest, setupError } = useAuth();
  const locale = usePreferencesStore((s) => s.selectedLanguage);
  const key = [PUBLIC_CACHE_SCOPE, 'contacts'] as const;
  const enabled = (!!user || guest) && !setupError;

  const result = useQuery({
    queryKey: key,
    queryFn: () => getActiveContacts(PUBLIC_CACHE_SCOPE),
    enabled,
    staleTime: 60 * 60_000,
  });

  const items: LocalizedContact[] = useMemo(() => {
    const raw = result.data?.data ?? [];
    return raw
      .map((entry) => ({
        id: entry.id,
        type: entry.type,
        agencyId: entry.agency_id,
        label: localize(entry.label, locale),
        value: entry.value.trim(),
        hours: entry.hours.trim(),
        address: entry.address ? localize(entry.address, locale) : '',
        lastVerified: entry.last_verified,
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [result.data?.data, locale]);

  return {
    ...result,
    items,
    offline: result.data?.offline ?? false,
    isPending: enabled && result.isPending,
    refresh: async () => {
      if (!enabled) return undefined;
      const data = await getActiveContacts(PUBLIC_CACHE_SCOPE, true);
      queryClient.setQueryData(key, data);
      return data;
    },
  };
}

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PUBLIC_CACHE_SCOPE } from '@/cache/persistentCache';
import { queryClient } from '@/cache/queryClient';
import { localize } from '@/domain/public';
import { getActiveContacts } from '@/repositories/contactsRepository';
import { useAuth } from '@/services/auth/AuthProvider';
import { usePreferencesStore } from '@/store/preferences';
import {
  extractSriLankaArea,
  isSafeGoogleMapsUrl,
  isValidGeoPoint,
  type GeoPoint,
} from '@/utils/openMaps';

export interface LocalizedContact {
  id: string;
  type: string;
  agencyId: string;
  label: string;
  value: string;
  hours: string;
  address: string;
  geo: GeoPoint | null;
  mapsUrl: string;
  area: string | null;
  hasLocation: boolean;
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
      .map((entry) => {
        const address = entry.address ? localize(entry.address, locale).trim() : '';
        const geo = isValidGeoPoint(entry.geo) ? entry.geo : null;
        const mapsUrl = isSafeGoogleMapsUrl(entry.maps_url) ? entry.maps_url.trim() : '';
        const area = extractSriLankaArea(address || entry.address?.en || '');
        const hasLocation =
          entry.type === 'office' ||
          entry.type === 'address' ||
          entry.type === 'location' ||
          Boolean(address) ||
          Boolean(geo) ||
          Boolean(mapsUrl);

        return {
          id: entry.id,
          type: entry.type,
          agencyId: entry.agency_id ?? '',
          label: localize(entry.label, locale),
          value: entry.value.trim(),
          hours: entry.hours.trim(),
          address,
          geo,
          mapsUrl,
          area,
          hasLocation,
          lastVerified: entry.last_verified,
        };
      })
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [result.data?.data, locale]);

  const offices: LocalizedContact[] = useMemo(
    () => items.filter((item) => item.hasLocation),
    [items],
  );

  return {
    ...result,
    items,
    offices,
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

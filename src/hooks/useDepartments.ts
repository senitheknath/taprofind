import { useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PUBLIC_CACHE_SCOPE } from '@/cache/persistentCache';
import { queryClient } from '@/cache/queryClient';
import { useStrings } from '@/content/useStrings';
import { DEFAULT_DEPARTMENT_METADATA } from '@/data/departmentDirectoryDefaults';
import { localize } from '@/domain/public';
import type { IconName } from '@/domain/types';
import { getActiveAgencies } from '@/repositories/agenciesRepository';
import { useAuth } from '@/services/auth/AuthProvider';
import { usePreferencesStore } from '@/store/preferences';
import {
  extractSriLankaArea,
  isSafeGoogleMapsUrl,
  isValidGeoPoint,
  type GeoPoint,
} from '@/utils/openMaps';
import { useContacts, type LocalizedContact } from './useContacts';

export const OTHER_DEPARTMENT_ID = 'ag_other';
const AGENCIES_QUERY_KEY = [PUBLIC_CACHE_SCOPE, 'agencies'] as const;

export interface DepartmentSummary {
  id: string;
  name: string;
  website: string;
  hotline: string;
  email: string;
  hours: string;
  address: string;
  geo: GeoPoint | null;
  mapsUrl: string;
  area: string | null;
  iconName: IconName;
  contacts: LocalizedContact[];
  offices: LocalizedContact[];
}

export function resolveDepartmentIcon(): IconName {
  return 'Building2';
}

function formatFallbackAgencyName(agencyId: string, fallbackOther: string): string {
  if (agencyId === OTHER_DEPARTMENT_ID) return fallbackOther;
  const known = DEFAULT_DEPARTMENT_METADATA.get(agencyId)?.name;
  if (known) return known;
  return agencyId
    .replace(/^ag_/, '')
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function buildDepartmentOffices(
  agencyId: string,
  name: string,
  address: string,
  geo: GeoPoint | null,
  mapsUrl: string,
  area: string | null,
  hours: string,
  linked: LocalizedContact[],
): LocalizedContact[] {
  const linkedOffices = linked.filter((item) => item.hasLocation);
  const offices: LocalizedContact[] = [...linkedOffices];
  const normalizedAddr = address.trim().toLowerCase();
  const alreadyListed =
    Boolean(normalizedAddr) &&
    linkedOffices.some((item) => item.address.trim().toLowerCase() === normalizedAddr);

  if ((address || geo || mapsUrl) && !alreadyListed) {
    offices.unshift({
      id: `${agencyId}_hq`,
      type: 'office',
      agencyId,
      label: name,
      value: address,
      hours,
      address,
      geo,
      mapsUrl,
      area,
      hasLocation: true,
      lastVerified: '',
    });
  }

  return offices;
}

function isPermissionDenied(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code ?? '';
  return code.includes('permission-denied');
}

export function useDepartments() {
  const { user, guest, setupError } = useAuth();
  const locale = usePreferencesStore((s) => s.selectedLanguage);
  const strings = useStrings();
  const contactsQuery = useContacts();

  const enabled = (!!user || guest) && !setupError;

  const agenciesQuery = useQuery({
    queryKey: AGENCIES_QUERY_KEY,
    queryFn: () => getActiveAgencies(PUBLIC_CACHE_SCOPE),
    enabled,
    staleTime: 60 * 60_000,
    retry: (attempt, error) => !isPermissionDenied(error) && attempt < 1,
  });

  const departments = useMemo(() => {
    const contactsByAgency = new Map<string, LocalizedContact[]>();
    for (const contact of contactsQuery.items) {
      const targetId = contact.agencyId || OTHER_DEPARTMENT_ID;
      const list = contactsByAgency.get(targetId) ?? [];
      list.push(contact);
      contactsByAgency.set(targetId, list);
    }

    const byId = new Map<string, DepartmentSummary>();
    const rawAgencies = agenciesQuery.data?.data ?? [];

    for (const agency of rawAgencies) {
      const defaults = DEFAULT_DEPARTMENT_METADATA.get(agency.id);
      const name = localize(agency.name, locale) || defaults?.name || agency.id;
      const agencyAddress = agency.address ? localize(agency.address, locale).trim() : '';
      const address = agencyAddress || defaults?.address || '';
      const geo = isValidGeoPoint(agency.geo) ? agency.geo : null;
      const mapsUrl = isSafeGoogleMapsUrl(agency.maps_url) ? agency.maps_url.trim() : '';
      const area = extractSriLankaArea(address || agency.address?.en || '');
      const website = agency.website.trim() || defaults?.website || '';
      const hotline = agency.hotline.trim() || defaults?.hotline || '';
      const email = agency.email.trim() || defaults?.email || '';
      const hours = agency.hours.trim();
      const linked = contactsByAgency.get(agency.id) ?? [];
      const offices = buildDepartmentOffices(
        agency.id,
        name,
        address,
        geo,
        mapsUrl,
        area,
        hours,
        linked,
      );

      byId.set(agency.id, {
        id: agency.id,
        name,
        website,
        hotline,
        email,
        hours,
        address,
        geo,
        mapsUrl,
        area,
        iconName: resolveDepartmentIcon(),
        contacts: linked,
        offices,
      });
    }

    // Ensure every contact's agency_id still appears even if agencies collection isn't readable yet
    // or a contact isn't linked to a department.
    for (const [agencyId, linked] of contactsByAgency.entries()) {
      if (byId.has(agencyId)) continue;
      const defaults = DEFAULT_DEPARTMENT_METADATA.get(agencyId);
      const name = formatFallbackAgencyName(agencyId, strings.contacts.otherDepartment);
      const address = defaults?.address ?? '';
      const area = extractSriLankaArea(address);
      const website = defaults?.website ?? '';
      const hotline = defaults?.hotline ?? '';
      const email = defaults?.email ?? '';
      const offices = buildDepartmentOffices(
        agencyId,
        name,
        address,
        null,
        '',
        area,
        '',
        linked,
      );
      byId.set(agencyId, {
        id: agencyId,
        name,
        website,
        hotline,
        email,
        hours: '',
        address,
        geo: null,
        mapsUrl: '',
        area,
        iconName: resolveDepartmentIcon(),
        contacts: linked,
        offices,
      });
    }

    return Array.from(byId.values()).sort((a, b) => {
      if (a.id === OTHER_DEPARTMENT_ID) return 1;
      if (b.id === OTHER_DEPARTMENT_ID) return -1;
      if (b.contacts.length !== a.contacts.length) {
        return b.contacts.length - a.contacts.length;
      }
      return a.name.localeCompare(b.name);
    });
  }, [agenciesQuery.data?.data, contactsQuery.items, locale, strings.contacts.otherDepartment]);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    await Promise.allSettled([
      contactsQuery.refresh(),
      getActiveAgencies(PUBLIC_CACHE_SCOPE, true).then((data) => {
        queryClient.setQueryData(AGENCIES_QUERY_KEY, data);
      }),
    ]);
  }, [contactsQuery, enabled]);

  // If agencies read is denied before rules deploy, still show contact-derived departments cleanly.
  const effectiveError =
    contactsQuery.error ??
    (agenciesQuery.error && !isPermissionDenied(agenciesQuery.error) ? agenciesQuery.error : null);

  return {
    departments,
    contacts: contactsQuery.items,
    offline: contactsQuery.offline || (agenciesQuery.data?.offline ?? false),
    error: effectiveError,
    isPending:
      enabled &&
      contactsQuery.isPending &&
      (agenciesQuery.isPending && !isPermissionDenied(agenciesQuery.error)),
    isRefetching: contactsQuery.isRefetching || agenciesQuery.isRefetching,
    refresh,
  };
}

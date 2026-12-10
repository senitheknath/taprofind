import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, waitFor } from '@testing-library/react-native';
import GuideScreen from '@/app/guide/[id]';
import { formatString } from '@/content/format';
import { si, ta } from '@/content/locales';
import { strings } from '@/content/strings';
import type { CatalogEntry, GuideDetail } from '@/domain/public';
import { getVerifiedDate, isOfficiallyConfirmed } from '@/domain/verification';
import { toServiceItem } from '@/repositories/catalogRepository';
import { TEST_CATALOG } from '@/testing/fixtures';

const mockGetGuide = jest.fn();
const mockGetCatalogEntriesByIds = jest.fn();
let mockGuideId = 'gd_fixture_en';

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: mockGuideId }),
  useRouter: () => ({ push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true }),
}));
jest.mock('@/services/auth/AuthProvider', () => ({
  useAuth: () => ({ user: null, guest: true, setupError: null }),
}));
jest.mock('@/components/ui/Screen', () => ({
  Screen: ({ children, rightSlot }: { children: React.ReactNode; rightSlot?: React.ReactNode }) => (
    <>
      {rightSlot}
      {children}
    </>
  ),
  usePageStyles: () => ({ screen: {}, body: {}, image: {} }),
}));
jest.mock('@/services/firebase', () => ({ firebaseClients: () => ({ db: {} }) }));
jest.mock('@/services/firebase/firestore', () => ({}));
jest.mock('@/repositories/guideRepository', () => ({
  getGuide: (...args: unknown[]) => mockGetGuide(...args),
}));
jest.mock('@/repositories/catalogRepository', () => {
  const actual = jest.requireActual('@/repositories/catalogRepository');
  return {
    ...actual,
    getCatalogEntriesByIds: (...args: unknown[]) => mockGetCatalogEntriesByIds(...args),
  };
});

function collectStrings(node: unknown, prefix = ''): Map<string, string> {
  const out = new Map<string, string>();
  if (typeof node === 'string') {
    out.set(prefix, node);
    return out;
  }
  if (Array.isArray(node)) {
    node.forEach((item, index) => {
      for (const [k, v] of collectStrings(item, `${prefix}[${index}]`)) out.set(k, v);
    });
    return out;
  }
  if (node && typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) {
      const next = prefix ? `${prefix}.${key}` : key;
      for (const [k, v] of collectStrings(value, next)) out.set(k, v);
    }
  }
  return out;
}

const UNIVERSAL_KEYS = new Set([
  'app.name',
  'app.versionFooter',
  'welcome.brandName',
  'languageSelect.labelLine1',
  'languageSelect.labelLine2',
  'languageSelect.options.en',
  'languageSelect.options.si',
  'languageSelect.options.ta',
  'onboarding.page1Counter',
  'onboarding.page2Counter',
  'header.languageBadge.en',
  'header.languageBadge.si',
  'header.languageBadge.ta',
  'more.segments.en',
  'more.segments.si',
  'more.segments.ta',
  'search.filterWithCount',
]);

describe('Official verification confidence gating', () => {
  it('returns verifiedDate only when confidence is official_confirmed and ISO date is valid', () => {
    expect(isOfficiallyConfirmed('official_confirmed')).toBe(true);
    expect(isOfficiallyConfirmed('secondary_source')).toBe(false);
    expect(isOfficiallyConfirmed('unverified')).toBe(false);
    expect(isOfficiallyConfirmed('unknown')).toBe(false);

    expect(getVerifiedDate('official_confirmed', '2026-12-01')).toBe('2026-12-01');
    expect(getVerifiedDate('official_confirmed', '2026-02-31')).toBeUndefined();
    expect(getVerifiedDate('official_confirmed', 'not-a-date')).toBeUndefined();
    expect(getVerifiedDate('official_confirmed', '')).toBeUndefined();
    expect(getVerifiedDate('secondary_source', '2026-12-01')).toBeUndefined();
    expect(getVerifiedDate('unverified', '2026-12-01')).toBeUndefined();
    expect(getVerifiedDate('mystery', '2026-12-01')).toBeUndefined();

    expect(toServiceItem({ ...TEST_CATALOG, confidence: 'official_confirmed', lastVerified: '2026-12-01' }).verifiedDate).toBe('2026-12-01');
    expect(toServiceItem({ ...TEST_CATALOG, confidence: 'secondary_source', lastVerified: '2026-12-01' }).verifiedDate).toBeUndefined();
    expect(toServiceItem({ ...TEST_CATALOG, confidence: 'unverified', lastVerified: '2026-12-01' }).verifiedDate).toBeUndefined();
  });

  it('hides the Verified metadata cell and renders localized related titles on GuideScreen', async () => {
    mockGuideId = 'gd_secondary_en';
    const secondaryCatalog: CatalogEntry = {
      ...TEST_CATALOG,
      catalogId: 'gd_secondary_en',
      confidence: 'secondary_source',
      lastVerified: '2026-12-01',
    };
    const detail: GuideDetail = {
      catalog: secondaryCatalog,
      catalogId: secondaryCatalog.catalogId,
      serviceId: secondaryCatalog.serviceId,
      slug: secondaryCatalog.slug,
      locale: 'en',
      visibility: 'published',
      sourceVersion: 1,
      title: 'Secondary Source Guide',
      summary: 'Guide summary',
      eligibility: [],
      outcome: '',
      processingTime: '2 days',
      lastVerified: '2026-12-01',
      confidence: 'secondary_source',
      blocks: [],
      sources: [],
      relatedCatalogIds: ['gd_passport_en', 'gd_missing_en'],
    };
    mockGetGuide.mockResolvedValue({ data: detail, offline: false, syncedAt: Date.now() });
    mockGetCatalogEntriesByIds.mockResolvedValue({
      data: [{ ...TEST_CATALOG, catalogId: 'gd_passport_en', title: 'Renew Sri Lankan Passport', agencyName: 'Department of Immigration' }],
      offline: false,
      syncedAt: Date.now(),
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const screen = await render(
      <QueryClientProvider client={client}>
        <GuideScreen />
      </QueryClientProvider>,
    );

    await waitFor(() => expect(screen.getByText('Secondary Source Guide')).toBeTruthy());
    // Must NOT display the "Verified" date for a secondary_source guide.
    expect(screen.queryByText(strings.guide.verified)).toBeNull();
    expect(screen.queryByText('2026-12-01')).toBeNull();
    expect(screen.getByText(strings.ui.needsReview)).toBeTruthy();

    // Must resolve published localized related guide title and use safe localized fallback for missing ones.
    await waitFor(() => expect(screen.getByText('Renew Sri Lankan Passport')).toBeTruthy());
    expect(screen.getByText(strings.guide.relatedFallback)).toBeTruthy();
    expect(screen.queryByText('missing')).toBeNull();

    await screen.unmount();
    client.clear();
  });
});

describe('Multilingual translation completeness & Taprofind brand standardization', () => {
  it('maintains 100% key parity, placeholder parity, Taprofind casing, and localized copy across EN/SI/TA', () => {
    const enMap = collectStrings(strings);
    const siMap = collectStrings(si);
    const taMap = collectStrings(ta);

    expect(Array.from(siMap.keys()).sort()).toEqual(Array.from(enMap.keys()).sort());
    expect(Array.from(taMap.keys()).sort()).toEqual(Array.from(enMap.keys()).sort());

    const placeholders = (text: string) => Array.from(text.matchAll(/\{([a-zA-Z0-9_]+)\}/g), (m) => m[1]).sort();

    for (const [key, enVal] of enMap.entries()) {
      const siVal = siMap.get(key) ?? '';
      const taVal = taMap.get(key) ?? '';

      expect(enVal.trim().length).toBeGreaterThan(0);
      expect(siVal.trim().length).toBeGreaterThan(0);
      expect(taVal.trim().length).toBeGreaterThan(0);

      // Zero inconsistent "TaproFind" casing in any locale.
      expect(enVal).not.toContain('TaproFind');
      expect(siVal).not.toContain('TaproFind');
      expect(taVal).not.toContain('TaproFind');

      // Matching template placeholders across locales.
      expect(placeholders(siVal)).toEqual(placeholders(enVal));
      expect(placeholders(taVal)).toEqual(placeholders(enVal));

      // Non-universal strings must actually be translated in Sinhala and Tamil.
      if (!UNIVERSAL_KEYS.has(key)) {
        expect(siVal).not.toBe(enVal);
        expect(taVal).not.toBe(enVal);
      }
    }

    // Distinct Home hero question vs search placeholder.
    expect(strings.home.heroQuestion).not.toBe(strings.header.searchPlaceholder);
    expect(si.home.heroQuestion).not.toBe(si.header.searchPlaceholder);
    expect(ta.home.heroQuestion).not.toBe(ta.header.searchPlaceholder);

    // Template formatter replaces variables cleanly.
    expect(formatString(strings.more.savedCount, { count: 21 })).toBe('21 saved');
    expect(formatString(si.guide.verifiedDateLabel, { date: '2026-12-01' })).toBe('තහවුරු කළේ · 2026-12-01');
  });
});

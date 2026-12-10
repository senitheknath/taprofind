import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, renderHook, waitFor } from '@testing-library/react-native';
import IndexRedirect from '@/app/index';
import { GUEST_SCOPE, PUBLIC_CACHE_SCOPE, cachedRead } from '@/cache/persistentCache';
import { flushRecentSearches, readRecentSearches, rememberSearch } from '@/cache/recentSearches';
import { bootstrapSchema, type Bootstrap } from '@/domain/public';
import { useBootstrap } from '@/hooks/useBootstrap';
import { useCatalog } from '@/hooks/useCatalog';
import { useGuide } from '@/hooks/useGuide';
import { useContentSync } from '@/hooks/useContentSync';
import { useRemoveSavedGuide, useSaved, useSavedMembership, useSaveGuide } from '@/hooks/useSaved';
import { getBootstrap } from '@/repositories/configRepository';
import { getCatalogPage } from '@/repositories/catalogRepository';
import { getGuide } from '@/repositories/guideRepository';
import { AuthProvider, useAuth } from '@/services/auth/AuthProvider';
import { endSession, resetContentSession, watchSession } from '@/services/auth/session';
import { onSnapshot } from '@/services/firebase/firestore';
import { usePreferencesStore } from '@/store/preferences';
import { TEST_CATALOG } from '@/testing/fixtures';

const mockRedirect = jest.fn((_props: { href: string }) => null);
jest.mock('expo-router', () => ({
  Redirect: (props: { href: string }) => mockRedirect(props),
}));
jest.mock('@/config/env', () => ({ configurationError: () => null }));
jest.mock('@/services/auth/google', () => ({ googleLogin: jest.fn(async () => undefined) }));
jest.mock('@/services/auth/session', () => ({
  watchSession: jest.fn(),
  resetContentSession: jest.fn(async () => undefined),
  endSession: jest.fn(async () => undefined),
}));
jest.mock('@/services/firebase', () => ({ firebaseClients: () => ({ db: {} }) }));
jest.mock('@/services/firebase/firestore', () => ({ doc: jest.fn(), onSnapshot: jest.fn() }));
jest.mock('@/repositories/configRepository', () => ({ getBootstrap: jest.fn() }));
jest.mock('@/repositories/catalogRepository', () => ({ getCatalogPage: jest.fn() }));
jest.mock('@/repositories/guideRepository', () => ({ getGuide: jest.fn() }));

const SAMPLE_BOOTSTRAP: Bootstrap = {
  schemaVersion: 1,
  contentVersion: 'v1-public',
  updatedAt: '2026-12-09T00:00:00.000Z',
  categories: [
    {
      id: 'identity',
      name: { en: 'Identity', si: 'අනන්‍යතාවය', ta: 'அடையாளம்' },
      fullTitle: { en: 'Identity Services', si: 'අනන්‍යතා සේවා', ta: 'அடையாள சேவைகள்' },
      guideCounts: { en: 1, si: 0, ta: 0 },
      iconName: 'FileText',
      featured: true,
      subFilters: [],
    },
  ],
  lifeEvents: [],
  emergencyNumbers: [
    {
      id: 'police',
      number: '119',
      label: { en: 'Police', si: 'පොලිසිය', ta: 'காவல்' },
      variant: 'police',
      iconName: 'Shield',
    },
  ],
  suggestedSearches: [],
};

let authListener: ((user: { uid: string; displayName: string | null; email: string | null; photoURL: string | null } | null) => void | Promise<void>) | null = null;

function createWrapper(client: QueryClient) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={client}>
        <AuthProvider>{children}</AuthProvider>
      </QueryClientProvider>
    );
  };
}

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  authListener = null;
  jest.mocked(watchSession).mockImplementation((listener) => {
    authListener = listener;
    void listener(null);
    return jest.fn();
  });
  usePreferencesStore.setState({
    selectedLanguage: 'en',
    themeMode: 'light',
    textScaleIndex: 0,
    hasCompletedOnboarding: false,
    isGuestMode: false,
    hasHydrated: true,
    fontsAvailable: true,
  });
});

it('persists guest mode across restarts and routes directly to /(tabs)', async () => {
  usePreferencesStore.setState({ hasCompletedOnboarding: true, isGuestMode: true, hasHydrated: true });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const Wrapper = createWrapper(client);

  await render(
    <Wrapper>
      <IndexRedirect />
    </Wrapper>,
  );

  await waitFor(() => expect(mockRedirect).toHaveBeenCalledWith(expect.objectContaining({ href: '/(tabs)' })));
  client.clear();
});

it('allows guests to browse and refresh public content while blocking pre-entry refresh and private writes', async () => {
  jest.mocked(getBootstrap).mockResolvedValue({
    data: SAMPLE_BOOTSTRAP,
    offline: false,
    syncedAt: Date.now(),
  });
  jest.mocked(getCatalogPage).mockResolvedValue({
    data: { items: [TEST_CATALOG], nextCursor: null },
    offline: false,
    syncedAt: Date.now(),
  });
  jest.mocked(getGuide).mockResolvedValue({
    data: {
      catalog: TEST_CATALOG,
      catalogId: TEST_CATALOG.catalogId,
      serviceId: TEST_CATALOG.serviceId,
      slug: TEST_CATALOG.slug,
      locale: 'en',
      visibility: 'published',
      sourceVersion: 1,
      title: TEST_CATALOG.title,
      summary: TEST_CATALOG.summary,
      eligibility: [],
      outcome: '',
      processingTime: '',
      lastVerified: TEST_CATALOG.lastVerified,
      confidence: 'official_confirmed',
      blocks: [],
      sources: [],
      relatedCatalogIds: [],
    },
    offline: false,
    syncedAt: Date.now(),
  });

  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = createWrapper(client);

  // Before entering guest mode: public queries stay disabled and refresh does not bypass guards.
  const { result, unmount } = await renderHook(
    () => ({
      auth: useAuth(),
      bootstrap: useBootstrap(),
      catalog: useCatalog({ locale: 'en', kind: 'guide' }),
      guide: useGuide('gd_fixture_en'),
      sync: useContentSync(),
      saved: useSaved(),
      membership: useSavedMembership('gd_fixture_en'),
      save: useSaveGuide(),
      remove: useRemoveSavedGuide(),
    }),
    { wrapper },
  );

  await waitFor(() => expect(result.current.auth.loading).toBe(false));
  expect(getBootstrap).not.toHaveBeenCalled();
  expect(await result.current.bootstrap.refresh()).toBeUndefined();
  expect(await result.current.catalog.refresh()).toBeUndefined();
  expect(await result.current.guide.refresh()).toBeUndefined();
  expect(getBootstrap).not.toHaveBeenCalled();

  // Enter guest mode: public content loads under PUBLIC_CACHE_SCOPE, live sync listener stays off.
  await act(async () => {
    result.current.auth.enterGuestMode();
  });
  await waitFor(() => expect(result.current.bootstrap.data?.data.contentVersion).toBe('v1-public'));
  await waitFor(() => expect(result.current.catalog.items).toHaveLength(1));
  await waitFor(() => expect(result.current.guide.data?.data.catalogId).toBe('gd_fixture_en'));

  expect(getBootstrap).toHaveBeenCalledWith(PUBLIC_CACHE_SCOPE);
  expect(getCatalogPage).toHaveBeenCalledWith(PUBLIC_CACHE_SCOPE, expect.objectContaining({ locale: 'en' }), null);
  expect(getGuide).toHaveBeenCalledWith(PUBLIC_CACHE_SCOPE, 'gd_fixture_en');
  expect(onSnapshot).not.toHaveBeenCalled();

  // Guest manual refresh works cleanly and invalidates public catalog/guide when version changes.
  jest.mocked(getBootstrap).mockResolvedValueOnce({
    data: { ...SAMPLE_BOOTSTRAP, contentVersion: 'v2-public' },
    offline: false,
    syncedAt: Date.now(),
  });
  await act(async () => {
    await result.current.bootstrap.refresh();
  });
  expect(getBootstrap).toHaveBeenCalledWith(PUBLIC_CACHE_SCOPE, true);

  // Private operations remain blocked for guests.
  expect(await result.current.saved.refresh()).toBeUndefined();
  expect(await result.current.membership.refresh()).toBeUndefined();
  await expect(result.current.save.mutateAsync(TEST_CATALOG)).rejects.toMatchObject({ code: 'app/auth-required' });
  await expect(result.current.remove.mutateAsync(TEST_CATALOG.catalogId)).rejects.toMatchObject({ code: 'app/auth-required' });

  await unmount();
  client.clear();
});

it('transitions cleanly from guest to signed-in user, switches accounts, and isolates private caches on logout', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = createWrapper(client);

  // Seed public cache + guest recent search.
  await cachedRead(PUBLIC_CACHE_SCOPE, 'publicConfig:bootstrap', 60_000, bootstrapSchema, async () => SAMPLE_BOOTSTRAP);
  await rememberSearch(GUEST_SCOPE, 'passport');
  await flushRecentSearches();

  const { result, unmount } = await renderHook(() => useAuth(), { wrapper });
  await waitFor(() => expect(result.current.loading).toBe(false));

  await act(async () => {
    result.current.enterGuestMode();
  });
  expect(result.current.guest).toBe(true);

  // Guest signs in as Alice -> guest flag turns off, private cache for Alice starts clean.
  await act(async () => {
    await authListener?.({ uid: 'alice', displayName: 'Alice', email: 'alice@example.com', photoURL: null });
  });
  await waitFor(() => expect(result.current.user?.uid).toBe('alice'));
  expect(result.current.guest).toBe(false);
  expect(await readRecentSearches('alice')).toEqual([]);

  await rememberSearch('alice', 'nic renewal');
  await flushRecentSearches();
  await AsyncStorage.setItem('taprofind:content:v1:alice:saved:null', '{"items":[]}');

  // Switch directly from Alice to Bob -> Alice's private disk cache & recent searches purged, public cache preserved!
  await act(async () => {
    await authListener?.({ uid: 'bob', displayName: 'Bob', email: 'bob@example.com', photoURL: null });
  });
  await waitFor(() => expect(result.current.user?.uid).toBe('bob'));
  expect(resetContentSession).toHaveBeenCalledTimes(1);
  expect(await AsyncStorage.getItem('taprofind:content:v1:alice:saved:null')).toBeNull();
  expect(await readRecentSearches('alice')).toEqual([]);
  expect(await AsyncStorage.getItem(`taprofind:content:v1:${PUBLIC_CACHE_SCOPE}:publicConfig:bootstrap`)).not.toBeNull();

  // Logout from Bob -> clears Bob's private data and resets content session.
  await AsyncStorage.setItem('taprofind:content:v1:bob:saved:null', '{"items":[]}');
  await act(async () => {
    await result.current.logout();
  });
  expect(endSession).toHaveBeenCalledTimes(1);
  expect(resetContentSession).toHaveBeenCalledTimes(2);
  expect(await AsyncStorage.getItem('taprofind:content:v1:bob:saved:null')).toBeNull();
  expect(result.current.user).toBeNull();
  expect(result.current.guest).toBe(false);

  await unmount();
  client.clear();
});

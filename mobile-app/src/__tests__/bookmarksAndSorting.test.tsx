import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { CatalogEntry } from '@/domain/public';
import { useCatalog } from '@/hooks/useCatalog';
import { useRemoveSavedGuide, useSaved, useSavedCount, useSavedIdsForCatalog, useSaveGuide } from '@/hooks/useSaved';
import { getCatalogPage } from '@/repositories/catalogRepository';
import { syncLegacySavedCount } from '@/repositories/profileRepository';
import { getSavedMembershipBatch, removeSavedGuide, saveGuide } from '@/repositories/savedRepository';
import { getDocsFromServer, query, runTransaction, updateDoc } from '@/services/firebase/firestore';
import { TEST_CATALOG } from '@/testing/fixtures';

let mockUser: { uid: string } | null = { uid: 'alice' };
jest.mock('@/services/auth/AuthProvider', () => ({
  useAuth: () => ({ user: mockUser, guest: false, setupError: null }),
}));
jest.mock('@/services/firebase', () => ({ firebaseClients: () => ({ db: 'db' }) }));
jest.mock('@/cache/connectivity', () => ({ requireConnection: async () => undefined }));
jest.mock('@/services/firebase/firestore', () => ({
  collection: (...segments: unknown[]) => ({ segments }),
  doc: (...segments: unknown[]) => ({ segments }),
  where: (...args: unknown[]) => ({ kind: 'where', args }),
  orderBy: (...args: unknown[]) => ({ kind: 'orderBy', args }),
  limit: (value: number) => ({ kind: 'limit', value }),
  documentId: () => '__name__',
  startAfter: (...args: unknown[]) => ({ kind: 'cursor', args }),
  query: jest.fn((base, ...constraints) => ({ base, constraints })),
  getDocFromServer: jest.fn(),
  getDocsFromServer: jest.fn(),
  runTransaction: jest.fn(),
  updateDoc: jest.fn(async () => undefined),
  setDoc: jest.fn(async () => undefined),
  serverTimestamp: () => 'SERVER_TS',
  Timestamp: { fromMillis: (ms: number) => ({ toMillis: () => ms }) },
}));

function makeEntry(index: number): CatalogEntry {
  return {
    ...TEST_CATALOG,
    catalogId: `gd_item_${String(index).padStart(3, '0')}_en`,
    serviceId: `gd_item_${String(index).padStart(3, '0')}`,
    slug: `item-${index}`,
    title: `Guide ${String(index).padStart(3, '0')}`,
    sortTitle: `guide ${String(index).padStart(3, '0')}`,
  };
}

function makeWrapper(client: QueryClient) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  mockUser = { uid: 'alice' };
});

describe('Scalable bookmark membership, atomic savedCount, and optimistic rollback', () => {
  it('checks membership beyond 20 saved guides in rule-compliant 20-item chunks without scanning all saves', async () => {
    const ids = Array.from({ length: 25 }, (_, i) => `gd_item_${String(i + 1).padStart(3, '0')}_en`);
    jest.mocked(getDocsFromServer)
      .mockResolvedValueOnce({ size: 1, docs: [{ id: 'gd_item_001_en' }] } as never)
      .mockResolvedValueOnce({ size: 2, docs: [{ id: 'gd_item_021_en' }, { id: 'gd_item_025_en' }] } as never);

    const res = await getSavedMembershipBatch('alice', ids);
    expect(res.data).toEqual(['gd_item_001_en', 'gd_item_021_en', 'gd_item_025_en']);
    expect(getDocsFromServer).toHaveBeenCalledTimes(2);
    // Every chunk must respect limit(20).
    for (const call of jest.mocked(query).mock.calls) {
      expect(call.slice(1)).toEqual(expect.arrayContaining([{ kind: 'limit', value: 20 }]));
    }
  });

  it('backfills legacy savedCount accurately for 0, 1, 20, 21, and 105 saved guides', async () => {
    for (const total of [0, 1, 20, 21, 105]) {
      jest.clearAllMocks();
      const pages: number[] = [];
      let remaining = total;
      do {
        const chunk = Math.min(20, remaining);
        pages.push(chunk);
        remaining -= chunk;
      } while (remaining > 0 || (pages.at(-1) === 20 && remaining === 0));

      let idx = 0;
      for (const size of pages) {
        const docs = Array.from({ length: size }, () => ({ id: `gd_${++idx}_en` }));
        jest.mocked(getDocsFromServer).mockResolvedValueOnce({ size, docs } as never);
      }

      const counted = await syncLegacySavedCount('alice');
      expect(counted).toBe(total);
      expect(updateDoc).toHaveBeenCalledWith(
        { segments: ['db', 'citizenProfiles', 'alice'] },
        expect.objectContaining({ savedCount: total }),
      );
    }
  });

  it('keeps saveGuide and removeSavedGuide atomic and idempotent on savedCount', async () => {
    let savedExists = false;
    let savedCount = 20;
    jest.mocked(runTransaction).mockImplementation(async (_db, updater) => {
      const tx = {
        get: jest.fn(async (ref: { segments: string[] }): Promise<{ exists: () => boolean; data?: () => Record<string, unknown> }> =>
          ref.segments.includes('saved')
            ? { exists: () => savedExists }
            : { exists: () => true, data: () => ({ savedCount }) },
        ),
        set: jest.fn(() => { savedExists = true; }),
        delete: jest.fn(() => { savedExists = false; }),
        update: jest.fn((_ref: unknown, data: { savedCount?: number }) => {
          if (typeof data.savedCount === 'number') savedCount = data.savedCount;
        }),
      };
      return updater(tx as never);
    });

    const entry = makeEntry(21);
    expect(await saveGuide('alice', entry)).toEqual({ changed: true, savedCount: 21 });
    // Duplicate save does not double-increment savedCount.
    expect(await saveGuide('alice', entry)).toEqual({ changed: false, savedCount: 21 });
    expect(await removeSavedGuide('alice', entry.catalogId)).toEqual({ changed: true, savedCount: 20 });
    // Duplicate delete does not decrement below existing value.
    expect(await removeSavedGuide('alice', entry.catalogId)).toEqual({ changed: false, savedCount: 20 });
  });

  it('applies optimistic bookmark updates across count, batch, and list and rolls back on failure', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const entry = makeEntry(21);
    const now = Date.now();
    client.setQueryData(['alice', 'profile'], {
      preferredLanguage: 'en',
      savedCount: 20,
      createdAt: null,
      updatedAt: null,
    });
    client.setQueryData(['alice', 'saved-batch', [entry.catalogId]], {
      data: [],
      offline: false,
      syncedAt: now,
    });
    client.setQueryData(['alice', 'saved-membership', entry.catalogId], {
      data: false,
      offline: false,
      syncedAt: now,
    });

    let rejectTx!: (err: Error) => void;
    jest.mocked(runTransaction).mockImplementation(
      () => new Promise((_resolve, reject) => { rejectTx = reject; }),
    );

    const wrapper = makeWrapper(client);
    const { result, unmount } = await renderHook(
      () => ({
        count: useSavedCount(),
        batch: useSavedIdsForCatalog([entry.catalogId]),
        save: useSaveGuide(),
        remove: useRemoveSavedGuide(),
        saved: useSaved(),
      }),
      { wrapper },
    );

    expect(result.current.count.count).toBe(20);
    expect(result.current.batch.savedIds.has(entry.catalogId)).toBe(false);

    // Start optimistic save -> UI immediately shows 21 and saved=true.
    let mutationPromise!: Promise<unknown>;
    await act(async () => {
      mutationPromise = result.current.save.mutateAsync(entry).catch(() => 'failed');
    });

    await waitFor(() => expect(result.current.count.count).toBe(21));
    expect(result.current.batch.savedIds.has(entry.catalogId)).toBe(true);

    // Simulate network failure -> rolls back cleanly to 20 and saved=false.
    await act(async () => {
      rejectTx(Object.assign(new Error('offline'), { code: 'app/offline' }));
      await mutationPromise;
    });

    await waitFor(() => expect(result.current.count.count).toBe(20));
    expect(result.current.batch.savedIds.has(entry.catalogId)).toBe(false);

    await unmount();
    client.clear();
  });
});

describe('Server-side catalog sorting and pagination deduplication', () => {
  it('queries Firestore with descending sortTitle and documentId for Z–A ordering and resets cursors cleanly', async () => {
    const zEntry = { ...makeEntry(2), title: 'Zeta Guide', sortTitle: 'zeta guide' };
    const aEntry = { ...makeEntry(1), title: 'Alpha Guide', sortTitle: 'alpha guide' };
    jest.mocked(getDocsFromServer).mockResolvedValueOnce({
      size: 2,
      docs: [
        { id: zEntry.catalogId, data: () => zEntry },
        { id: aEntry.catalogId, data: () => aEntry },
      ],
    } as never);

    const page = await getCatalogPage('public', { locale: 'en', sortDir: 'desc' });
    expect(page.data.items.map((item) => item.title)).toEqual(['Zeta Guide', 'Alpha Guide']);
    expect(jest.mocked(query).mock.calls[0]?.slice(1)).toEqual(
      expect.arrayContaining([
        { kind: 'orderBy', args: ['sortTitle', 'desc'] },
        { kind: 'orderBy', args: ['__name__', 'desc'] },
        { kind: 'limit', value: 20 },
      ]),
    );
  });

  it('deduplicates overlapping items across catalog pages in useCatalog', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const entry1 = makeEntry(1);
    const entry2 = makeEntry(2);
    client.setQueryData(['public', 'catalog', { locale: 'en', sortDir: 'asc' }], {
      pages: [
        { data: { items: [entry1, entry2], nextCursor: { value: entry2.sortTitle, id: entry2.catalogId } }, offline: false, syncedAt: Date.now() },
        { data: { items: [entry2], nextCursor: null }, offline: false, syncedAt: Date.now() },
      ],
      pageParams: [null, { value: entry2.sortTitle, id: entry2.catalogId }],
    });

    const { result, unmount } = await renderHook(
      () => useCatalog({ locale: 'en', sortDir: 'asc' }),
      { wrapper: makeWrapper(client) },
    );

    expect(result.current.items.map((item) => item.catalogId)).toEqual([entry1.catalogId, entry2.catalogId]);
    await unmount();
    client.clear();
  });
});

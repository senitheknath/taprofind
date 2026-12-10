import AsyncStorage from '@react-native-async-storage/async-storage';
import { renderHook } from '@testing-library/react-native';
import { flushRecentSearches, readRecentSearches } from '@/cache/recentSearches';
import { parseCitizenQuery, useCitizenSearch } from '@/hooks/useCitizenSearch';
import { getSavedMembership, removeSavedGuide } from '@/repositories/savedRepository';
import { getDocFromServer, getDocsFromServer, runTransaction } from '@/services/firebase/firestore';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@/services/auth/AuthProvider', () => ({ useAuth: () => ({ user: { uid: 'alice' }, guest: false }) }));
jest.mock('@/services/firebase', () => ({ firebaseClients: () => ({ db: 'db' }) }));
jest.mock('@/cache/connectivity', () => ({ requireConnection: async () => undefined }));
jest.mock('@/services/firebase/firestore', () => ({
  doc: (...segments: unknown[]) => segments,
  getDocFromServer: jest.fn(),
  getDocsFromServer: jest.fn(),
  runTransaction: jest.fn(),
  serverTimestamp: () => 'SERVER_TS',
}));

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

it('records deliberate submissions and preserves their route filter, but parsing an incoming query does not write history', async () => {
  expect(parseCitizenQuery('  incoming guide  ')).toBe('incoming guide');
  const { result } = await renderHook(useCitizenSearch);
  expect(result.current.openResults(' x ')).toBeNull();
  result.current.openResults(' Passport ', 'guide');
  result.current.submitQuery(' education ');
  await flushRecentSearches();

  expect(mockPush).toHaveBeenCalledTimes(1);
  expect(mockPush).toHaveBeenCalledWith({
    pathname: '/search-results',
    params: { q: 'Passport', type: 'guide' },
  });
  expect(await readRecentSearches('alice')).toEqual(['education', 'Passport']);
  expect(await readRecentSearches('bob')).toEqual([]);
});

it('checks one owner bookmark without reading pages and refreshes it after atomic removal', async () => {
  jest.mocked(getDocFromServer)
    .mockResolvedValueOnce({ exists: () => true } as never)
    .mockResolvedValueOnce({ exists: () => false } as never);
  jest.mocked(runTransaction).mockImplementation(async (_db, updater) => {
    const tx = {
      get: jest.fn(async (ref: unknown[]): Promise<{ exists: () => boolean; data?: () => Record<string, unknown> }> =>
        ref.includes('saved')
          ? { exists: () => true }
          : { exists: () => true, data: () => ({ savedCount: 3 }) },
      ),
      delete: jest.fn(),
      update: jest.fn(),
      set: jest.fn(),
    };
    return updater(tx as never);
  });
  expect((await getSavedMembership('alice', 'older-guide')).data).toBe(true);
  const removed = await removeSavedGuide('alice', 'older-guide');
  expect(removed).toEqual({ changed: true, savedCount: 2 });
  expect((await getSavedMembership('alice', 'older-guide')).data).toBe(false);

  expect(getDocFromServer).toHaveBeenCalledWith(['db', 'citizenProfiles', 'alice', 'saved', 'older-guide']);
  expect(getDocsFromServer).not.toHaveBeenCalled();
});

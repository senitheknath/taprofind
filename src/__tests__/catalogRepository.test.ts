import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDocsFromServer, query } from '@react-native-firebase/firestore';
import { getCatalogPage } from '@/repositories/catalogRepository';
import { TEST_CATALOG } from '@/testing/fixtures';
jest.mock('@/services/firebase', () => ({ firebaseClients: () => ({ db: {} }) }));
jest.mock('@react-native-firebase/firestore', () => ({
  collection: (...path: unknown[]) => ({ path }),
  where: (...args: unknown[]) => ({ kind: 'where', args }),
  orderBy: (...args: unknown[]) => ({ kind: 'orderBy', args }),
  limit: (value: number) => ({ kind: 'limit', value }),
  documentId: () => '__name__',
  startAfter: (...args: unknown[]) => ({ kind: 'cursor', args }),
  query: jest.fn((base, ...constraints) => ({ base, constraints })),
  getDocsFromServer: jest.fn(),
}));
beforeEach(async () => { jest.clearAllMocks(); await AsyncStorage.clear(); });
it('makes one query with publication, language, type, search, limit and cursor constraints', async () => {
  jest.mocked(getDocsFromServer).mockResolvedValue({ size: 1, docs: [{ id: TEST_CATALOG.catalogId, data: () => TEST_CATALOG }] } as never);
  const result = await getCatalogPage('one', { locale: 'en', kind: 'guide', search: ' Fixture ' }, { value: 'earlier', id: 'gd_earlier_en' });
  expect(result.data.items).toEqual([TEST_CATALOG]);
  expect(getDocsFromServer).toHaveBeenCalledTimes(1);
  expect(jest.mocked(query).mock.calls[0]?.slice(1)).toEqual(expect.arrayContaining([
    { kind: 'where', args: ['visibility', '==', 'published'] },
    { kind: 'where', args: ['locale', '==', 'en'] },
    { kind: 'where', args: ['kind', '==', 'guide'] },
    { kind: 'where', args: ['searchKeys', 'array-contains', 'fixture'] },
    { kind: 'limit', value: 20 }, { kind: 'cursor', args: ['earlier', 'gd_earlier_en'] },
  ]));
});
it('does not issue a server query for a one-character search', async () => {
  await expect(getCatalogPage('one', { locale: 'en', search: 'a' })).rejects.toThrow('two');
  expect(getDocsFromServer).not.toHaveBeenCalled();
});
it('rejects mismatched document identities', async () => {
  jest.mocked(getDocsFromServer).mockResolvedValue({ size: 1, docs: [{ id: 'wrong', data: () => TEST_CATALOG }] } as never);
  await expect(getCatalogPage('one', { locale: 'en' })).rejects.toThrow('identity');
});

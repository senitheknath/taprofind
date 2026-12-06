import { QueryClient } from '@tanstack/react-query';
import { contentSynchronizer } from '@/cache/contentSync';
import { invalidatePublicContent } from '@/cache/persistentCache';
jest.mock('@/cache/persistentCache', () => ({ invalidatePublicContent: jest.fn(async () => undefined), storeBootstrap: jest.fn(async () => undefined) }));
const signal = (contentVersion: string) => ({ schemaVersion: 1, contentVersion, updatedAt: '2026-12-04T00:00:00.000Z', categories: [], lifeEvents: [], emergencyNumbers: [], suggestedSearches: [] });
beforeEach(() => jest.clearAllMocks());
it('invalidates catalog and guide caches for this citizen once per publication', async () => {
  const client = new QueryClient();
  client.setQueryData(['one', 'catalog', {}], { pages: [] });
  client.setQueryData(['one', 'guide', 'guide_en'], { title: 'Old' });
  client.setQueryData(['one', 'saved'], ['saved']);
  client.setQueryData(['two', 'catalog', {}], { pages: [] });
  const sync = contentSynchronizer('one', client, () => true);
  await sync(signal('first')); await sync(signal('first'));
  expect(invalidatePublicContent).toHaveBeenCalledTimes(1);
  expect(client.getQueryState(['one', 'catalog', {}])?.isInvalidated).toBe(true);
  expect(client.getQueryState(['one', 'guide', 'guide_en'])?.isInvalidated).toBe(true);
  expect(client.getQueryState(['two', 'catalog', {}])?.isInvalidated).toBe(false);
  expect(client.getQueryState(['one', 'saved'])?.isInvalidated).toBe(false);
  await sync(signal('second'));
  expect(invalidatePublicContent).toHaveBeenCalledTimes(2);
  expect(client.getQueryData(['one', 'bootstrap'])).toMatchObject({ data: { contentVersion: 'second' }, offline: false });
  client.clear();
});
it('serializes rapid publications so the latest signal wins', async () => {
  const client = new QueryClient(), sync = contentSynchronizer('one', client, () => true);
  await Promise.all([sync(signal('first')), sync(signal('second')), sync(signal('third'))]);
  expect(client.getQueryData(['one', 'bootstrap'])).toMatchObject({ data: { contentVersion: 'third' } });
  client.clear();
});
it('ignores invalid signals and stops applying content after logout', async () => {
  const client = new QueryClient(); let active = true;
  const sync = contentSynchronizer('one', client, () => active);
  await expect(sync({ contentVersion: 'invalid' })).rejects.toThrow();
  active = false; await sync(signal('late'));
  expect(client.getQueryData(['one', 'bootstrap'])).toBeUndefined();
  expect(invalidatePublicContent).not.toHaveBeenCalled();
  client.clear();
});

import AsyncStorage from '@react-native-async-storage/async-storage';
import { z } from 'zod';
import { QueryClient } from '@tanstack/react-query';
import { contentSynchronizer } from '@/cache/contentSync';
import { bootstrapSchema } from '@/domain/public';
import { cachedRead, clearAccountCache, invalidatePublicContent } from '@/cache/persistentCache';
const schema = z.object({ title: z.string() }).strict();
beforeEach(async () => { await AsyncStorage.clear(); });
it('keeps the latest published categories available after an offline restart', async () => {
  const client = new QueryClient();
  const sync = contentSynchronizer('citizen', client, () => true);
  const bootstrap = {
    schemaVersion: 1, contentVersion: 'first', updatedAt: '2026-12-05T00:00:00.000Z',
    categories: [], lifeEvents: [], emergencyNumbers: [], suggestedSearches: [],
  };
  try {
    await sync(bootstrap);
    await sync({ ...bootstrap, contentVersion: 'second' });
    client.clear();
    const cached = await cachedRead('citizen', 'publicConfig:bootstrap', 0, bootstrapSchema, async () => {
      throw Object.assign(new Error('offline'), { code: 'unavailable' });
    });
    expect(cached).toMatchObject({ offline: true, data: { contentVersion: 'second' } });
  } finally {
    client.clear();
  }
});
it('shares an in-flight request and reuses the fresh disk cache across calls', async () => {
  const fetcher = jest.fn(async () => ({ title: 'Server content' }));
  const [a, b] = await Promise.all([cachedRead('one', 'guide:test', 60000, schema, fetcher), cachedRead('one', 'guide:test', 60000, schema, fetcher)]);
  expect(a.data).toEqual(b.data); expect(fetcher).toHaveBeenCalledTimes(1);
  await cachedRead('one', 'guide:test', 60000, schema, fetcher);
  expect(fetcher).toHaveBeenCalledTimes(1);
});
it('uses stale content only for network failures, never for denied access', async () => {
  await cachedRead('one', 'guide:test', 0, schema, async () => ({ title: 'Published' }));
  const network = () => Promise.reject(Object.assign(new Error('offline'), { code: 'firestore/unavailable' }));
  expect((await cachedRead('one', 'guide:test', 0, schema, network)).offline).toBe(true);
  await expect(cachedRead('one', 'guide:test', 0, schema, () => Promise.reject(Object.assign(new Error('denied'), { code: 'firestore/permission-denied' })))).rejects.toThrow('denied');
});
it('isolates users and clears account data on sign-out', async () => {
  const fetcher = jest.fn(async () => ({ title: 'Published' }));
  await cachedRead('one', 'guide:test', 60000, schema, fetcher);
  await cachedRead('two', 'guide:test', 60000, schema, fetcher);
  expect(fetcher).toHaveBeenCalledTimes(2);
  await clearAccountCache('one');
  await cachedRead('one', 'guide:test', 60000, schema, fetcher);
  expect(fetcher).toHaveBeenCalledTimes(3);
});
it('ignores corrupt local records and fails rather than inventing server content', async () => {
  await AsyncStorage.setItem('taprofind:content:v1:one:guide:test', '{bad');
  await expect(cachedRead('one', 'guide:test', 60000, schema, async () => ({ title: 42 } as unknown as { title: string }))).rejects.toThrow();
});
it('does not repopulate an account cache after sign-out races an active read', async () => {
  let resolve!: (value: { title: string }) => void;
  const request = cachedRead('one', 'guide:late', 60000, schema, () => new Promise((done) => { resolve = done; }));
  await new Promise((done) => setTimeout(done, 0));
  await clearAccountCache('one'); resolve({ title: 'Late' }); await request;
  expect(await AsyncStorage.getItem('taprofind:content:v1:one:guide:late')).toBeNull();
});
it('a publication bypasses old in-flight content without removing saved data', async () => {
  let resolve!: (value: { title: string }) => void;
  await AsyncStorage.setItem('taprofind:content:v1:one:saved:test', 'saved');
  await AsyncStorage.setItem('taprofind:content:v1:one:contacts:active', '{"data":[],"syncedAt":1}');
  await AsyncStorage.setItem('taprofind:content:v1:one:agencies:active', '{"data":[],"syncedAt":1}');
  const old = cachedRead('one', 'publicCatalog:test', 60000, schema, () => new Promise((done) => { resolve = done; }));
  await new Promise((done) => setTimeout(done, 0));
  await invalidatePublicContent('one');
  const fresh = await cachedRead('one', 'publicCatalog:test', 60000, schema, async () => ({ title: 'New' }));
  resolve({ title: 'Old' }); await old;
  expect(fresh.data.title).toBe('New');
  const disk = await AsyncStorage.getItem('taprofind:content:v1:one:publicCatalog:test');
  expect(JSON.parse(disk!).data.title).toBe('New');
  expect(await AsyncStorage.getItem('taprofind:content:v1:one:contacts:active')).toBeNull();
  expect(await AsyncStorage.getItem('taprofind:content:v1:one:agencies:active')).toBeNull();
  expect(await AsyncStorage.getItem('taprofind:content:v1:one:saved:test')).toBe('saved');
});

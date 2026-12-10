import AsyncStorage from '@react-native-async-storage/async-storage';
import type { z } from 'zod';
import type { Resource } from '@/domain/public';
import { recordOperation } from '@/diagnostics/operations';
import { isTransient } from './queryClient';
const PREFIX = 'taprofind:content:v1:';
const inflight = new Map<string, Promise<Resource<unknown>>>();
const diskWrites = new Set<Promise<void>>();
let epoch = 0;
export const PUBLIC_CACHE_SCOPE = 'public';
export const GUEST_SCOPE = 'guest';
export const BOOTSTRAP_CACHE_KEY = 'publicConfig:bootstrap';

export async function storeBootstrap<T>(uid: string, resource: Resource<T>) {
  const write = AsyncStorage.setItem(PREFIX + uid + ':' + BOOTSTRAP_CACHE_KEY, JSON.stringify(resource));
  diskWrites.add(write);
  try { await write; } catch { /* Continue using the in-memory snapshot. */ }
  finally { diskWrites.delete(write); }
}
export async function cachedRead<T>(uid: string, key: string, ttl: number, schema: z.ZodType<T>, fetcher: () => Promise<T>, force = false): Promise<Resource<T>> {
  const storageKey = PREFIX + uid + ':' + key;
  const pending = inflight.get(storageKey);
  if (pending) return pending as Promise<Resource<T>>;
  const generation = epoch;
  const request = (async () => {
    let cached: Resource<T> | null = null;
    try {
      const raw = await AsyncStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw) as Resource<unknown>;
        if (Number.isFinite(saved.syncedAt)) cached = { data: schema.parse(saved.data), syncedAt: saved.syncedAt, offline: false };
      }
    } catch { /* A corrupt or unavailable disk cache must not prevent server reads. */ }
    if (!force && cached && Date.now() - cached.syncedAt < ttl) {
      recordOperation(key.split(':')[0] ?? key, { cacheHits: 1 });
      return cached;
    }
    try {
      const data = schema.parse(await fetcher());
      const result = { data, syncedAt: Date.now(), offline: false };
      if (generation === epoch) {
        const write = AsyncStorage.setItem(storageKey, JSON.stringify(result));
        diskWrites.add(write);
        try { await write; } catch { /* Memory/native cache still works. */ }
        finally { diskWrites.delete(write); }
      }
      return result;
    } catch (error) {
      if (cached && isTransient(error)) return { ...cached, offline: true };
      try { if (generation === epoch) await AsyncStorage.removeItem(storageKey); } catch { /* Do not mask the server failure. */ }
      throw error;
    }
  })();
  inflight.set(storageKey, request as Promise<Resource<unknown>>);
  try { return await request; } finally { if (inflight.get(storageKey) === request) inflight.delete(storageKey); }
}
export async function clearAccountCache(uid: string) {
  epoch++;
  inflight.clear();
  await Promise.allSettled([...diskWrites]);
  const keys = (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith(PREFIX + uid + ':'));
  if (keys.length) await AsyncStorage.multiRemove(keys);
}
export async function invalidateDisk(uid: string, prefix: string) {
  // Reads started before invalidation must not restore stale data afterwards.
  epoch++;
  for (const key of inflight.keys()) if (key.startsWith(PREFIX + uid + ':' + prefix)) inflight.delete(key);
  await Promise.allSettled([...diskWrites]);
  const keys = (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith(PREFIX + uid + ':' + prefix));
  if (keys.length) await AsyncStorage.multiRemove(keys);
}
export async function invalidatePublicContent(uid: string) {
  await Promise.all([
    invalidateDisk(uid, 'publicCatalog:'),
    invalidateDisk(uid, 'publicGuideDetails:'),
    invalidateDisk(uid, 'contacts:'),
    invalidateDisk(uid, 'agencies:'),
  ]);
}

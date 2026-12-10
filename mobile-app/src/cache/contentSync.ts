import type { QueryClient } from '@tanstack/react-query';
import { bootstrapSchema } from '@/domain/public';
import { invalidatePublicContent, storeBootstrap } from './persistentCache';

// Serialize publications so a slower refresh cannot restore an older version.
export function contentSynchronizer(uid: string, client: QueryClient, active: () => boolean) {
  let version: string | undefined;
  let pending = Promise.resolve();
  return (value: unknown) => {
    pending = pending.catch(() => undefined).then(async () => {
      if (!active()) return;
      const data = bootstrapSchema.parse(value);
      if (data.contentVersion === version) return;
      const publicQuery = (query: { queryKey: readonly unknown[] }) => query.queryKey[0] === uid
        && ['bootstrap', 'catalog', 'guide', 'related-guides', 'contacts', 'agencies'].includes(String(query.queryKey[1]));
      await client.cancelQueries({ predicate: publicQuery });
      await invalidatePublicContent(uid);
      if (!active()) return;
      const resource = { data, syncedAt: Date.now(), offline: false };
      await storeBootstrap(uid, resource);
      if (!active()) return;
      client.setQueryData([uid, 'bootstrap'], resource);
      // Inactive pages become stale; only visible content is fetched now.
      await client.invalidateQueries({ predicate: (query) => publicQuery(query) && query.queryKey[1] !== 'bootstrap' });
      if (active()) version = data.contentVersion;
    });
    return pending;
  };
}

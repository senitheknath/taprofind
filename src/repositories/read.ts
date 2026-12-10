import { doc, getDocFromServer } from '@/services/firebase/firestore';
import type { z } from 'zod';
import { cachedRead } from '@/cache/persistentCache';
import { recordOperation } from '@/diagnostics/operations';
import { firebaseClients } from '@/services/firebase';

export function documentRead<T>(uid: string, collection: string, id: string, schema: z.ZodType<T>, ttl: number, force = false) {
  return cachedRead(uid, collection + ':' + id, ttl, schema, async () => {
    recordOperation(collection, { serverRequests: 1 });
    const snapshot = await getDocFromServer(doc(firebaseClients().db, collection, id));
    recordOperation(collection, { documentsRead: 1 });
    if (!snapshot.exists()) throw Object.assign(new Error('This content has not been published or is no longer available.'), { code: 'not-found' });
    return schema.parse(snapshot.data());
  }, force);
}

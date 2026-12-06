import { requireConnection } from '@/cache/connectivity';
import { collection, deleteDoc, doc, documentId, getDocFromServer, getDocsFromServer, limit, orderBy, query, serverTimestamp, setDoc, startAfter, Timestamp, type QueryConstraint } from '@/services/firebase/firestore';
import { z } from 'zod';
import { cachedRead, invalidateDisk } from '@/cache/persistentCache';
import { savedSchema, type CatalogEntry, type Cursor } from '@/domain/public';
import { firebaseClients } from '@/services/firebase';
import { recordOperation } from '@/diagnostics/operations';
import { PAGE_SIZE } from './catalogRepository';
const row = savedSchema.extend({ savedAt: z.number() });
const schema = z.object({ items: z.array(row).max(PAGE_SIZE), nextCursor: z.object({ value: z.number(), id: z.string() }).nullable() });
export function getSavedPage(uid: string, cursor: Cursor | null = null, force = false) {
  return cachedRead(uid, 'saved:' + JSON.stringify(cursor), 15 * 60_000, schema, async () => {
    const base: QueryConstraint[] = [orderBy('savedAt', 'desc'), orderBy(documentId(), 'desc'), limit(PAGE_SIZE)];
    if (cursor) base.push(startAfter(Timestamp.fromMillis(Number(cursor.value)), cursor.id));
    recordOperation('saved', { serverRequests: 1 });
    const result = await getDocsFromServer(query(collection(firebaseClients().db, 'citizenProfiles', uid, 'saved'), ...base));
    recordOperation('saved', { documentsRead: Math.max(1, result.size) });
    const items = result.docs.map((entry) => {
      const data = entry.data();
      const parsed = row.parse({ ...data, savedAt: (data.savedAt as { toMillis(): number }).toMillis() });
      if (parsed.catalogId !== entry.id) throw new Error('Saved item identity is invalid.');
      return parsed;
    });
    const last = items.at(-1);
    return { items, nextCursor: items.length === PAGE_SIZE && last ? { value: last.savedAt, id: last.catalogId } : null };
  }, force);
}
export function getSavedMembership(uid: string, catalogId: string) {
  return cachedRead(uid, 'saved:membership:' + catalogId, 15 * 60_000, z.boolean(), async () => {
    const snapshot = await getDocFromServer(doc(firebaseClients().db, 'citizenProfiles', uid, 'saved', catalogId));
    recordOperation('saved', { serverRequests: 1, documentsRead: 1 });
    return snapshot.exists();
  });
}

export async function saveGuide(uid: string, entry: CatalogEntry) {
  const data = savedSchema.parse({ catalogId: entry.catalogId, locale: entry.locale, sourceVersion: entry.sourceVersion,
    kind: entry.kind, categoryId: entry.categoryId, title: entry.title, summary: entry.summary,
    agencyName: entry.agencyName, sourceDomain: entry.sourceDomain, sourceUrl: entry.sourceUrl,
    lastVerified: entry.confidence === 'official_confirmed' ? entry.lastVerified : '', savedAt: serverTimestamp() });
  await requireConnection();
  await setDoc(doc(firebaseClients().db, 'citizenProfiles', uid, 'saved', entry.catalogId), data);
  recordOperation('saved', { writes: 1 });
  await invalidateDisk(uid, 'saved:');
}
export async function removeSavedGuide(uid: string, catalogId: string) {
  await requireConnection();
  await deleteDoc(doc(firebaseClients().db, 'citizenProfiles', uid, 'saved', catalogId));
  recordOperation('saved', { deletes: 1 });
  await invalidateDisk(uid, 'saved:');
}

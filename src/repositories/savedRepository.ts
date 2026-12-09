import { requireConnection } from '@/cache/connectivity';
import {
  collection,
  doc,
  documentId,
  getDocFromServer,
  getDocsFromServer,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  startAfter,
  Timestamp,
  where,
  type QueryConstraint,
} from '@/services/firebase/firestore';
import { z } from 'zod';
import { cachedRead, invalidateDisk } from '@/cache/persistentCache';
import { idSchema, savedSchema, type CatalogEntry, type Cursor } from '@/domain/public';
import { getVerifiedDate } from '@/domain/verification';
import { firebaseClients } from '@/services/firebase';
import { recordOperation } from '@/diagnostics/operations';
import { PAGE_SIZE } from './catalogRepository';

const row = savedSchema.extend({ savedAt: z.number() });
export type SavedRow = z.infer<typeof row>;
const schema = z.object({
  items: z.array(row).max(PAGE_SIZE),
  nextCursor: z.object({ value: z.number(), id: z.string() }).nullable(),
});
const batchMembershipSchema = z.array(idSchema);

export interface SaveMutationResult {
  changed: boolean;
  savedCount?: number;
}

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

/**
 * Checks bookmark membership for an arbitrary set of visible catalog IDs without reading the full
 * saved collection. Uses rule-compliant `limit(20)` chunks so guides saved beyond page 1 remain accurate.
 */
export function getSavedMembershipBatch(uid: string, rawIds: readonly string[], force = false) {
  const uniqueIds = Array.from(
    new Set(rawIds.filter((value) => idSchema.safeParse(value).success)),
  ).sort();
  return cachedRead(
    uid,
    'saved:batch:' + JSON.stringify(uniqueIds),
    15 * 60_000,
    batchMembershipSchema,
    async () => {
      if (!uniqueIds.length) return [];
      const savedCol = collection(firebaseClients().db, 'citizenProfiles', uid, 'saved');
      const found: string[] = [];
      for (let start = 0; start < uniqueIds.length; start += PAGE_SIZE) {
        const chunk = uniqueIds.slice(start, start + PAGE_SIZE);
        recordOperation('saved', { serverRequests: 1 });
        const snap = await getDocsFromServer(
          query(savedCol, where(documentId(), 'in', chunk), limit(PAGE_SIZE)),
        );
        recordOperation('saved', { documentsRead: Math.max(1, snap.size) });
        for (const entry of snap.docs) {
          if (idSchema.safeParse(entry.id).success) found.push(entry.id);
        }
      }
      return found.sort();
    },
    force,
  );
}

export async function saveGuide(uid: string, entry: CatalogEntry): Promise<SaveMutationResult> {
  const data = savedSchema.parse({
    catalogId: entry.catalogId,
    locale: entry.locale,
    sourceVersion: entry.sourceVersion,
    kind: entry.kind,
    categoryId: entry.categoryId,
    title: entry.title,
    summary: entry.summary,
    agencyName: entry.agencyName,
    sourceDomain: entry.sourceDomain,
    sourceUrl: entry.sourceUrl,
    lastVerified: getVerifiedDate(entry.confidence, entry.lastVerified) ?? '',
    savedAt: serverTimestamp(),
  });
  await requireConnection();
  const { db } = firebaseClients();
  const savedRef = doc(db, 'citizenProfiles', uid, 'saved', entry.catalogId);
  const profileRef = doc(db, 'citizenProfiles', uid);

  const outcome = await runTransaction<SaveMutationResult>(db, async (tx) => {
    const [savedSnap, profileSnap] = await Promise.all([tx.get(savedRef), tx.get(profileRef)]);
    recordOperation('saved', { serverRequests: 1, documentsRead: 2 });
    const alreadySaved = savedSnap.exists();
    tx.set(savedRef, data);
    let savedCount: number | undefined;
    if (profileSnap.exists()) {
      const profileData = profileSnap.data() as { savedCount?: unknown } | undefined;
      if (typeof profileData?.savedCount === 'number' && Number.isInteger(profileData.savedCount)) {
        savedCount = alreadySaved ? profileData.savedCount : profileData.savedCount + 1;
        if (!alreadySaved) {
          tx.update(profileRef, { savedCount, updatedAt: serverTimestamp() });
        }
      }
    } else {
      savedCount = 1;
      tx.set(profileRef, {
        preferredLanguage: entry.locale,
        savedCount: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { changed: !alreadySaved, savedCount };
  });

  recordOperation('saved', { writes: outcome.changed ? 2 : 1 });
  await Promise.all([invalidateDisk(uid, 'saved:'), invalidateDisk(uid, 'profile:')]);
  return outcome;
}

export async function removeSavedGuide(uid: string, catalogId: string): Promise<SaveMutationResult> {
  idSchema.parse(catalogId);
  await requireConnection();
  const { db } = firebaseClients();
  const savedRef = doc(db, 'citizenProfiles', uid, 'saved', catalogId);
  const profileRef = doc(db, 'citizenProfiles', uid);

  const outcome = await runTransaction<SaveMutationResult>(db, async (tx) => {
    const [savedSnap, profileSnap] = await Promise.all([tx.get(savedRef), tx.get(profileRef)]);
    recordOperation('saved', { serverRequests: 1, documentsRead: 2 });
    const existed = savedSnap.exists();
    if (existed) tx.delete(savedRef);
    let savedCount: number | undefined;
    if (profileSnap.exists()) {
      const profileData = profileSnap.data() as { savedCount?: unknown } | undefined;
      if (typeof profileData?.savedCount === 'number' && Number.isInteger(profileData.savedCount)) {
        savedCount = existed ? Math.max(0, profileData.savedCount - 1) : profileData.savedCount;
        if (existed) {
          tx.update(profileRef, { savedCount, updatedAt: serverTimestamp() });
        }
      }
    }
    return { changed: existed, savedCount };
  });

  if (outcome.changed) {
    recordOperation('saved', { deletes: 1, writes: outcome.savedCount !== undefined ? 1 : 0 });
  }
  await Promise.all([invalidateDisk(uid, 'saved:'), invalidateDisk(uid, 'profile:')]);
  return outcome;
}

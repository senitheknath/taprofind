import {
  collection,
  doc,
  documentId,
  getDocFromServer,
  getDocsFromServer,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  type QueryConstraint,
} from '@/services/firebase/firestore';
import { cachedRead, invalidateDisk } from '@/cache/persistentCache';
import { requireConnection } from '@/cache/connectivity';
import { profileSchema, languageSchema } from '@/domain/public';
import type { LanguageCode } from '@/domain/types';
import { firebaseClients } from '@/services/firebase';
import { recordOperation } from '@/diagnostics/operations';
import { PAGE_SIZE } from './catalogRepository';

const MAX_BACKFILL_PAGES = 500;

export async function getOrCreateProfile(uid: string, language: LanguageCode) {
  const resource = await cachedRead(uid, 'profile:preferences', 24 * 60 * 60_000, profileSchema, async () => {
    const ref = doc(firebaseClients().db, 'citizenProfiles', uid);
    recordOperation('profile', { serverRequests: 1 });
    const result = await getDocFromServer(ref);
    recordOperation('profile', { documentsRead: 1 });
    if (result.exists()) return profileSchema.parse(result.data());
    const data = {
      preferredLanguage: languageSchema.parse(language),
      savedCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await requireConnection();
    await setDoc(ref, data);
    recordOperation('profile', { writes: 1 });
    return { preferredLanguage: language, savedCount: 0, createdAt: null, updatedAt: null };
  });
  return resource.data;
}

export async function changeProfileLanguage(uid: string, language: LanguageCode) {
  await requireConnection();
  await updateDoc(doc(firebaseClients().db, 'citizenProfiles', uid), {
    preferredLanguage: languageSchema.parse(language),
    updatedAt: serverTimestamp(),
  });
  recordOperation('profile', { writes: 1 });
  await invalidateDisk(uid, 'profile:');
}

/**
 * One-time bounded backfill for legacy profiles created before atomic `savedCount` existed.
 * Uses 20-item rule-compliant cursor pages and persists `savedCount` so future sessions cost 0 extra reads.
 */
export async function syncLegacySavedCount(uid: string): Promise<number> {
  await requireConnection();
  const savedCol = collection(firebaseClients().db, 'citizenProfiles', uid, 'saved');
  let total = 0;
  let lastId: string | null = null;

  for (let page = 0; page < MAX_BACKFILL_PAGES; page++) {
    const constraints: QueryConstraint[] = [orderBy(documentId()), limit(PAGE_SIZE)];
    if (lastId) constraints.push(startAfter(lastId));
    recordOperation('saved', { serverRequests: 1 });
    const snap = await getDocsFromServer(query(savedCol, ...constraints));
    recordOperation('saved', { documentsRead: Math.max(1, snap.size) });
    total += snap.size;
    if (snap.size < PAGE_SIZE) break;
    lastId = snap.docs.at(-1)?.id ?? null;
    if (!lastId) break;
  }

  await updateDoc(doc(firebaseClients().db, 'citizenProfiles', uid), {
    savedCount: total,
    updatedAt: serverTimestamp(),
  });
  recordOperation('profile', { writes: 1 });
  await invalidateDisk(uid, 'profile:');
  return total;
}

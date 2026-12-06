import { doc, getDocFromServer, serverTimestamp, setDoc, updateDoc } from '@/services/firebase/firestore';
import { cachedRead, invalidateDisk } from '@/cache/persistentCache';
import { requireConnection } from '@/cache/connectivity';
import { profileSchema, languageSchema } from '@/domain/public';
import type { LanguageCode } from '@/domain/types';
import { firebaseClients } from '@/services/firebase';
import { recordOperation } from '@/diagnostics/operations';
export async function getOrCreateProfile(uid: string, language: LanguageCode) {
  const resource = await cachedRead(uid, 'profile:preferences', 24 * 60 * 60_000, profileSchema, async () => {
  const ref = doc(firebaseClients().db, 'citizenProfiles', uid);
  recordOperation('profile', { serverRequests: 1 });
  const result = await getDocFromServer(ref);
  recordOperation('profile', { documentsRead: 1 });
  if (result.exists()) return profileSchema.parse(result.data());
  const data = { preferredLanguage: languageSchema.parse(language), createdAt: serverTimestamp(), updatedAt: serverTimestamp() };
  await requireConnection();
  await setDoc(ref, data);
  recordOperation('profile', { writes: 1 });
  return { preferredLanguage: language, createdAt: null, updatedAt: null };
  });
  return resource.data;
}
export async function changeProfileLanguage(uid: string, language: LanguageCode) {
  await requireConnection();
  await updateDoc(doc(firebaseClients().db, 'citizenProfiles', uid), { preferredLanguage: languageSchema.parse(language), updatedAt: serverTimestamp() });
  recordOperation('profile', { writes: 1 });
  await invalidateDisk(uid, 'profile:');
}

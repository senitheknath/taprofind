import { onAuthStateChanged, signOut } from '@react-native-firebase/auth';
import { clearPersistence, terminate } from '@react-native-firebase/firestore';
import { firebaseClients } from '@/services/firebase';
import type { CitizenUser } from './types';
export function watchSession(listener: (user: CitizenUser | null) => void | Promise<void>) {
  return onAuthStateChanged(firebaseClients().auth, (user) => listener(user && user.providerData.some((provider) => provider.providerId === 'google.com')
    ? { uid: user.uid, displayName: user.displayName, email: user.email, photoURL: user.photoURL } : null));
}
export async function resetContentSession() {
  const { db } = firebaseClients();
  await terminate(db); await clearPersistence(db);
}
export function endSession() { return signOut(firebaseClients().auth); }

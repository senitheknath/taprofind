import { onAuthStateChanged, signOut } from 'firebase/auth';
import { terminate } from 'firebase/firestore';
import { firebaseClients } from '../firebase';
import type { CitizenUser } from './types';

export function watchSession(listener: (user: CitizenUser | null) => void | Promise<void>) {
  return onAuthStateChanged(firebaseClients().auth, (user) =>
    listener(
      user && user.providerData.some((provider) => provider.providerId === 'google.com')
        ? {
            uid: user.uid,
            displayName: user.displayName,
            email: user.email,
            photoURL: user.photoURL,
          }
        : null,
    ),
  );
}

export async function resetContentSession() {
  await terminate(firebaseClients().db);
}

export function endSession() {
  return signOut(firebaseClients().auth);
}

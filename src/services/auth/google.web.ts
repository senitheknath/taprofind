import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { firebaseClients } from '../firebase/index.web';
export async function googleLogin() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try { await signInWithPopup(firebaseClients().auth, provider); }
  catch (error) {
    if ((error as { code?: string }).code === 'auth/popup-closed-by-user') return;
    throw error;
  }
}

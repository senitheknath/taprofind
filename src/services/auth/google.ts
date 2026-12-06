import { GoogleAuthProvider, signInWithCredential } from '@react-native-firebase/auth';
import { env } from '@/config/env';
import { firebaseClients } from '@/services/firebase';
export async function googleLogin() {
  const { auth } = firebaseClients();
  const google = await import('react-native-nitro-google-signin');
  google.GoogleOneTapSignIn.configure({ webClientId: env.googleWebClientId, ...(env.googleIosClientId ? { iosClientId: env.googleIosClientId } : {}) });
  await google.GoogleOneTapSignIn.checkPlayServices();
  const response = await google.GoogleOneTapSignIn.presentExplicitSignIn();
  if (google.isCancelledResponse(response)) return;
  if (!google.isSuccessResponse(response) || !response.data.idToken) throw new Error('Google sign-in did not return a valid credential.');
  await signInWithCredential(auth, GoogleAuthProvider.credential(response.data.idToken));
}

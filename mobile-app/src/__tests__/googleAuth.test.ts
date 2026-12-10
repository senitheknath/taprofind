import { signInWithCredential } from '@react-native-firebase/auth';
import { GoogleOneTapSignIn } from 'react-native-nitro-google-signin';
import { googleLogin } from '@/services/auth/google';
jest.mock('@/services/firebase', () => ({ firebaseClients: () => ({ auth: { id: 'auth-fixture' } }) }));
jest.mock('@/config/env', () => ({ env: { googleWebClientId: 'test-client', googleIosClientId: '' } }));
jest.mock('@react-native-firebase/auth', () => ({
  GoogleAuthProvider: { credential: jest.fn((token) => ({ token })) }, signInWithCredential: jest.fn(),
}));
jest.mock('react-native-nitro-google-signin', () => ({
  GoogleOneTapSignIn: { configure: jest.fn(), checkPlayServices: jest.fn(), presentExplicitSignIn: jest.fn() },
  isCancelledResponse: (value: { type: string }) => value.type === 'cancelled',
  isSuccessResponse: (value: { type: string }) => value.type === 'success',
}));
beforeEach(() => jest.clearAllMocks());
it('exchanges a native Google credential with Firebase only after successful sign-in', async () => {
  jest.mocked(GoogleOneTapSignIn.presentExplicitSignIn).mockResolvedValue({ type: 'success', data: { idToken: 'test-only-token' } } as never);
  await googleLogin();
  expect(GoogleOneTapSignIn.configure).toHaveBeenCalledWith({ webClientId: 'test-client' });
  expect(signInWithCredential).toHaveBeenCalledWith({ id: 'auth-fixture' }, { token: 'test-only-token' });
});
it('treats cancellation as cancellation without authenticating or inventing a user', async () => {
  jest.mocked(GoogleOneTapSignIn.presentExplicitSignIn).mockResolvedValue({ type: 'cancelled' } as never);
  await googleLogin(); expect(signInWithCredential).not.toHaveBeenCalled();
});
it('rejects a Google response without an identity token', async () => {
  jest.mocked(GoogleOneTapSignIn.presentExplicitSignIn).mockResolvedValue({ type: 'success', data: { idToken: null } } as never);
  await expect(googleLogin()).rejects.toThrow('credential'); expect(signInWithCredential).not.toHaveBeenCalled();
});

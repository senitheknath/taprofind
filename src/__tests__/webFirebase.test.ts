import { getApp, getApps, initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore, terminate } from 'firebase/firestore';
import { firebaseClients } from '@/services/firebase/index.web';
import { googleLogin } from '@/services/auth/google.web';
import { resetContentSession } from '@/services/auth/session.web';
const mockEnv = {
  projectId: 'test-project', webApiKey: 'test-key', webAuthDomain: 'test-project.firebaseapp.com',
  webAppId: 'test-app', messagingSenderId: 'test-sender', appCheckWebSiteKey: '', appCheckDebug: false,
};
jest.mock('@/config/env', () => ({ configurationError: () => null, get env() { return mockEnv; } }));
jest.mock('firebase/app', () => ({ getApps: jest.fn(), getApp: jest.fn(), initializeApp: jest.fn() }));
jest.mock('firebase/app-check', () => ({
  initializeAppCheck: jest.fn(),
  ReCaptchaV3Provider: jest.fn().mockImplementation((key: string) => ({ siteKey: key })),
}));
jest.mock('firebase/auth', () => ({ getAuth: () => ({ name: 'browser-auth' }), signInWithPopup: jest.fn(),
  GoogleAuthProvider: jest.fn().mockImplementation(() => ({ setCustomParameters: jest.fn() })),
}));
jest.mock('firebase/firestore', () => ({ getFirestore: jest.fn(() => ({ name: 'browser-firestore' })), terminate: jest.fn(async () => undefined) }));
const app = { options: { projectId: 'test-project', appId: 'test-app' } };
beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(getApps).mockReturnValue([]);
  jest.mocked(initializeApp).mockReturnValue(app as never);
  jest.mocked(getApp).mockReturnValue(app as never);
});
it('initializes the citizen web app with public environment configuration', () => {
  expect(firebaseClients().auth).toEqual({ name: 'browser-auth' });
  expect(initializeApp).toHaveBeenCalledWith(expect.objectContaining({ appId: 'test-app', projectId: 'test-project' }));
});
it('reuses the default app and rejects a mismatched app instead of using the admin app', () => {
  jest.mocked(getApps).mockReturnValue([app] as never);
  firebaseClients(); expect(initializeApp).not.toHaveBeenCalled();
  jest.mocked(getApp).mockReturnValue({ options: { projectId: 'other-project', appId: 'other-app' } } as never);
  expect(firebaseClients).toThrow('does not match');
});
it('opens Google account selection using browser Firebase authentication', async () => {
  jest.mocked(signInWithPopup).mockResolvedValue({} as never);
  await googleLogin();
  expect(GoogleAuthProvider).toHaveBeenCalled();
  expect(signInWithPopup).toHaveBeenCalledWith({ name: 'browser-auth' }, expect.objectContaining({ setCustomParameters: expect.any(Function) }));
});
it('allows cancelling the popup but surfaces blocked popups and domain errors', async () => {
  jest.mocked(signInWithPopup).mockRejectedValue({ code: 'auth/popup-closed-by-user' });
  await expect(googleLogin()).resolves.toBeUndefined();
  jest.mocked(signInWithPopup).mockRejectedValue({ code: 'auth/unauthorized-domain' });
  await expect(googleLogin()).rejects.toEqual({ code: 'auth/unauthorized-domain' });
});
it('terminates the browser Firestore client on session reset and retrieves a fresh client afterwards', async () => {
  const firstDb = { name: 'db-1' };
  const secondDb = { name: 'db-2' };
  jest.mocked(getFirestore).mockReturnValueOnce(firstDb as never).mockReturnValueOnce(secondDb as never);
  await resetContentSession();
  expect(terminate).toHaveBeenCalledWith(firstDb);
  expect(firebaseClients().db).toBe(secondDb);
});
it('activates web App Check once per app instance only when a site key is configured', () => {
  mockEnv.appCheckWebSiteKey = '';
  firebaseClients();
  expect(initializeAppCheck).not.toHaveBeenCalled();

  const browserApp = { options: { projectId: 'test-project', appId: 'test-app' } };
  jest.mocked(getApps).mockReturnValue([browserApp] as never);
  jest.mocked(getApp).mockReturnValue(browserApp as never);
  mockEnv.appCheckWebSiteKey = 'public-recaptcha-site-key';
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {};
  try {
    firebaseClients();
    firebaseClients();
    expect(ReCaptchaV3Provider).toHaveBeenCalledWith('public-recaptcha-site-key');
    expect(initializeAppCheck).toHaveBeenCalledTimes(1);
    expect(initializeAppCheck).toHaveBeenCalledWith(
      browserApp,
      expect.objectContaining({ isTokenAutoRefreshEnabled: true }),
    );
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
    mockEnv.appCheckWebSiteKey = '';
  }
});

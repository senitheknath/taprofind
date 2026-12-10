import { Platform } from 'react-native';
import type { FirebaseApp } from 'firebase/app';
import { env } from '@/config/env';

const installations = new WeakMap<FirebaseApp, Promise<void>>();

async function installAndroidAppCheck(app: FirebaseApp) {
  const [nativeFirebase, nativeCheck, jsCheck] = await Promise.all([
    import('@react-native-firebase/app'),
    import('@react-native-firebase/app-check'),
    import('firebase/app-check'),
  ]);
  const { apiKey, appId, projectId, messagingSenderId, storageBucket } = app.options;
  if (!apiKey || !appId?.includes(':android:') || !projectId || !messagingSenderId) {
    throw new Error('Android App Check requires the registered Android Firebase app and sender ID.');
  }
  const nativeApp = nativeFirebase.getApps().find((candidate) => candidate.name === app.name)
    ?? await nativeFirebase.initializeApp({
      apiKey, appId, projectId, messagingSenderId, storageBucket: storageBucket ?? '', databaseURL: '',
    }, { name: app.name });
  const provider = new nativeCheck.ReactNativeFirebaseAppCheckProvider();
  provider.configure({ android: { provider: env.appCheckDebug ? 'debug' : 'playIntegrity' } });
  const appCheck = nativeCheck.initializeAppCheck(nativeApp, { provider, isTokenAutoRefreshEnabled: true });
  // Firebase AI Logic uses the JavaScript SDK, so forward the attestation from the native app.
  jsCheck.initializeAppCheck(app, {
    provider: new jsCheck.CustomProvider({
      async getToken() {
        const { token } = await nativeCheck.getToken(appCheck);
        const payload = token.split('.')[1]?.replace(/-/g, '+').replace(/_/g, '/');
        if (!payload) throw new Error('Invalid App Check token.');
        const paddedPayload = payload.padEnd(Math.ceil(payload.length / 4) * 4, '=');
        const { exp } = JSON.parse(atob(paddedPayload)) as { exp?: number };
        if (typeof exp !== 'number' || !Number.isFinite(exp) || exp * 1000 <= Date.now()) {
          throw new Error('App Check token is invalid or expired.');
        }
        return { token, expireTimeMillis: exp * 1000 };
      },
    }),
    isTokenAutoRefreshEnabled: false,
  });
}

export async function ensureAiAppCheck(app: FirebaseApp) {
  if (Platform.OS !== 'android') return;
  let installation = installations.get(app);
  if (!installation) {
    installation = installAndroidAppCheck(app).catch((error: unknown) => {
      installations.delete(app);
      throw error;
    });
    installations.set(app, installation);
  }
  await installation;
}

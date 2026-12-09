import type { FirebaseApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import { env } from '@/config/env';

const initializedApps = new WeakSet<FirebaseApp>();

/**
 * Activates Firebase App Check on Web using reCAPTCHA v3 (Spark-compatible) when a public
 * site key is configured. Safely no-ops when unconfigured so dev, tests, and un-enforced
 * environments continue operating without blocking legitimate clients.
 * Never commit debug tokens; local debug mode requests an ephemeral runtime token in __DEV__ only.
 */
export function ensureWebAppCheck(app: FirebaseApp): boolean {
  if (!env.appCheckWebSiteKey || initializedApps.has(app)) return false;
  if (typeof window === 'undefined') return false;
  if (__DEV__ && env.appCheckDebug) {
    (globalThis as { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  }
  initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(env.appCheckWebSiteKey),
    isTokenAutoRefreshEnabled: true,
  });
  initializedApps.add(app);
  return true;
}

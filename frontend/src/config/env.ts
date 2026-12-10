const raw = import.meta.env;

function readEnv(key: string): string {
  const viteVal = raw[`VITE_${key}`];
  if (typeof viteVal === 'string' && viteVal.trim()) return viteVal.trim();
  const expoVal = raw[`EXPO_PUBLIC_${key}`];
  if (typeof expoVal === 'string' && expoVal.trim()) return expoVal.trim();
  return '';
}

export const env = Object.freeze({
  projectId: readEnv('FIREBASE_PROJECT_ID'),
  googleWebClientId: readEnv('GOOGLE_WEB_CLIENT_ID'),
  appEnv: readEnv('APP_ENV') || (raw.DEV ? 'development' : 'production'),
  webApiKey: readEnv('FIREBASE_API_KEY'),
  webAuthDomain: readEnv('FIREBASE_AUTH_DOMAIN'),
  webAppId: readEnv('FIREBASE_WEB_APP_ID'),
  messagingSenderId: readEnv('FIREBASE_MESSAGING_SENDER_ID'),
  appCheckWebSiteKey: readEnv('FIREBASE_APP_CHECK_WEB_SITE_KEY'),
  appCheckDebug: Boolean(raw.DEV) && readEnv('FIREBASE_APP_CHECK_DEBUG') === 'true',
  aiProjectId: readEnv('AI_FIREBASE_PROJECT_ID'),
  aiApiKey: readEnv('AI_FIREBASE_API_KEY'),
  aiAppId: readEnv('AI_FIREBASE_APP_ID'),
  aiMessagingSenderId: readEnv('AI_FIREBASE_MESSAGING_SENDER_ID'),
  aiStorageBucket: readEnv('AI_FIREBASE_STORAGE_BUCKET'),
});

export function configurationError(): string | null {
  return env.projectId && env.webApiKey && env.webAuthDomain && env.webAppId
    ? null
    : 'Firebase web configuration is missing. Supply the citizen web app environment values.';
}

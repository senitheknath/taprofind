import { Platform } from 'react-native';
export const env = Object.freeze({
  projectId: (process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '').trim(),
  googleWebClientId: (process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '').trim(),
  googleIosClientId: (process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '').trim(),
  appEnv: process.env.EXPO_PUBLIC_APP_ENV ?? 'development',
  webApiKey: (process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '').trim(),
  webAuthDomain: (process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '').trim(),
  webAppId: (process.env.EXPO_PUBLIC_FIREBASE_WEB_APP_ID ?? '').trim(),
  messagingSenderId: (process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '').trim(),
  appCheckWebSiteKey: (process.env.EXPO_PUBLIC_FIREBASE_APP_CHECK_WEB_SITE_KEY ?? '').trim(),
  appCheckDebug: __DEV__ && process.env.EXPO_PUBLIC_FIREBASE_APP_CHECK_DEBUG === 'true',
  aiProjectId: (process.env.EXPO_PUBLIC_AI_FIREBASE_PROJECT_ID ?? '').trim(),
  aiApiKey: (process.env.EXPO_PUBLIC_AI_FIREBASE_API_KEY ?? '').trim(),
  aiAppId: (process.env.EXPO_PUBLIC_AI_FIREBASE_APP_ID ?? '').trim(),
  aiMessagingSenderId: (process.env.EXPO_PUBLIC_AI_FIREBASE_MESSAGING_SENDER_ID ?? '').trim(),
  aiStorageBucket: (process.env.EXPO_PUBLIC_AI_FIREBASE_STORAGE_BUCKET ?? '').trim(),
});
export function configurationError(): string | null {
  if (Platform.OS === 'web') return env.projectId && env.webApiKey && env.webAuthDomain && env.webAppId
    ? null : 'Firebase web configuration is missing. Supply the citizen web app environment values.';
  if (!env.projectId || !env.googleWebClientId) {
    return 'Google sign-in is not configured yet. Register this app in Firebase and supply the native configuration and OAuth client ID.';
  }
  return null;
}

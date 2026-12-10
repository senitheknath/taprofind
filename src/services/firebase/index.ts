import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { configurationError, env } from '@/config/env';
import { ensureWebAppCheck } from './appCheck';

export function firebaseClients() {
  const problem = configurationError();
  if (problem) throw new Error(problem);
  const hasDefaultApp = getApps().some(
    (candidate) => !candidate.name || candidate.name === '[DEFAULT]',
  );
  const app = hasDefaultApp
    ? getApp()
    : initializeApp({
        apiKey: env.webApiKey,
        authDomain: env.webAuthDomain,
        projectId: env.projectId,
        appId: env.webAppId,
        messagingSenderId: env.messagingSenderId,
      });
  if (app.options.projectId !== env.projectId || app.options.appId !== env.webAppId) {
    throw new Error('Firebase citizen web configuration does not match.');
  }
  ensureWebAppCheck(app);
  // The account-scoped TTL cache owns browser offline content. Firebase uses memory,
  // avoiding a second persistent cache shared by different users on the same browser.
  return { app, auth: getAuth(app), db: getFirestore(app) };
}

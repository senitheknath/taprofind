import { getApp } from '@react-native-firebase/app';
import { getAuth } from '@react-native-firebase/auth';
import { getFirestore } from '@react-native-firebase/firestore';
import { env, configurationError } from '@/config/env';

// Native configuration initializes the default app. Never initialize a second one.
export function firebaseClients() {
  const problem = configurationError();
  if (problem) throw new Error(problem);
  const app = getApp();
  if (app.options.projectId !== env.projectId) throw new Error('Firebase project configuration does not match.');
  return { app, auth: getAuth(app), db: getFirestore(app) };
}

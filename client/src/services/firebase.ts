import { FirebaseError, initializeApp } from "firebase/app";
import {
  connectAuthEmulator,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import {
  connectFirestoreEmulator,
  doc,
  getDoc,
  initializeFirestore,
} from "firebase/firestore";
import { UserRoleSchema } from "@shared/index";
import { ApiError, type ActorIdentity } from "./api";
import { usesFirebaseEmulator } from "./backendMode";

const app = initializeApp(
  usesFirebaseEmulator
    ? {
        apiKey: "demo-taprofind",
        projectId: "demo-taprofind",
      }
    : {
        apiKey:
          import.meta.env.VITE_FIREBASE_API_KEY ||
          "AIzaSyC-XbkFzis6Src3IxG-MhMw8tS-jd32sTY",
        authDomain:
          import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
          "taprofind-web.firebaseapp.com",
        projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "taprofind-web",
        appId:
          import.meta.env.VITE_FIREBASE_APP_ID ||
          "1:952217747658:web:11ae5e108b43421cb67433",
      },
  "taprofind-admin",
);

export const auth = getAuth(app);
export const db = initializeFirestore(app, { ignoreUndefinedProperties: true });

if (usesFirebaseEmulator) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8085);
}

let profile: { uid: string; actor: ActorIdentity; expires: number } | undefined;
onAuthStateChanged(auth, (user) => {
  if (profile?.uid !== user?.uid) profile = undefined;
});

export function subscribeToFirebaseSignOut(callback: () => void): () => void {
  return onAuthStateChanged(auth, (user) => {
    if (!user) callback();
  });
}

export async function firebaseUser(): Promise<User> {
  await auth.authStateReady();
  if (!auth.currentUser) {
    throw new ApiError(401, "UNAUTHORIZED", "Sign in to continue.");
  }
  return auth.currentUser;
}

export async function firebaseActor(): Promise<ActorIdentity> {
  const user = await firebaseUser();
  if (profile?.uid === user.uid && profile.expires > Date.now())
    return profile.actor;

  const token = await user.getIdTokenResult();
  if (token.signInProvider !== "password") {
    throw new ApiError(403, "STAFF_REQUIRED", "A staff account is required.");
  }
  const snapshot = await getDoc(doc(db, "users", user.uid));
  const data = snapshot.data();
  const role = UserRoleSchema.safeParse(data?.role);
  const name: unknown = data?.name;
  if (auth.currentUser?.uid !== user.uid) {
    throw new ApiError(401, "UNAUTHORIZED", "Sign in to continue.");
  }
  if (
    !data ||
    data.active !== true ||
    !role.success ||
    typeof name !== "string" ||
    !name.trim()
  ) {
    throw new ApiError(
      403,
      "STAFF_REQUIRED",
      "An active staff account is required.",
    );
  }
  const actor = { name, role: role.data };
  profile = { uid: user.uid, actor, expires: Date.now() + 30_000 };
  return actor;
}

export async function firebaseLogin(
  username: string,
  password: string,
): Promise<ActorIdentity> {
  const login = username.trim().toLowerCase();
  const domain =
    import.meta.env.VITE_FIREBASE_STAFF_DOMAIN || "staff.taprofind";
  const email = login.includes("@") ? login : login + "@" + domain;
  await signInWithEmailAndPassword(auth, email, password);
  try {
    return await firebaseActor();
  } catch (error) {
    await signOut(auth);
    throw error;
  }
}

export async function firebaseLogout() {
  await signOut(auth);
  return { ok: true };
}

export function mapFirebaseError(error: unknown): unknown {
  if (!(error instanceof FirebaseError)) return error;
  switch (error.code) {
    case "auth/too-many-requests":
      return new ApiError(
        429,
        "RATE_LIMITED",
        "Too many attempts. Try again later.",
      );
    case "auth/network-request-failed":
    case "unavailable":
    case "deadline-exceeded":
      return new ApiError(
        503,
        "API_UNAVAILABLE",
        "Firebase is temporarily unavailable.",
      );
    case "permission-denied":
      return new ApiError(
        403,
        "ROLE_FORBIDDEN",
        "Your staff account cannot perform this action.",
      );
    case "resource-exhausted":
      return new ApiError(
        503,
        "FIREBASE_QUOTA",
        "Firebase is temporarily over its request limit.",
      );
    case "auth/invalid-credential":
    case "auth/invalid-email":
    case "auth/user-disabled":
      return new ApiError(
        401,
        "INVALID_CREDENTIALS",
        "Incorrect username or password.",
      );
    default:
      return new ApiError(
        500,
        "FIREBASE_ERROR",
        "Firebase could not complete this action.",
      );
  }
}

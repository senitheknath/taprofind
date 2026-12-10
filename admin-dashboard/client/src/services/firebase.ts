import { FirebaseError, initializeApp } from "firebase/app";
import {
  initializeAppCheck,
  ReCaptchaV3Provider,
  type AppCheck,
} from "firebase/app-check";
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
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from "firebase/firestore";
import { UserRoleSchema, type UserRole } from "@shared/index";
import { ApiError, type ActorIdentity } from "./api";
import { usesFirebaseEmulator } from "./backendMode";

function resolveFirebaseEnv(key: string, fallback: string): string {
  const env = import.meta.env as Record<string, string | undefined>;
  const value = env[key]?.trim();
  if (value) return value;
  if (env.VITE_FIREBASE_REQUIRE_ENV === "true") {
    throw new Error(
      `Missing required Firebase environment variable "${key}" while VITE_FIREBASE_REQUIRE_ENV=true.`,
    );
  }
  return fallback;
}

export const firebaseConfig = usesFirebaseEmulator
  ? {
      apiKey: "demo-taprofind",
      projectId: "demo-taprofind",
    }
  : {
      apiKey: resolveFirebaseEnv(
        "VITE_FIREBASE_API_KEY",
        "AIzaSyC-XbkFzis6Src3IxG-MhMw8tS-jd32sTY",
      ),
      authDomain: resolveFirebaseEnv(
        "VITE_FIREBASE_AUTH_DOMAIN",
        "taprofind-web.firebaseapp.com",
      ),
      projectId: resolveFirebaseEnv(
        "VITE_FIREBASE_PROJECT_ID",
        "taprofind-web",
      ),
      appId: resolveFirebaseEnv(
        "VITE_FIREBASE_APP_ID",
        "1:952217747658:web:11ae5e108b43421cb67433",
      ),
    };

export const app = initializeApp(firebaseConfig, "taprofind-admin");

const appCheckSiteKey = resolveFirebaseEnv(
  "VITE_FIREBASE_APP_CHECK_SITE_KEY",
  "6LfQJUMuAAAAAE9c1Men1Mpy1sUMol-I-1FcRXWa",
);

function createAppCheck(): AppCheck | null {
  if (usesFirebaseEmulator || typeof window === "undefined" || !appCheckSiteKey) {
    return null;
  }
  try {
    return initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(appCheckSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch {
    return null;
  }
}

export const appCheck = createAppCheck();

export const auth = getAuth(app);

function createFirestore(): Firestore {
  if (!usesFirebaseEmulator && typeof window !== "undefined") {
    try {
      return initializeFirestore(app, {
        ignoreUndefinedProperties: true,
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      });
    } catch {
      // Fall back to default memory cache in private browsing or restricted contexts.
    }
  }
  return initializeFirestore(app, { ignoreUndefinedProperties: true });
}

export const db = createFirestore();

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

function normalizeRole(raw: unknown): UserRole | null {
  const parsed = UserRoleSchema.safeParse(raw);
  if (parsed.success) return parsed.data;
  if (raw === "reviewer" || raw === "publisher") return "admin";
  return null;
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
  const role = normalizeRole(data?.role);
  const name: unknown = data?.name;
  if (auth.currentUser?.uid !== user.uid) {
    throw new ApiError(401, "UNAUTHORIZED", "Sign in to continue.");
  }
  if (
    !data ||
    data.active !== true ||
    !role ||
    typeof name !== "string" ||
    !name.trim()
  ) {
    throw new ApiError(
      403,
      "STAFF_REQUIRED",
      "An active staff account is required.",
    );
  }
  const actor: ActorIdentity = {
    uid: user.uid,
    email: user.email ?? undefined,
    name,
    role,
  };
  profile = { uid: user.uid, actor, expires: Date.now() + 60_000 };
  return actor;
}

export function requireAdmin(actor: ActorIdentity) {
  if (actor.role !== "admin" && actor.role !== "super_admin") {
    throw new ApiError(
      403,
      "ROLE_FORBIDDEN",
      "Only an Admin or Super Admin can perform this action.",
    );
  }
}

export function requireSuperAdmin(actor: ActorIdentity) {
  if (actor.role !== "super_admin") {
    throw new ApiError(
      403,
      "ROLE_FORBIDDEN",
      "Only a Super Admin can perform this action.",
    );
  }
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
    case "auth/email-already-in-use":
      return new ApiError(
        409,
        "EMAIL_EXISTS",
        "A staff account with that email already exists.",
      );
    case "auth/weak-password":
      return new ApiError(
        400,
        "WEAK_PASSWORD",
        "Password must be at least 6 characters.",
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

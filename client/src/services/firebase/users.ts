import { deleteApp, initializeApp } from "firebase/app";
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  inMemoryPersistence,
  sendPasswordResetEmail,
  setPersistence,
  signOut,
} from "firebase/auth";
import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { UserRoleSchema, type UserRole } from "@shared/index";
import { ApiError, type StaffUserRecord } from "../api";
import { usesFirebaseEmulator } from "../backendMode";
import {
  auth,
  db,
  firebaseActor,
  firebaseConfig,
  requireSuperAdmin,
} from "../firebase";
import { cached, invalidate, logActivityEntry } from "./metadata";

function resolveStaffEmail(input: string): string {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) {
    throw new ApiError(400, "INVALID_EMAIL", "Enter an email address or username.");
  }
  const domain =
    import.meta.env.VITE_FIREBASE_STAFF_DOMAIN || "staff.taprofind";
  return trimmed.includes("@") ? trimmed : `${trimmed}@${domain}`;
}

export async function listStaffUsers(): Promise<{ items: StaffUserRecord[] }> {
  const actor = await firebaseActor();
  requireSuperAdmin(actor);
  const items = await cached(
    "collection:users",
    async () => {
      const snap = await getDocs(collection(db, "users"));
      return snap.docs
        .map((row): StaffUserRecord => {
          const data = row.data();
          const parsedRole = UserRoleSchema.safeParse(data.role);
          const role: UserRole = parsedRole.success
            ? parsedRole.data
            : data.role === "reviewer" || data.role === "publisher"
              ? "admin"
              : "author";
          return {
            uid: row.id,
            name: typeof data.name === "string" ? data.name : row.id,
            email:
              typeof data.email === "string" && data.email
                ? data.email
                : typeof data.username === "string"
                  ? data.username
                  : "",
            role,
            active: data.active === true,
            created_at:
              typeof data.created_at === "string" ? data.created_at : "",
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name));
    },
    60_000,
  );
  return { items };
}

export async function createStaffUser(input: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}): Promise<{ user: StaffUserRecord }> {
  const actor = await firebaseActor();
  requireSuperAdmin(actor);

  const name = input.name.trim();
  if (!name) {
    throw new ApiError(400, "INVALID_NAME", "Enter the staff member's name.");
  }
  const email = resolveStaffEmail(input.email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ApiError(400, "INVALID_EMAIL", "Enter a valid email address.");
  }
  if (input.password.length < 8) {
    throw new ApiError(
      400,
      "WEAK_PASSWORD",
      "Password must be at least 8 characters.",
    );
  }
  const roleParsed = UserRoleSchema.safeParse(input.role);
  if (!roleParsed.success) {
    throw new ApiError(400, "INVALID_ROLE", "Select a valid staff role.");
  }

  // Use a temporary secondary Firebase App with in-memory persistence so creating
  // a new Firebase Auth account never signs out the active Super Admin (100% Spark free tier).
  const secondaryApp = initializeApp(
    firebaseConfig,
    `staff-provision-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  );
  const secondaryAuth = getAuth(secondaryApp);
  if (usesFirebaseEmulator) {
    connectAuthEmulator(secondaryAuth, "http://127.0.0.1:9099", {
      disableWarnings: true,
    });
  }

  const now = new Date().toISOString();
  try {
    await setPersistence(secondaryAuth, inMemoryPersistence);
    const cred = await createUserWithEmailAndPassword(
      secondaryAuth,
      email,
      input.password,
    );
    const uid = cred.user.uid;
    const record: StaffUserRecord = {
      uid,
      name,
      email,
      role: roleParsed.data,
      active: true,
      created_at: now,
    };

    await setDoc(doc(db, "users", uid), {
      name: record.name,
      email: record.email,
      role: record.role,
      active: true,
      created_at: now,
      created_by: actor.name,
    });

    await logActivityEntry(
      actor,
      {
        action: "created",
        entity_type: "user",
        entity_id: uid,
        title: record.name,
        detail: `${record.email} (${record.role})`,
      },
      now,
    );

    invalidate("collection:users");
    return { user: record };
  } finally {
    await signOut(secondaryAuth).catch(() => undefined);
    await deleteApp(secondaryApp).catch(() => undefined);
  }
}

export async function updateStaffUser(
  uid: string,
  patch: { name?: string; role?: UserRole; active?: boolean },
): Promise<{ ok: boolean }> {
  const actor = await firebaseActor();
  requireSuperAdmin(actor);

  if (actor.uid === uid) {
    if (patch.active === false) {
      throw new ApiError(
        400,
        "SELF_ACTION_BLOCKED",
        "You cannot disable your own Super Admin account.",
      );
    }
    if (patch.role && patch.role !== "super_admin") {
      throw new ApiError(
        400,
        "SELF_ACTION_BLOCKED",
        "You cannot remove your own Super Admin role.",
      );
    }
  }

  const updates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
    updated_by: actor.name,
  };
  if (typeof patch.name === "string" && patch.name.trim()) {
    updates.name = patch.name.trim();
  }
  if (patch.role) {
    updates.role = UserRoleSchema.parse(patch.role);
  }
  if (typeof patch.active === "boolean") {
    updates.active = patch.active;
  }

  await updateDoc(doc(db, "users", uid), updates);
  await logActivityEntry(actor, {
    action: "updated",
    entity_type: "user",
    entity_id: uid,
    title: typeof updates.name === "string" ? updates.name : uid,
    detail: [
      updates.role ? `role=${String(updates.role)}` : "",
      typeof updates.active === "boolean"
        ? `active=${String(updates.active)}`
        : "",
    ]
      .filter(Boolean)
      .join(", "),
  });

  invalidate("collection:users");
  return { ok: true };
}

export async function sendStaffPasswordReset(
  email: string,
): Promise<{ ok: boolean }> {
  const actor = await firebaseActor();
  requireSuperAdmin(actor);
  const trimmed = email.trim().toLowerCase();
  const internalDomain =
    import.meta.env.VITE_FIREBASE_STAFF_DOMAIN || "staff.taprofind";
  if (!trimmed || trimmed.endsWith(`@${internalDomain}`)) {
    throw new ApiError(
      400,
      "INTERNAL_EMAIL_NO_RESET",
      "Internal staff usernames have no inbox. Reset their password in the Firebase Console.",
    );
  }
  await sendPasswordResetEmail(auth, trimmed);
  return { ok: true };
}

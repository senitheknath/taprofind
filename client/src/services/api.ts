import type {
  Agency,
  Contact,
  Guide,
  GuideIndexItem,
  LocaleCode,
  RequiredDocument,
  SourceRef,
  UserRole,
} from "@shared/index";
import { usesFirebase } from "./backendMode";

interface FieldIssue {
  path: string;
  message: string;
  code?: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors?: FieldIssue[];
  readonly details?: unknown;

  constructor(
    status: number,
    code: string,
    message: string,
    fieldErrors?: FieldIssue[],
    details?: unknown,
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.details = details;
  }
}

export function getPublishErrors(error: unknown): string[] {
  if (
    !(error instanceof ApiError) ||
    error.code !== "PUBLISH_VALIDATION_FAILED"
  )
    return [];
  const details = error.details;
  if (
    typeof details !== "object" ||
    details === null ||
    !("errors" in details) ||
    !Array.isArray(details.errors)
  )
    return [];
  return details.errors.flatMap((issue: unknown) =>
    typeof issue === "object" &&
    issue !== null &&
    "message" in issue &&
    typeof issue.message === "string"
      ? [issue.message]
      : [],
  );
}

export interface ActorIdentity {
  uid?: string;
  email?: string;
  name: string;
  role: UserRole;
}

export interface StaffUserRecord {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  created_at: string;
}

export interface TrashItemRecord {
  id: string;
  kind: "guide" | "contacts" | "agencies" | "documents" | "sources" | "media";
  title: string;
  timestamp: string;
  deleted_by: string;
}

export interface SaveRecordResponse<T> {
  item: T;
  revision: string;
  synced_guides?: number;
  sync_warnings?: string[];
}

let onUnauthorizedHandler: (() => void) | null = null;

export function setOnUnauthorized(handler: (() => void) | null): void {
  onUnauthorizedHandler = handler;
}

async function apiFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  let payload: Record<string, unknown>;
  try {
    response = await fetch(url, {
      credentials: "same-origin",
      ...init,
      headers,
    });
    const body = await response.text();
    const data: unknown = body ? JSON.parse(body) : {};
    if (typeof data !== "object" || data === null || Array.isArray(data)) {
      throw new Error("Invalid API response");
    }
    payload = data as Record<string, unknown>;
  } catch (error) {
    if (init.signal?.aborted) throw error;
    throw new ApiError(
      503,
      "API_UNAVAILABLE",
      "The dashboard server is unavailable.",
    );
  }

  if (!response.ok) {
    if (
      response.status === 401 &&
      url !== "/api/auth/login" &&
      url !== "/api/auth/me" &&
      onUnauthorizedHandler
    ) {
      onUnauthorizedHandler();
    }
    const details =
      payload.details ??
      (typeof payload.retry_after_minutes === "number"
        ? { retry_after_minutes: payload.retry_after_minutes }
        : undefined);
    throw new ApiError(
      response.status,
      typeof payload.error === "string" ? payload.error : "API_ERROR",
      typeof payload.message === "string"
        ? payload.message
        : `Request failed (${response.status})`,
      Array.isArray(payload.fieldErrors)
        ? (payload.fieldErrors as FieldIssue[])
        : undefined,
      details,
    );
  }
  return payload as T;
}

export interface GuideUsage {
  id: string;
  slug: string;
  title: string;
  status: string;
}

export type WithUsage<T> = T & {
  revision?: string;
  used_in_count: number;
  used_in_guides: GuideUsage[];
};

export interface GuideResponse {
  guide: Guide;
  revision: string;
  has_published: boolean;
  unpublished_locales?: LocaleCode[];
}

export interface SearchResultsResponse {
  query: string;
  results: {
    guides: Array<{
      id: string;
      slug: string;
      title: string;
      category: string;
      status: string;
      score: number;
    }>;
    contacts: Array<Contact & { score: number }>;
    agencies: Array<Agency & { score: number }>;
    documents: Array<RequiredDocument & { score: number }>;
    sources: Array<SourceRef & { score: number }>;
  };
}

export interface MediaAssetItem {
  filename: string;
  asset: string;
  url: string;
  size: number;
  updated_at: string;
  used_in_count: number;
  used_in_guides: GuideUsage[];
}

export interface ActivityLogEntry {
  id: string;
  action:
    | "uploaded"
    | "created"
    | "updated"
    | "approved"
    | "published"
    | "restored"
    | "archived"
    | "deleted";
  entity_type:
    | "guide"
    | "media"
    | "contact"
    | "agency"
    | "document"
    | "source"
    | "user";
  entity_id: string;
  title: string;
  detail: string;
  uploaded_by: string;
  role: UserRole;
  timestamp: string;
}

export interface ReportsResponse {
  generated_at: string;
  uploads_activity: ActivityLogEntry[];
  missing_translations: Array<{
    id: string;
    slug: string;
    title: string;
    si_status: string;
    ta_status: string;
  }>;
  stale_contacts: Array<{
    id: string;
    label: string;
    type: string;
    value: string;
    last_verified: string;
    days_since_verified: number | null;
  }>;
  orphaned_items: {
    documents: Array<{ id: string; name: string }>;
    contacts: Array<{ id: string; label: string; type: string }>;
    agencies: Array<{ id: string; name: string }>;
    sources: Array<{ id: string; title: string }>;
  };
}

const localApi = {
  authMe: () => apiFetch<ActorIdentity>("/api/auth/me"),

  authLogin: (username: string, password: string) =>
    apiFetch<ActorIdentity>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),

  authLogout: () =>
    apiFetch<{ ok: boolean }>("/api/auth/logout", {
      method: "POST",
    }),

  health: () =>
    apiFetch<{
      ok: boolean;
      dataRoot: string;
      counts: Record<string, number>;
    }>("/api/health"),

  listGuides: (full = false) =>
    apiFetch<{
      items: GuideIndexItem[];
      guides?: Array<{ guide: Guide; revision: string }>;
      total: number;
    }>(`/api/guides${full ? "?full=true" : ""}`),

  listReviewGuides: () =>
    apiFetch<{ guides: Array<{ guide: Guide; revision: string }> }>(
      "/api/guides?view=review",
    ),

  getGuide: (slug: string) =>
    apiFetch<GuideResponse>(`/api/guides/${encodeURIComponent(slug)}`),

  createGuide: (guide: Guide) =>
    apiFetch<GuideResponse>("/api/guides", {
      method: "POST",
      body: JSON.stringify({ guide }),
    }),

  updateGuide: (
    slug: string,
    guide: Guide,
    options: { expectedRevision?: string; force?: boolean; silent?: boolean } = {},
  ) =>
    apiFetch<GuideResponse>(`/api/guides/${encodeURIComponent(slug)}`, {
      method: "PUT",
      body: JSON.stringify({
        guide,
        expected_revision: options.expectedRevision,
        force: options.force,
      }),
    }),

  deleteGuide: (slug: string, permanent = false) =>
    apiFetch<{
      ok: boolean;
      trashed_as?: string;
      permanently_deleted?: string;
    }>(
      `/api/guides/${encodeURIComponent(slug)}${permanent ? "?permanent=true" : ""}`,
      {
        method: "DELETE",
      },
    ),

  approveGuide: (idOrSlug: string) =>
    apiFetch<GuideResponse>(
      `/api/guides/${encodeURIComponent(idOrSlug)}/approve`,
      {
        method: "POST",
      },
    ),

  publishGuide: (idOrSlug: string) =>
    apiFetch<GuideResponse>(
      `/api/guides/${encodeURIComponent(idOrSlug)}/publish`,
      {
        method: "POST",
      },
    ),

  listContacts: () =>
    apiFetch<{ items: Array<WithUsage<Contact>> }>("/api/contacts"),
  createContact: (item: Partial<Contact>) =>
    apiFetch<SaveRecordResponse<Contact>>("/api/contacts", {
      method: "POST",
      body: JSON.stringify(item),
    }),
  updateContact: (id: string, item: Contact) =>
    apiFetch<SaveRecordResponse<Contact>>(
      `/api/contacts/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: JSON.stringify(item),
      },
    ),
  deleteContact: (id: string, permanent = false) =>
    apiFetch<{
      ok: boolean;
      trashed_as?: string;
      permanently_deleted?: string;
    }>(
      `/api/contacts/${encodeURIComponent(id)}${permanent ? "?permanent=true" : ""}`,
      { method: "DELETE" },
    ),

  listAgencies: () =>
    apiFetch<{ items: Array<WithUsage<Agency>> }>("/api/agencies"),
  createAgency: (item: Partial<Agency>) =>
    apiFetch<SaveRecordResponse<Agency>>("/api/agencies", {
      method: "POST",
      body: JSON.stringify(item),
    }),
  updateAgency: (id: string, item: Agency) =>
    apiFetch<SaveRecordResponse<Agency>>(
      `/api/agencies/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: JSON.stringify(item),
      },
    ),
  deleteAgency: (id: string, permanent = false) =>
    apiFetch<{
      ok: boolean;
      trashed_as?: string;
      permanently_deleted?: string;
    }>(
      `/api/agencies/${encodeURIComponent(id)}${permanent ? "?permanent=true" : ""}`,
      { method: "DELETE" },
    ),

  listDocuments: () =>
    apiFetch<{ items: Array<WithUsage<RequiredDocument>> }>("/api/documents"),
  createDocument: (item: Partial<RequiredDocument>) =>
    apiFetch<SaveRecordResponse<RequiredDocument>>("/api/documents", {
      method: "POST",
      body: JSON.stringify(item),
    }),
  updateDocument: (id: string, item: RequiredDocument) =>
    apiFetch<SaveRecordResponse<RequiredDocument>>(
      `/api/documents/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: JSON.stringify(item),
      },
    ),
  deleteDocument: (id: string, permanent = false) =>
    apiFetch<{
      ok: boolean;
      trashed_as?: string;
      permanently_deleted?: string;
    }>(
      `/api/documents/${encodeURIComponent(id)}${permanent ? "?permanent=true" : ""}`,
      { method: "DELETE" },
    ),

  listSources: () =>
    apiFetch<{ items: Array<WithUsage<SourceRef>> }>("/api/sources"),
  createSource: (item: Partial<SourceRef>) =>
    apiFetch<SaveRecordResponse<SourceRef>>("/api/sources", {
      method: "POST",
      body: JSON.stringify(item),
    }),
  updateSource: (id: string, item: SourceRef) =>
    apiFetch<SaveRecordResponse<SourceRef>>(
      `/api/sources/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: JSON.stringify(item),
      },
    ),
  deleteSource: (id: string, permanent = false) =>
    apiFetch<{
      ok: boolean;
      trashed_as?: string;
      permanently_deleted?: string;
    }>(
      `/api/sources/${encodeURIComponent(id)}${permanent ? "?permanent=true" : ""}`,
      { method: "DELETE" },
    ),

  listMedia: () => apiFetch<{ items: MediaAssetItem[] }>("/api/media"),
  uploadMedia: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return apiFetch<{
      filename: string;
      asset: string;
      url: string;
      size: number;
      mime: string;
    }>("/api/media", {
      method: "POST",
      body: formData,
    });
  },
  deleteMedia: (filename: string, permanent = false) =>
    apiFetch<{
      ok: boolean;
      trashed_as?: string;
      permanently_deleted?: string;
    }>(
      `/api/media/${encodeURIComponent(filename)}${permanent ? "?permanent=true" : ""}`,
      {
        method: "DELETE",
      },
    ),

  search: (q: string, signal?: AbortSignal) =>
    apiFetch<SearchResultsResponse>(`/api/search?q=${encodeURIComponent(q)}`, {
      signal,
    }),
  reports: () => apiFetch<ReportsResponse>("/api/reports"),
  listActivity: async () => {
    const res = await apiFetch<ReportsResponse>("/api/reports");
    return { entries: res.uploads_activity ?? [] };
  },
  refreshCache: async () => ({ ok: true }),
  listUsers: async (): Promise<{ items: StaffUserRecord[] }> => ({ items: [] }),
  createUser: async (_input: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
  }): Promise<{ user: StaffUserRecord }> => {
    throw new ApiError(
      501,
      "FIREBASE_ONLY",
      "Staff account management is available in Firebase mode.",
    );
  },
  updateUser: async (
    _uid: string,
    _patch: { name?: string; role?: UserRole; active?: boolean },
  ): Promise<{ ok: boolean }> => {
    throw new ApiError(
      501,
      "FIREBASE_ONLY",
      "Staff account management is available in Firebase mode.",
    );
  },
  sendPasswordReset: async (_email: string): Promise<{ ok: boolean }> => {
    throw new ApiError(
      501,
      "FIREBASE_ONLY",
      "Password reset emails are available in Firebase mode.",
    );
  },
  listTrash: async (): Promise<{ items: TrashItemRecord[] }> => ({ items: [] }),
  restoreTrashItem: async (_trashId: string): Promise<{ ok: boolean }> => {
    throw new ApiError(
      501,
      "FIREBASE_ONLY",
      "Trash restore is available in Firebase mode.",
    );
  },
  permanentlyDeleteTrashItem: async (
    _trashId: string,
  ): Promise<{ ok: boolean }> => {
    throw new ApiError(
      501,
      "FIREBASE_ONLY",
      "Trash permanent delete is available in Firebase mode.",
    );
  },
};

export type AdminApi = typeof localApi;

export const api: AdminApi = usesFirebase
  ? new Proxy(localApi, {
      get(target, key, receiver) {
        if (typeof Reflect.get(target, key, receiver) !== "function") {
          return Reflect.get(target, key, receiver);
        }
        return async (...args: unknown[]) => {
          const { firebaseApi, mapFirebaseError } = await import("./firebaseApi");
          try {
            return await Reflect.apply(Reflect.get(firebaseApi, key), firebaseApi, args);
          } catch (error) {
            const mapped = mapFirebaseError(error);
            if (mapped instanceof ApiError && mapped.status === 401 &&
                key !== "authLogin" && key !== "authMe") {
              onUnauthorizedHandler?.();
            }
            throw mapped;
          }
        };
      },
    })
  : localApi;

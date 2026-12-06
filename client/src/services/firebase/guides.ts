import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  where,
  limit,
  type DocumentData,
  type Transaction,
} from "firebase/firestore";
import {
  ContactSchema,
  GuideSchema,
  RelatedRelationSchema,
  SourceSchema,
  validateGuideReadiness,
  type Guide,
} from "@shared/index";
import {
  buildPublication,
  LOCALES,
  publicationBootstrap,
  referenceInput,
} from "@publication";
import { ApiError, type ActorIdentity, type GuideResponse } from "../api";
import { db, firebaseActor } from "../firebase";
import {
  activity,
  cached,
  guideIndex,
  guideSummary,
  invalidate,
  usageIndex,
  writeActivity,
  writeGuideIndexes,
} from "./metadata";

type StoredGuide = {
  guide: Guide;
  raw: DocumentData;
  revision: string;
  version: number;
};
type GuideChange = { expectedRevision?: string; force?: boolean };

const guideRef = (slug: string) => doc(db, "guides", slug);
const bootstrapRef = () => doc(db, "publicConfig", "bootstrap");
const publicId = (id: string, locale: string) => id + "_" + locale;
const catalogRef = (id: string) => doc(db, "publicCatalog", id);
const detailRef = (id: string) => doc(db, "publicGuideDetails", id);
const locales = Object.keys(LOCALES);

function parseStoredGuide(raw: DocumentData | undefined): StoredGuide | null {
  if (!raw) return null;
  return {
    guide: GuideSchema.parse(raw),
    raw,
    revision: typeof raw._revision === "string" ? raw._revision : "legacy",
    version: Number.isSafeInteger(raw.lifecycle?.version)
      ? Math.max(raw.lifecycle.version, 1)
      : 1,
  };
}

function asResponse({
  guide,
  revision,
}: Pick<StoredGuide, "guide" | "revision">): GuideResponse {
  return {
    guide,
    revision,
    has_published:
      Boolean(guide.lifecycle.first_published_at) ||
      guide.lifecycle.status === "published",
  };
}

function notFound() {
  return new ApiError(404, "NOT_FOUND", "Guide not found.");
}

function lookupSlug(id: string): Promise<string> | string {
  if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) return id;
  return guideIndex().then((items) => {
    const match = items.find((item) => item.id === id);
    if (!match) throw notFound();
    return match.slug;
  });
}

function readGuide(slug: string) {
  return cached("guide:" + slug, async () =>
    parseStoredGuide((await getDoc(guideRef(slug))).data()),
  );
}

export async function getGuide(slug: string): Promise<GuideResponse> {
  const stored = await readGuide(await lookupSlug(slug));
  if (!stored) throw notFound();
  return asResponse(stored);
}

export async function listGuides(full = false) {
  const items = await guideIndex();
  if (!full) return { items, total: items.length };
  const guides = await readGuides(items.map((item) => item.slug));
  return { items, guides, total: items.length };
}

async function readGuides(slugs: string[]) {
  const output: Array<{ guide: Guide; revision: string }> = [];
  for (let start = 0; start < slugs.length; start += 20) {
    const rows = await Promise.all(
      slugs.slice(start, start + 20).map(readGuide),
    );
    for (const row of rows) {
      if (row) output.push({ guide: row.guide, revision: row.revision });
    }
  }
  return output;
}

export async function listReviewGuides() {
  const inQueue = (status: string) =>
    status === "in_review" || status === "approved";
  const items = (await guideIndex()).filter((item) => inQueue(item.status));
  const guides = await readGuides(items.map((item) => item.slug));
  return {
    guides: guides.filter(({ guide }) => inQueue(guide.lifecycle.status)),
  };
}

function requireApproval(actor: ActorIdentity, guide: Guide) {
  if (actor.role === "super_admin") return;
  if (
    actor.role === "author" ||
    guide.lifecycle.created_by.trim().toLowerCase() ===
      actor.name.trim().toLowerCase()
  ) {
    throw new ApiError(
      403,
      "ROLE_FORBIDDEN",
      "This guide needs approval from another reviewer.",
    );
  }
}

function requirePublisher(actor: ActorIdentity) {
  if (!["publisher", "admin", "super_admin"].includes(actor.role)) {
    throw new ApiError(
      403,
      "ROLE_FORBIDDEN",
      "A publisher or admin is required.",
    );
  }
}

function writeGuide(
  tx: Transaction,
  guide: Guide,
  revision: string,
  version: number,
  prior?: DocumentData,
) {
  const snapshot: DocumentData = {
    ...prior,
    ...guide,
    lifecycle: { ...guide.lifecycle, version },
    _revision: revision,
  };
  // The prior snapshot can contain these fields from older dashboard releases.
  delete snapshot.review_comments;
  delete snapshot.validity;
  tx.set(guideRef(guide.slug), snapshot);
}

function logGuide(
  tx: Transaction,
  entries: Awaited<ReturnType<typeof activity>>,
  actor: ActorIdentity,
  guide: Guide,
  action:
    "created" | "updated" | "approved" | "published" | "archived" | "deleted",
  now: string,
) {
  writeActivity(
    tx,
    entries,
    actor,
    {
      action,
      entity_type: "guide",
      entity_id: guide.id,
      title: guideSummary(guide).title,
      detail: guide.slug,
    },
    now,
  );
}

export async function createGuide(input: Guide) {
  const actor = await firebaseActor();
  const guide = GuideSchema.parse(input);
  const now = new Date().toISOString();
  const revision = crypto.randomUUID();
  guide.lifecycle = {
    ...guide.lifecycle,
    status: "draft",
    created_by: actor.name,
    updated_by: actor.name,
    created_at: now,
    updated_at: now,
    first_published_at: undefined,
    approved_by: undefined,
    submitted_by: undefined,
  };
  await runTransaction(db, async (tx) => {
    const [destination, items, usages, entries] = await Promise.all([
      tx.get(guideRef(guide.slug)),
      guideIndex(tx),
      usageIndex(tx),
      activity(tx),
    ]);
    if (destination.exists() || items.some((item) => item.id === guide.id)) {
      throw new ApiError(
        409,
        "SLUG_EXISTS",
        "A guide already uses this title or ID.",
      );
    }
    writeGuide(tx, guide, revision, 1);
    writeGuideIndexes(tx, items, usages, guide, now);
    logGuide(tx, entries, actor, guide, "created", now);
  });
  invalidate();
  return asResponse({ guide, revision });
}

export async function updateGuide(
  slug: string,
  input: Guide,
  options: GuideChange = {},
) {
  const actor = await firebaseActor();
  const guide = GuideSchema.parse(input);
  const now = new Date().toISOString();
  const revision = crypto.randomUUID();
  await runTransaction(db, async (tx) => {
    const [snapshot, items, usages, entries] = await Promise.all([
      tx.get(guideRef(slug)),
      guideIndex(tx),
      usageIndex(tx),
      activity(tx),
    ]);
    const existing = parseStoredGuide(snapshot.data());
    if (!existing) throw notFound();
    if (existing.guide.id !== guide.id) {
      throw new ApiError(400, "IMMUTABLE_ID", "The guide ID cannot change.");
    }
    if (
      options.expectedRevision &&
      !options.force &&
      existing.revision !== options.expectedRevision
    ) {
      throw new ApiError(
        409,
        "EDIT_CONFLICT",
        "Another staff member saved this guide.",
        undefined,
        {
          disk_guide: existing.guide,
          disk_revision: existing.revision,
        },
      );
    }
    const previous = existing.guide.lifecycle;
    if (guide.slug !== slug) {
      if (asResponse(existing).has_published)
        throw new ApiError(
          400,
          "SLUG_LOCKED",
          "This guide URL is locked after publishing.",
        );
      if ((await tx.get(guideRef(guide.slug))).exists())
        throw new ApiError(409, "SLUG_EXISTS", "That URL is already in use.");
    }
    const status = guide.lifecycle.status;
    if (
      status !== previous.status &&
      !(
        (previous.status === "draft" && status === "in_review") ||
        (previous.status === "in_review" && status === "draft")
      )
    ) {
      throw new ApiError(
        409,
        "INVALID_TRANSITION",
        "Use the guide’s workflow actions to change its status.",
      );
    }
    guide.lifecycle = {
      ...guide.lifecycle,
      created_by: previous.created_by,
      created_at: previous.created_at,
      first_published_at: previous.first_published_at,
      approved_by: previous.approved_by,
      submitted_by:
        status === "in_review" && previous.status !== status
          ? actor.name
          : previous.submitted_by,
      updated_at: now,
      updated_by: actor.name,
    };
    writeGuide(tx, guide, revision, existing.version, existing.raw);
    if (guide.slug !== slug) tx.delete(guideRef(slug));
    writeGuideIndexes(tx, items, usages, guide, now);
    logGuide(tx, entries, actor, guide, "updated", now);
  });
  invalidate();
  return asResponse({ guide, revision });
}

export async function approveGuide(id: string) {
  const actor = await firebaseActor();
  const slug = await lookupSlug(id);
  const now = new Date().toISOString();
  const revision = crypto.randomUUID();
  const guide = await runTransaction(db, async (tx) => {
    const [snapshot, items, usages, entries] = await Promise.all([
      tx.get(guideRef(slug)),
      guideIndex(tx),
      usageIndex(tx),
      activity(tx),
    ]);
    const existing = parseStoredGuide(snapshot.data());
    if (!existing) throw notFound();
    const current = existing.guide;
    requireApproval(actor, current);
    if (current.lifecycle.status !== "in_review") {
      throw new ApiError(
        409,
        "INVALID_TRANSITION",
        "Submit the guide for review before approving it.",
      );
    }
    current.lifecycle = {
      ...current.lifecycle,
      status: "approved",
      approved_by: actor.name,
      updated_at: now,
      updated_by: actor.name,
    };
    writeGuide(tx, current, revision, existing.version, existing.raw);
    writeGuideIndexes(tx, items, usages, current, now);
    logGuide(tx, entries, actor, current, "approved", now);
    return current;
  });
  invalidate();
  return asResponse({ guide, revision });
}

function translationIsComplete(guide: Guide, locale: "si-LK" | "ta-LK") {
  const content = guide.locales[locale];
  return Boolean(
    content.title.trim() &&
    content.summary.trim() &&
    guide.steps.every(
      (step) =>
        content.steps[step.id]?.title.trim() &&
        content.steps[step.id]?.body.trim(),
    ),
  );
}

function publishError(message: string) {
  return new ApiError(400, "PUBLISH_VALIDATION_FAILED", message, undefined, {
    errors: [{ message }],
  });
}

export async function publishGuide(id: string) {
  const actor = await firebaseActor();
  requirePublisher(actor);
  const slug = await lookupSlug(id);
  const now = new Date().toISOString();
  const revision = crypto.randomUUID();
  const guide = await runTransaction(db, async (tx) => {
    const [snapshot, items, usages, entries] = await Promise.all([
      tx.get(guideRef(slug)),
      guideIndex(tx),
      usageIndex(tx),
      activity(tx),
    ]);
    const existing = parseStoredGuide(snapshot.data());
    if (!existing) throw notFound();
    const current = existing.guide;
    if (
      current.lifecycle.status !== "approved" &&
      current.lifecycle.status !== "published"
    ) {
      throw new ApiError(
        409,
        "INVALID_TRANSITION",
        "Approve the guide before publishing it.",
      );
    }
    const version = existing.version + 1;
    current.lifecycle = {
      ...current.lifecycle,
      status: "published",
      first_published_at: current.lifecycle.first_published_at || now,
      updated_at: now,
      updated_by: actor.name,
    };
    current.locales["en-LK"].status = "published";
    for (const locale of ["si-LK", "ta-LK"] as const) {
      if (translationIsComplete(current, locale))
        current.locales[locale].status = "published";
    }
    const versionedGuide = {
      ...current,
      lifecycle: { ...current.lifecycle, version },
    };
    const firebaseReader = {
      read: (paths: string[]) =>
        Promise.all(
          paths.map(async (key) => (await tx.get(doc(db, key))).data() ?? null),
        ),
    };
    let input;
    try {
      input = await referenceInput(firebaseReader, versionedGuide);
    } catch (error) {
      if (error instanceof Error && !("code" in error))
        throw publishError(error.message);
      throw error;
    }
    const readiness = validateGuideReadiness(current, {
      contacts: input.contacts.map((value) => ContactSchema.parse(value)),
      sources: input.sources.map((value) => SourceSchema.parse(value)),
    });
    if (!readiness.readyToPublish) {
      throw new ApiError(
        400,
        "PUBLISH_VALIDATION_FAILED",
        "Fix the guide’s publication errors.",
        undefined,
        readiness,
      );
    }
    let publicRows;
    try {
      publicRows = buildPublication(input).published;
    } catch (error) {
      throw publishError(
        error instanceof Error
          ? error.message
          : "This guide cannot be published.",
      );
    }
    const previous = await Promise.all(
      locales.map(
        async (locale) =>
          (await tx.get(catalogRef(publicId(current.id, locale)))).data() ??
          null,
      ),
    );
    const {
      reviewed: _reviewed,
      mediaUrls: _urls,
      ...bootstrap
    } = input.config;
    const nextBootstrap = publicationBootstrap(
      bootstrap,
      previous,
      publicRows,
      now,
      revision,
    );

    writeGuide(tx, current, revision, version, existing.raw);
    writeGuideIndexes(tx, items, usages, current, now);
    logGuide(tx, entries, actor, current, "published", now);
    const byId = new Map(publicRows.map((row) => [row.catalog.catalogId, row]));
    locales.forEach((locale, i) => {
      const key = publicId(current.id, locale);
      const row = byId.get(key);
      if (row) {
        tx.set(catalogRef(key), row.catalog);
        tx.set(detailRef(key), row.detail);
      } else if (previous[i]) {
        tx.delete(catalogRef(key));
        tx.delete(detailRef(key));
      }
    });
    tx.set(bootstrapRef(), nextBootstrap);
    return current;
  });
  invalidate();
  return asResponse({ guide, revision });
}

export async function deleteGuide(slug: string, permanent = false) {
  const actor = await firebaseActor();
  const now = new Date().toISOString();
  const trashId = "guide_" + crypto.randomUUID();
  const current = parseStoredGuide((await getDoc(guideRef(slug))).data());
  if (!current) throw notFound();
  const references = RelatedRelationSchema.options.map((relation) => ({
    guide_id: current.guide.id,
    relation,
  }));
  const [linkedGuides, linkedDocuments] = await Promise.all([
    getDocs(
      query(
        collection(db, "guides"),
        where("related", "array-contains-any", references),
        limit(2),
      ),
    ),
    getDocs(
      query(
        collection(db, "documents"),
        where("get_it_guide_id", "==", current.guide.id),
        limit(1),
      ),
    ),
  ]);
  if (
    !linkedDocuments.empty ||
    linkedGuides.docs.some((item) => item.id !== slug)
  ) {
    throw new ApiError(
      409,
      "ITEM_IN_USE",
      "Remove links to this guide from other guides and documents before deleting.",
    );
  }
  await runTransaction(db, async (tx) => {
    const [snapshot, items, usages, entries] = await Promise.all([
      tx.get(guideRef(slug)),
      guideIndex(tx),
      usageIndex(tx),
      activity(tx),
    ]);
    const stored = parseStoredGuide(snapshot.data());
    if (!stored) throw notFound();
    const guide = stored.guide;
    if (stored.revision !== current.revision || guide.id !== current.guide.id) {
      throw new ApiError(
        409,
        "EDIT_CONFLICT",
        "This guide changed. Reload it before deleting.",
      );
    }
    if (
      Object.values(usages).some(
        (item) =>
          item.id !== guide.id && item.related_guides?.includes(guide.id),
      )
    ) {
      throw new ApiError(
        409,
        "ITEM_IN_USE",
        "Remove links to this guide from other guides before deleting.",
      );
    }
    if (asResponse(stored).has_published) {
      requirePublisher(actor);
      const [bootstrap, ...publicRows] = await Promise.all([
        tx.get(bootstrapRef()),
        ...locales.map((locale) =>
          tx.get(catalogRef(publicId(guide.id, locale))),
        ),
      ]);
      const previous = publicRows.map((row) => row.data() ?? null);
      if (previous.some(Boolean)) {
        const data = bootstrap.data();
        if (!data)
          throw new ApiError(
            409,
            "MISSING_BOOTSTRAP",
            "Citizen configuration is missing.",
          );
        const next = publicationBootstrap(
          data,
          previous,
          [],
          now,
          crypto.randomUUID(),
        );
        locales.forEach((locale, i) => {
          if (previous[i]) {
            tx.delete(catalogRef(publicId(guide.id, locale)));
            tx.delete(detailRef(publicId(guide.id, locale)));
          }
        });
        tx.set(bootstrapRef(), next);
      }
    }
    if (!permanent)
      tx.set(doc(db, "trash", trashId), {
        kind: "guide",
        data: stored.raw,
        timestamp: now,
        deleted_by: actor.name,
      });
    tx.delete(guideRef(slug));
    writeGuideIndexes(tx, items, usages, guide, now, true);
    logGuide(
      tx,
      entries,
      actor,
      guide,
      permanent ? "deleted" : "archived",
      now,
    );
  });
  invalidate();
  return permanent
    ? { ok: true, permanently_deleted: slug }
    : { ok: true, trashed_as: trashId };
}

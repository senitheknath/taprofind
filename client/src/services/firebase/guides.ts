import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  where,
  type DocumentData,
  type Transaction,
} from "firebase/firestore";
import {
  AgencySchema,
  ContactSchema,
  GuideSchema,
  SourceSchema,
  validateGuideReadiness,
  type Guide,
  type LocaleCode,
} from "@shared/index";
import {
  buildPublication,
  LOCALES,
  publicationBootstrap,
  referenceInput,
} from "@publication";
import {
  ApiError,
  type ActorIdentity,
  type GuideResponse,
  type GuideUsage,
} from "../api";
import {
  db,
  firebaseActor,
  requireAdmin,
  requireSuperAdmin,
} from "../firebase";
import {
  cached,
  guideIndex,
  guideMetadataChanged,
  guideSummary,
  invalidate,
  logActivityEntry,
  usageIndex,
  writeGuideIndexes,
} from "./metadata";

type StoredGuide = {
  guide: Guide;
  raw: DocumentData;
  revision: string;
  version: number;
};
type GuideChange = {
  expectedRevision?: string;
  force?: boolean;
  silent?: boolean;
};

const guideRef = (slug: string) => doc(db, "guides", slug);
const bootstrapRef = () => doc(db, "publicConfig", "bootstrap");
const publicId = (id: string, locale: string) => id + "_" + locale;
const catalogRef = (id: string) => doc(db, "publicCatalog", id);
const detailRef = (id: string) => doc(db, "publicGuideDetails", id);
const publicMediaRef = (filename: string) => doc(db, "publicMedia", filename);
const locales = Object.keys(LOCALES);

function parseStoredGuide(raw: DocumentData | undefined): StoredGuide | null {
  if (!raw) return null;
  return {
    guide: GuideSchema.parse(raw),
    raw,
    revision: typeof raw._revision === "string" ? raw._revision : "initial",
    version: Number.isSafeInteger(raw.lifecycle?.version)
      ? Math.max(raw.lifecycle.version, 1)
      : 1,
  };
}

function asResponse(
  { guide, revision }: Pick<StoredGuide, "guide" | "revision">,
  unpublishedLocales?: LocaleCode[],
): GuideResponse {
  return {
    guide,
    revision,
    has_published:
      Boolean(guide.lifecycle.first_published_at) ||
      guide.lifecycle.status === "published",
    ...(unpublishedLocales && unpublishedLocales.length > 0
      ? { unpublished_locales: unpublishedLocales }
      : {}),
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
  if (actor.role !== "admin") {
    throw new ApiError(
      403,
      "ROLE_FORBIDDEN",
      "Only an Admin or Super Admin can approve guides.",
    );
  }
  if (
    guide.lifecycle.created_by.trim().toLowerCase() ===
    actor.name.trim().toLowerCase()
  ) {
    throw new ApiError(
      403,
      "ROLE_FORBIDDEN",
      "Another Admin or Super Admin must approve this guide.",
    );
  }
}

function writeGuide(
  tx: Transaction,
  guide: Guide,
  revision: string,
  version: number,
) {
  const snapshot: DocumentData = {
    ...guide,
    lifecycle: { ...guide.lifecycle, version },
    _revision: revision,
  };
  tx.set(guideRef(guide.slug), snapshot);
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
    const [destination, items, usages] = await Promise.all([
      tx.get(guideRef(guide.slug)),
      guideIndex(tx),
      usageIndex(tx),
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
    await logActivityEntry(
      actor,
      {
        action: "created",
        entity_type: "guide",
        entity_id: guide.id,
        title: guideSummary(guide).title,
        detail: guide.slug,
      },
      now,
      tx,
    );
  });
  invalidate("meta:guide_index", "meta:usage_counts", "guide:" + guide.slug);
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
  let indexesUpdated = false;

  await runTransaction(db, async (tx) => {
    const snapshot = await tx.get(guideRef(slug));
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

    // Only touch shared index docs if summary/status/references actually changed
    // (or on explicit save). Eliminates concurrent editor contention & saves Spark writes!
    const needsIndexWrite =
      !options.silent ||
      guide.slug !== slug ||
      guideMetadataChanged(existing.guide, guide);

    if (needsIndexWrite) {
      const [items, usages] = await Promise.all([
        guideIndex(tx),
        usageIndex(tx),
      ]);
      writeGuide(tx, guide, revision, existing.version);
      if (guide.slug !== slug) tx.delete(guideRef(slug));
      writeGuideIndexes(tx, items, usages, guide, now);
      indexesUpdated = true;
    } else {
      writeGuide(tx, guide, revision, existing.version);
    }

    // Do not flood the activity log on silent background autosaves.
    if (!options.silent || status !== previous.status) {
      await logActivityEntry(
        actor,
        {
          action: "updated",
          entity_type: "guide",
          entity_id: guide.id,
          title: guideSummary(guide).title,
          detail: guide.slug,
        },
        now,
        tx,
      );
    }
  });

  invalidate("guide:" + slug, "guide:" + guide.slug);
  if (indexesUpdated) {
    invalidate("meta:guide_index", "meta:usage_counts");
  }
  return asResponse({ guide, revision });
}

export async function approveGuide(id: string) {
  const actor = await firebaseActor();
  const slug = await lookupSlug(id);
  const now = new Date().toISOString();
  const revision = crypto.randomUUID();
  const guide = await runTransaction(db, async (tx) => {
    const [snapshot, items, usages] = await Promise.all([
      tx.get(guideRef(slug)),
      guideIndex(tx),
      usageIndex(tx),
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
    writeGuide(tx, current, revision, existing.version);
    writeGuideIndexes(tx, items, usages, current, now);
    await logActivityEntry(
      actor,
      {
        action: "approved",
        entity_type: "guide",
        entity_id: current.id,
        title: guideSummary(current).title,
        detail: current.slug,
      },
      now,
      tx,
    );
    return current;
  });
  invalidate("meta:guide_index", "meta:usage_counts", "guide:" + slug);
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

export async function publishGuide(
  id: string,
  options: { skipActivity?: boolean } = {},
) {
  const actor = await firebaseActor();
  requireAdmin(actor);
  const slug = await lookupSlug(id);
  const now = new Date().toISOString();
  const revision = crypto.randomUUID();
  const unpublishedLocales: LocaleCode[] = [];

  const guide = await runTransaction(db, async (tx) => {
    const [snapshot, items, usages] = await Promise.all([
      tx.get(guideRef(slug)),
      guideIndex(tx),
      usageIndex(tx),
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
    unpublishedLocales.length = 0;
    for (const locale of ["si-LK", "ta-LK"] as const) {
      if (translationIsComplete(current, locale)) {
        current.locales[locale].status = "published";
      } else if (
        current.locales[locale].title.trim() ||
        current.locales[locale].summary.trim()
      ) {
        unpublishedLocales.push(locale);
      }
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
      agencies: input.agencies.map((value) => AgencySchema.parse(value)),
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
      mediaDocs,
      ...bootstrap
    } = input.config as Record<string, unknown> & {
      mediaDocs?: Record<
        string,
        { filename: string; asset: string; url: string; mime: string; updated_at: string }
      >;
    };
    const nextBootstrap = publicationBootstrap(
      bootstrap,
      previous,
      publicRows,
      now,
      revision,
    );

    writeGuide(tx, current, revision, version);
    writeGuideIndexes(tx, items, usages, current, now);
    if (!options.skipActivity) {
      await logActivityEntry(
        actor,
        {
          action: "published",
          entity_type: "guide",
          entity_id: current.id,
          title: guideSummary(current).title,
          detail: current.slug,
        },
        now,
        tx,
      );
    }

    // Mirror any uploaded Firestore images into publicMedia/{filename} for citizen apps
    if (mediaDocs) {
      for (const mediaDoc of Object.values(mediaDocs)) {
        tx.set(publicMediaRef(mediaDoc.filename), mediaDoc);
      }
    }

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
  invalidate("meta:guide_index", "meta:usage_counts", "guide:" + slug);
  return asResponse({ guide, revision }, unpublishedLocales);
}

/**
 * Unlinks a deleted shared record (agency, contact, document, source) from guides,
 * and attempts to republish any affected published guides so live content stays clean.
 */
export async function unlinkRecordFromGuides(
  kind: "agencies" | "contacts" | "documents" | "sources",
  id: string,
  linkedGuides: GuideUsage[],
): Promise<void> {
  const actor = await firebaseActor();
  const now = new Date().toISOString();

  for (const ref of linkedGuides) {
    let wasPublished = false;
    await runTransaction(db, async (tx) => {
      const [snap, items, usages] = await Promise.all([
        tx.get(guideRef(ref.slug)),
        guideIndex(tx),
        usageIndex(tx),
      ]);
      const stored = parseStoredGuide(snap.data());
      if (!stored) return;
      const g = stored.guide;
      wasPublished = g.lifecycle.status === "published";

      const next: Guide = {
        ...g,
        agency_ids:
          kind === "agencies"
            ? g.agency_ids.filter((x) => x !== id)
            : g.agency_ids,
        sources:
          kind === "sources" ? g.sources.filter((x) => x !== id) : g.sources,
        documents:
          kind === "documents"
            ? g.documents.filter((d) => d.document_id !== id)
            : g.documents,
        contact_ids:
          kind === "contacts"
            ? (g.contact_ids ?? []).filter((x) => x !== id)
            : g.contact_ids,
        steps:
          kind === "contacts"
            ? g.steps.map((s) => ({
                ...s,
                contact_ids: s.contact_ids.filter((x) => x !== id),
              }))
            : g.steps,
        block_order: g.block_order
          ? g.block_order.filter(
              (b) =>
                !(
                  (kind === "documents" &&
                    b.kind === "document" &&
                    b.ref_id === id) ||
                  (kind === "contacts" &&
                    b.kind === "contact" &&
                    b.ref_id === id)
                ),
            )
          : g.block_order,
        lifecycle: {
          ...g.lifecycle,
          updated_at: now,
          updated_by: actor.name,
        },
      };
      writeGuide(tx, next, crypto.randomUUID(), stored.version);
      writeGuideIndexes(tx, items, usages, next, now);
    });
    invalidate("guide:" + ref.slug, "meta:guide_index", "meta:usage_counts");
    if (wasPublished) {
      await publishGuide(ref.slug, { skipActivity: true }).catch(
        () => undefined,
      );
    }
  }
}

/**
 * Unlinks a deleted media asset from all guides that reference it.
 */
export async function unlinkAssetFromGuides(
  asset: string,
  linkedGuides: GuideUsage[],
): Promise<void> {
  const actor = await firebaseActor();
  const now = new Date().toISOString();

  for (const ref of linkedGuides) {
    let wasPublished = false;
    await runTransaction(db, async (tx) => {
      const [snap, items, usages] = await Promise.all([
        tx.get(guideRef(ref.slug)),
        guideIndex(tx),
        usageIndex(tx),
      ]);
      const stored = parseStoredGuide(snap.data());
      if (!stored) return;
      const g = stored.guide;
      wasPublished = g.lifecycle.status === "published";

      const removedMediaIds = new Set(
        (g.media ?? []).filter((m) => m.asset === asset).map((m) => m.id),
      );
      const next: Guide = {
        ...g,
        media: (g.media ?? []).filter((m) => m.asset !== asset),
        steps: g.steps.map((s) => ({
          ...s,
          media: s.media.filter((m) => m.asset !== asset),
        })),
        block_order: g.block_order
          ? g.block_order.filter(
              (b) => !(b.kind === "media" && removedMediaIds.has(b.ref_id)),
            )
          : g.block_order,
        lifecycle: {
          ...g.lifecycle,
          updated_at: now,
          updated_by: actor.name,
        },
      };
      writeGuide(tx, next, crypto.randomUUID(), stored.version);
      writeGuideIndexes(tx, items, usages, next, now);
    });
    invalidate("guide:" + ref.slug, "meta:guide_index", "meta:usage_counts");
    if (wasPublished) {
      await publishGuide(ref.slug, { skipActivity: true }).catch(
        () => undefined,
      );
    }
  }
}

export async function deleteGuide(slug: string, permanent = false) {
  const actor = await firebaseActor();
  requireSuperAdmin(actor);
  const now = new Date().toISOString();
  const trashId = "guide_" + crypto.randomUUID();
  const current = parseStoredGuide((await getDoc(guideRef(slug))).data());
  if (!current) throw notFound();

  // Automatically unlink references from other guides and documents so Super Admin can delete cleanly.
  const usagesSnapshot = await usageIndex();
  const relatedParentGuides = Object.values(usagesSnapshot).filter(
    (entry) =>
      entry.id !== current.guide.id &&
      entry.related_guides?.includes(current.guide.id),
  );
  for (const parent of relatedParentGuides) {
    await runTransaction(db, async (tx) => {
      const [snap, items, usages] = await Promise.all([
        tx.get(guideRef(parent.slug)),
        guideIndex(tx),
        usageIndex(tx),
      ]);
      const stored = parseStoredGuide(snap.data());
      if (!stored) return;
      const next: Guide = {
        ...stored.guide,
        related: stored.guide.related.filter(
          (r) => r.guide_id !== current.guide.id,
        ),
        lifecycle: {
          ...stored.guide.lifecycle,
          updated_at: now,
          updated_by: actor.name,
        },
      };
      writeGuide(tx, next, crypto.randomUUID(), stored.version);
      writeGuideIndexes(tx, items, usages, next, now);
    });
    invalidate("guide:" + parent.slug);
  }

  const linkedDocuments = await getDocs(
    query(
      collection(db, "documents"),
      where("get_it_guide_id", "==", current.guide.id),
    ),
  );
  for (const docSnap of linkedDocuments.docs) {
    await runTransaction(db, async (tx) => {
      const fresh = await tx.get(docSnap.ref);
      if (!fresh.exists()) return;
      tx.set(docSnap.ref, {
        ...fresh.data(),
        get_it_guide_id: null,
        _revision: crypto.randomUUID(),
      });
    });
  }
  if (!linkedDocuments.empty) invalidate("collection:documents");

  await runTransaction(db, async (tx) => {
    const [snapshot, items, usages] = await Promise.all([
      tx.get(guideRef(slug)),
      guideIndex(tx),
      usageIndex(tx),
    ]);
    const stored = parseStoredGuide(snapshot.data());
    if (!stored) throw notFound();
    const guide = stored.guide;

    if (asResponse(stored).has_published) {
      const [bootstrap, ...publicRows] = await Promise.all([
        tx.get(bootstrapRef()),
        ...locales.map((locale) =>
          tx.get(catalogRef(publicId(guide.id, locale))),
        ),
      ]);
      const previous = publicRows.map((row) => row.data() ?? null);
      if (previous.some(Boolean)) {
        const data = bootstrap.data();
        if (data) {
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
    }
    if (!permanent) {
      tx.set(doc(db, "trash", trashId), {
        id: trashId,
        kind: "guide",
        title: guideSummary(guide).title,
        data: stored.raw,
        timestamp: now,
        deleted_by: actor.name,
      });
    }
    tx.delete(guideRef(slug));
    writeGuideIndexes(tx, items, usages, guide, now, true);
    await logActivityEntry(
      actor,
      {
        action: permanent ? "deleted" : "archived",
        entity_type: "guide",
        entity_id: guide.id,
        title: guideSummary(guide).title,
        detail: guide.slug,
      },
      now,
      tx,
    );
  });
  invalidate(
    "meta:guide_index",
    "meta:usage_counts",
    "guide:" + slug,
    "trash:list",
  );
  return permanent
    ? { ok: true, permanently_deleted: slug }
    : { ok: true, trashed_as: trashId };
}

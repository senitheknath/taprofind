import {
  doc,
  getDoc,
  runTransaction,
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
} from "../firebase";
import {
  asGuideResponse as asResponse,
  bootstrapRef,
  catalogRef,
  detailRef,
  guideNotFound as notFound,
  guideRef,
  locales,
  parseStoredGuide,
  publicId,
  publicMediaRef,
  writeGuide,
} from "./guideShared";
import {
  deleteGuide,
  unlinkAssetFromGuidesWith,
  unlinkRecordFromGuidesWith,
} from "./guideUnlink";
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

export { deleteGuide };

type GuideChange = {
  expectedRevision?: string;
  force?: boolean;
  silent?: boolean;
};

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

export async function createGuide(input: Guide) {
  const actor = await firebaseActor();
  const guide = GuideSchema.parse(input);
  const now = new Date().toISOString();
  const revision = crypto.randomUUID();
  guide.lifecycle = {
    ...guide.lifecycle,
    status: "draft",
    created_by: actor.name,
    creator_uid: actor.uid,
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
      creator_uid: previous.creator_uid,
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

export function unlinkRecordFromGuides(
  kind: "agencies" | "contacts" | "documents" | "sources",
  id: string,
  linkedGuides: GuideUsage[],
): Promise<void> {
  return unlinkRecordFromGuidesWith(kind, id, linkedGuides, publishGuide);
}

export function unlinkAssetFromGuides(
  asset: string,
  linkedGuides: GuideUsage[],
): Promise<void> {
  return unlinkAssetFromGuidesWith(asset, linkedGuides, publishGuide);
}

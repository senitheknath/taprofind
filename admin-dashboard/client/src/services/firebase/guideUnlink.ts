import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  where,
} from "firebase/firestore";
import type { Guide } from "@shared/index";
import { publicationBootstrap } from "@publication";
import type { GuideUsage } from "../api";
import { db, firebaseActor, requireSuperAdmin } from "../firebase";
import {
  asGuideResponse,
  bootstrapRef,
  catalogRef,
  detailRef,
  guideNotFound,
  guideRef,
  locales,
  parseStoredGuide,
  publicId,
  writeGuide,
} from "./guideShared";
import {
  guideIndex,
  guideSummary,
  invalidate,
  logActivityEntry,
  usageIndex,
  writeGuideIndexes,
} from "./metadata";

type RepublishFn = (
  idOrSlug: string,
  options?: { skipActivity?: boolean },
) => Promise<unknown>;

/**
 * Unlinks a deleted shared record (agency, contact, document, source) from guides,
 * and attempts to republish any affected published guides so live content stays clean.
 */
export async function unlinkRecordFromGuidesWith(
  kind: "agencies" | "contacts" | "documents" | "sources",
  id: string,
  linkedGuides: GuideUsage[],
  republish: RepublishFn,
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
      await republish(ref.slug, { skipActivity: true }).catch(() => undefined);
    }
  }
}

/**
 * Unlinks a deleted media asset from all guides that reference it.
 */
export async function unlinkAssetFromGuidesWith(
  asset: string,
  linkedGuides: GuideUsage[],
  republish: RepublishFn,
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
      await republish(ref.slug, { skipActivity: true }).catch(() => undefined);
    }
  }
}

export async function deleteGuide(slug: string, permanent = false) {
  const actor = await firebaseActor();
  requireSuperAdmin(actor);
  const now = new Date().toISOString();
  const trashId = "guide_" + crypto.randomUUID();
  const current = parseStoredGuide((await getDoc(guideRef(slug))).data());
  if (!current) throw guideNotFound();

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
    if (!stored) throw guideNotFound();
    const guide = stored.guide;

    if (asGuideResponse(stored).has_published) {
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

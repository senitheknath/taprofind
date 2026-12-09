import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  type DocumentData,
} from "firebase/firestore";
import { GuideSchema } from "@shared/index";
import { ApiError, type TrashItemRecord } from "../api";
import { db, firebaseActor, requireSuperAdmin } from "../firebase";
import {
  cached,
  guideIndex,
  guideSummary,
  invalidate,
  logActivityEntry,
  mediaIndex,
  metaRef,
  usageIndex,
  writeGuideIndexes,
  type StoredMedia,
} from "./metadata";

function extractTitle(kind: string, data: DocumentData | undefined): string {
  if (!data) return "Untitled";
  if (kind === "guide") {
    return (
      data.locales?.["en-LK"]?.title ||
      data.service_name ||
      data.slug ||
      "Untitled guide"
    );
  }
  if (kind === "contacts") return data.label?.en || data.value || data.id;
  if (kind === "agencies" || kind === "documents")
    return data.name?.en || data.id;
  if (kind === "sources") return data.title || data.id;
  if (kind === "media") return data.filename || data.asset || "Image";
  return data.id || "Item";
}

export async function listTrash(): Promise<{ items: TrashItemRecord[] }> {
  const actor = await firebaseActor();
  requireSuperAdmin(actor);
  const items = await cached(
    "trash:list",
    async () => {
      const snap = await getDocs(
        query(
          collection(db, "trash"),
          orderBy("timestamp", "desc"),
          limit(50),
        ),
      );
      return snap.docs.map((row): TrashItemRecord => {
        const d = row.data();
        const kind = (typeof d.kind === "string"
          ? d.kind
          : "guide") as TrashItemRecord["kind"];
        return {
          id: row.id,
          kind,
          title:
            typeof d.title === "string" && d.title
              ? d.title
              : extractTitle(kind, d.data),
          timestamp: typeof d.timestamp === "string" ? d.timestamp : "",
          deleted_by: typeof d.deleted_by === "string" ? d.deleted_by : "",
        };
      });
    },
    30_000,
  );
  return { items };
}

export async function restoreTrashItem(trashId: string): Promise<{ ok: boolean }> {
  const actor = await firebaseActor();
  requireSuperAdmin(actor);
  const trashRef = doc(db, "trash", trashId);
  const now = new Date().toISOString();

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(trashRef);
    if (!snap.exists()) {
      throw new ApiError(404, "NOT_FOUND", "Trash item not found.");
    }
    const raw = snap.data();
    const kind = String(raw.kind || "");
    const payload = raw.data as DocumentData | undefined;
    if (!payload) {
      throw new ApiError(400, "INVALID_TRASH_DATA", "Trash data is incomplete.");
    }

    if (kind === "guide") {
      const guide = GuideSchema.parse(payload);
      // Restored guides return as draft so an admin can verify before re-publishing
      guide.lifecycle = {
        ...guide.lifecycle,
        status: "draft",
        updated_at: now,
        updated_by: actor.name,
      };
      const [items, usages, existingGuide] = await Promise.all([
        guideIndex(tx),
        usageIndex(tx),
        tx.get(doc(db, "guides", guide.slug)),
      ]);
      if (existingGuide.exists()) {
        throw new ApiError(
          409,
          "SLUG_EXISTS",
          `A guide with slug "${guide.slug}" already exists.`,
        );
      }
      tx.set(doc(db, "guides", guide.slug), {
        ...guide,
        lifecycle: { ...guide.lifecycle, version: Number(payload.lifecycle?.version) || 1 },
        _revision: crypto.randomUUID(),
      });
      writeGuideIndexes(tx, items, usages, guide, now);
      tx.delete(trashRef);
      await logActivityEntry(
        actor,
        {
          action: "restored",
          entity_type: "guide",
          entity_id: guide.id,
          title: guideSummary(guide).title,
          detail: guide.slug,
        },
        now,
        tx,
      );
      return;
    }

    if (kind === "media") {
      const media = payload as StoredMedia;
      const items = await mediaIndex(tx);
      tx.set(doc(db, "media", media.filename), media);
      tx.set(metaRef("media_index"), {
        items: {
          ...items,
          [media.filename]: {
            filename: media.filename,
            asset: media.asset,
            url: "",
            mime: media.mime,
            size: media.size,
            updated_at: media.updated_at,
          },
        },
        updated_at: now,
      });
      tx.delete(trashRef);
      await logActivityEntry(
        actor,
        {
          action: "restored",
          entity_type: "media",
          entity_id: media.filename,
          title: media.filename,
          detail: media.asset,
        },
        now,
        tx,
      );
      return;
    }

    if (
      kind === "contacts" ||
      kind === "agencies" ||
      kind === "documents" ||
      kind === "sources"
    ) {
      const recordId = String(payload.id || "");
      if (!recordId) {
        throw new ApiError(400, "INVALID_TRASH_DATA", "Record ID is missing.");
      }
      tx.set(doc(db, kind, recordId), {
        ...payload,
        _revision: crypto.randomUUID(),
      });
      tx.delete(trashRef);
      const entityType =
        kind === "contacts"
          ? "contact"
          : kind === "agencies"
            ? "agency"
            : kind === "documents"
              ? "document"
              : "source";
      await logActivityEntry(
        actor,
        {
          action: "restored",
          entity_type: entityType,
          entity_id: recordId,
          title: extractTitle(kind, payload),
          detail: `${kind}/${recordId}`,
        },
        now,
        tx,
      );
      return;
    }

    throw new ApiError(400, "UNSUPPORTED_TRASH_KIND", "Unsupported trash item.");
  });

  invalidate();
  return { ok: true };
}

export async function permanentlyDeleteTrashItem(
  trashId: string,
): Promise<{ ok: boolean }> {
  const actor = await firebaseActor();
  requireSuperAdmin(actor);
  const trashRef = doc(db, "trash", trashId);
  const snap = await getDoc(trashRef);
  if (!snap.exists()) {
    throw new ApiError(404, "NOT_FOUND", "Trash item not found.");
  }
  const raw = snap.data();
  await deleteDoc(trashRef);
  await logActivityEntry(actor, {
    action: "deleted",
    entity_type:
      raw.kind === "guide"
        ? "guide"
        : raw.kind === "media"
          ? "media"
          : raw.kind === "contacts"
            ? "contact"
            : raw.kind === "agencies"
              ? "agency"
              : raw.kind === "documents"
                ? "document"
                : "source",
    entity_id: trashId,
    title: extractTitle(String(raw.kind || ""), raw.data),
    detail: "Permanently removed from trash",
  });
  invalidate("trash:list");
  return { ok: true };
}

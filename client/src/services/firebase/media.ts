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
} from "firebase/firestore";
import { createId } from "@shared/index";
import { compressImageFile } from "@/utils/imageCompress";
import { ApiError } from "../api";
import { db, firebaseActor, requireAdmin, requireSuperAdmin } from "../firebase";
import {
  cached,
  invalidate,
  logActivityEntry,
  mediaIndex,
  metaRef,
  usedBy,
  usageIndex,
  type StoredMedia,
} from "./metadata";

export async function listMedia() {
  const [docs, usage] = await Promise.all([
    cached("collection:media", async () => {
      const snap = await getDocs(
        query(
          collection(db, "media"),
          orderBy("updated_at", "desc"),
          limit(100),
        ),
      );
      if (!snap.empty) {
        return snap.docs.map((row) => row.data() as StoredMedia);
      }
      const legacy = await mediaIndex();
      return Object.values(legacy).filter((item) => item?.url);
    }),
    usageIndex(),
  ]);

  const items = docs
    .filter((item) => item?.url)
    .map((item) => {
      const guides = usedBy(usage, "media", item.asset);
      return { ...item, used_in_count: guides.length, used_in_guides: guides };
    })
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  return { items };
}

export async function uploadMedia(file: File) {
  const actor = await firebaseActor();
  requireAdmin(actor);
  const compressed = await compressImageFile(file);
  const now = new Date().toISOString();
  const ext = compressed.mime === "image/webp" ? ".webp" : ".jpg";
  const filename = `${createId("media")}${ext}`;
  const asset = `media/${filename}`;

  const fullRecord: StoredMedia = {
    filename,
    asset,
    url: compressed.dataUrl,
    mime: compressed.mime,
    size: compressed.size,
    updated_at: now,
  };
  // Store lightweight metadata only in meta/media_index (no base64) so it stays tiny.
  const indexRecord = {
    filename,
    asset,
    url: "",
    mime: compressed.mime,
    size: compressed.size,
    updated_at: now,
  };

  await runTransaction(db, async (tx) => {
    const items = await mediaIndex(tx);
    tx.set(doc(db, "media", filename), fullRecord);
    tx.set(metaRef("media_index"), {
      items: { ...items, [filename]: indexRecord },
      updated_at: now,
    });
    await logActivityEntry(
      actor,
      {
        action: "uploaded",
        entity_type: "media",
        entity_id: filename,
        title: file.name || filename,
        detail: `${asset} (${Math.max(1, Math.round(compressed.size / 1024))} KB)`,
      },
      now,
      tx,
    );
  });

  invalidate("collection:media", "meta:media_index", "media:" + filename);
  return {
    filename,
    asset,
    url: compressed.dataUrl,
    size: compressed.size,
    mime: compressed.mime,
  };
}

export async function mediaUrl(asset: string): Promise<string> {
  const filename = asset.replace(/^media\//, "");
  if (!filename) return "";
  return cached(
    "media:" + filename,
    async () => {
      const snap = await getDoc(doc(db, "media", filename));
      const data = snap.data() as StoredMedia | undefined;
      if (data?.url) return data.url;
      const legacy = await mediaIndex();
      return (
        Object.values(legacy).find((item) => item.asset === asset)?.url ?? ""
      );
    },
    300_000,
  );
}

export async function deleteMedia(filename: string, permanent = false) {
  const actor = await firebaseActor();
  requireSuperAdmin(actor);
  const now = new Date().toISOString();
  const trashId = "media_" + crypto.randomUUID();
  const asset = `media/${filename}`;

  const snap = await getDoc(doc(db, "media", filename));
  const legacyItems = snap.exists() ? null : await mediaIndex();
  const existing = (snap.data() as StoredMedia | undefined) ?? legacyItems?.[filename];
  if (!existing) throw new ApiError(404, "NOT_FOUND", "Image not found.");

  // Automatically unlink from any referencing guides so Super Admin isn't blocked.
  const usage = await usageIndex();
  const linkedGuides = usedBy(usage, "media", asset);
  if (linkedGuides.length > 0) {
    const { unlinkAssetFromGuides } = await import("./guides");
    await unlinkAssetFromGuides(asset, linkedGuides);
  }

  await runTransaction(db, async (tx) => {
    const items = await mediaIndex(tx);
    const nextItems = { ...items };
    delete nextItems[filename];
    if (!permanent) {
      tx.set(doc(db, "trash", trashId), {
        id: trashId,
        kind: "media",
        title: existing.filename,
        data: existing,
        timestamp: now,
        deleted_by: actor.name,
      });
    }
    tx.delete(doc(db, "media", filename));
    tx.set(metaRef("media_index"), { items: nextItems, updated_at: now });
    await logActivityEntry(
      actor,
      {
        action: permanent ? "deleted" : "archived",
        entity_type: "media",
        entity_id: filename,
        title: filename,
        detail: asset,
      },
      now,
      tx,
    );
  });

  // Also retire any publicMedia mirror if present.
  await deleteDoc(doc(db, "publicMedia", filename)).catch(() => undefined);

  invalidate(
    "collection:media",
    "meta:media_index",
    "media:" + filename,
    "trash:list",
  );
  return permanent
    ? { ok: true, permanently_deleted: filename }
    : { ok: true, trashed_as: trashId };
}

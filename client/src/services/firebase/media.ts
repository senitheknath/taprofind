import { doc, runTransaction } from "firebase/firestore";
import { createId } from "@shared/index";
import { ApiError } from "../api";
import { db, firebaseActor } from "../firebase";
import {
  activity,
  invalidate,
  mediaIndex,
  metaRef,
  usedBy,
  usageIndex,
  writeActivity,
} from "./metadata";

export async function listMedia() {
  const [media, usage] = await Promise.all([mediaIndex(), usageIndex()]);
  const items = Object.values(media)
    .filter((item) => item?.url)
    .map((item) => {
      const guides = usedBy(usage, "media", item.asset);
      return { ...item, used_in_count: guides.length, used_in_guides: guides };
    })
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  return { items };
}

function reviewedImageUrl(input: string): string {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new ApiError(
      400,
      "INVALID_IMAGE_URL",
      "Enter a valid HTTPS image URL.",
    );
  }
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.href.length > 2048
  ) {
    throw new ApiError(
      400,
      "INVALID_IMAGE_URL",
      "Enter a public HTTPS image URL without credentials.",
    );
  }
  return url.href;
}

export async function registerImageUrl(input: string) {
  const actor = await firebaseActor();
  const url = reviewedImageUrl(input);
  const now = new Date().toISOString();
  const filename = createId("media");
  const candidate = {
    filename,
    asset: "media/" + filename,
    url,
    size: 0,
    updated_at: now,
  };
  const result = await runTransaction(db, async (tx) => {
    const [items, entries] = await Promise.all([mediaIndex(tx), activity(tx)]);
    const existing = Object.values(items).find((item) => item.url === url);
    if (existing) return existing;
    tx.set(doc(db, "media", filename), candidate);
    tx.set(metaRef("media_index"), {
      items: { ...items, [filename]: candidate },
      updated_at: now,
    });
    writeActivity(
      tx,
      entries,
      actor,
      {
        action: "uploaded",
        entity_type: "media",
        entity_id: filename,
        title: filename,
        detail: candidate.asset,
      },
      now,
    );
    return candidate;
  });
  invalidate("meta:media_index", "meta:activity");
  return result;
}

export async function mediaUrl(asset: string) {
  const items = await mediaIndex();
  return Object.values(items).find((item) => item.asset === asset)?.url ?? "";
}

export async function deleteMedia(filename: string, permanent = false) {
  const actor = await firebaseActor();
  const now = new Date().toISOString();
  const trashId = "media_" + crypto.randomUUID();
  await runTransaction(db, async (tx) => {
    const [items, usage, entries] = await Promise.all([
      mediaIndex(tx),
      usageIndex(tx),
      activity(tx),
    ]);
    const item = items[filename];
    if (!item) throw new ApiError(404, "NOT_FOUND", "Image not found.");
    if (usedBy(usage, "media", item.asset).length) {
      throw new ApiError(
        409,
        "ITEM_IN_USE",
        "Remove the image from its guides before deleting.",
      );
    }
    delete items[filename];
    if (!permanent)
      tx.set(doc(db, "trash", trashId), {
        kind: "media",
        data: item,
        timestamp: now,
        deleted_by: actor.name,
      });
    tx.delete(doc(db, "media", filename));
    tx.set(metaRef("media_index"), { items, updated_at: now });
    writeActivity(
      tx,
      entries,
      actor,
      {
        action: permanent ? "deleted" : "archived",
        entity_type: "media",
        entity_id: filename,
        title: filename,
        detail: item.asset,
      },
      now,
    );
  });
  invalidate("meta:media_index", "meta:activity");
  return permanent
    ? { ok: true, permanently_deleted: filename }
    : { ok: true, trashed_as: trashId };
}

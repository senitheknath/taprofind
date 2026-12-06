import {
  doc,
  getDoc,
  type DocumentData,
  type Transaction,
} from "firebase/firestore";
import {
  GuideCategorySchema,
  LifecycleStatusSchema,
  type Guide,
  type GuideIndexItem,
} from "@shared/index";
import type { ActivityLogEntry, ActorIdentity, GuideUsage } from "../api";
import { db, firebaseUser } from "../firebase";

export type SharedCollection =
  "agencies" | "contacts" | "documents" | "sources" | "media";

export type UsageRecord = GuideUsage &
  Record<SharedCollection, string[]> & { related_guides?: string[] };
export type UsageIndex = Record<string, UsageRecord>;
export interface StoredMedia {
  filename: string;
  asset: string;
  url: string;
  size: number;
  updated_at: string;
}

const cache = new Map<string, { expires: number; value: Promise<unknown> }>();
let cacheUser: string | undefined;

export async function cached<T>(
  key: string,
  read: () => Promise<T>,
): Promise<T> {
  const { uid } = await firebaseUser();
  if (cacheUser !== uid) {
    cache.clear();
    cacheUser = uid;
  }
  const previous = cache.get(key);
  if (previous && previous.expires > Date.now())
    return previous.value as Promise<T>;

  const value = read().catch((error) => {
    if (cache.get(key)?.value === value) cache.delete(key);
    throw error;
  });
  cache.set(key, { expires: Date.now() + 30_000, value });
  return value;
}

export function invalidate(...keys: string[]) {
  if (keys.length === 0) cache.clear();
  else keys.forEach((key) => cache.delete(key));
}

export const metaRef = (id: string) => doc(db, "meta", id);

async function read(
  id: string,
  tx?: Transaction,
): Promise<DocumentData | undefined> {
  if (tx) return (await tx.get(metaRef(id))).data();
  return cached("meta:" + id, async () => (await getDoc(metaRef(id))).data());
}

export async function guideIndex(tx?: Transaction): Promise<GuideIndexItem[]> {
  const meta = await read("guide_index", tx);
  const items: unknown = meta?.items;
  if (!Array.isArray(items)) return [];
  return items.filter(
    (row): row is GuideIndexItem =>
      row &&
      typeof row.id === "string" &&
      typeof row.slug === "string" &&
      typeof row.title === "string" &&
      typeof row.updated_at === "string" &&
      GuideCategorySchema.safeParse(row.category).success &&
      LifecycleStatusSchema.safeParse(row.status).success,
  );
}

export async function usageIndex(tx?: Transaction): Promise<UsageIndex> {
  const meta = await read("usage_counts", tx);
  return (meta?.guides ?? {}) as UsageIndex;
}

export async function mediaIndex(
  tx?: Transaction,
): Promise<Record<string, StoredMedia>> {
  const meta = await read("media_index", tx);
  return (meta?.items ?? {}) as Record<string, StoredMedia>;
}

export async function activity(tx?: Transaction): Promise<ActivityLogEntry[]> {
  const meta = await read("activity", tx);
  return Array.isArray(meta?.entries)
    ? (meta.entries as ActivityLogEntry[])
    : [];
}

export function guideSummary(guide: Guide): GuideIndexItem {
  return {
    id: guide.id,
    slug: guide.slug,
    title: guide.locales["en-LK"].title || guide.service_name || guide.slug,
    status: guide.lifecycle.status,
    category: guide.category,
    type: guide.type,
    service_name: guide.service_name,
    updated_at: guide.lifecycle.updated_at || guide.lifecycle.created_at,
    search_fields: [
      ...new Set(
        Object.values(guide.locales).flatMap((locale) => [
          locale.title.slice(0, 200),
          ...locale.search_terms.slice(0, 4).map((term) => term.slice(0, 80)),
        ]),
      ),
    ].filter(Boolean),
    locale_statuses: {
      "en-LK": guide.locales["en-LK"].status,
      "si-LK": guide.locales["si-LK"].status,
      "ta-LK": guide.locales["ta-LK"].status,
    },
  };
}

export function guideUsage(guide: Guide): UsageRecord {
  const { id, slug, title, status } = guideSummary(guide);
  return {
    id,
    slug,
    title,
    status,
    agencies: [...new Set(guide.agency_ids)],
    contacts: [
      ...new Set([
        ...(guide.contact_ids ?? []),
        ...guide.steps.flatMap((step) => step.contact_ids),
      ]),
    ],
    documents: [...new Set(guide.documents.map((item) => item.document_id))],
    sources: [...new Set(guide.sources)],
    related_guides: [...new Set(guide.related.map((item) => item.guide_id))],
    media: [
      ...new Set([
        ...(guide.media ?? []).map((item) => item.asset),
        ...guide.steps.flatMap((step) => step.media.map((item) => item.asset)),
      ]),
    ],
  };
}

export function usedBy(
  index: UsageIndex,
  collection: SharedCollection,
  id: string,
) {
  return Object.values(index)
    .filter((entry) => entry[collection]?.includes(id))
    .map(({ id, slug, title, status }) => ({ id, slug, title, status }));
}

export function writeGuideIndexes(
  tx: Transaction,
  items: GuideIndexItem[],
  usage: UsageIndex,
  guide: Guide,
  now: string,
  remove = false,
) {
  const others = items.filter((item) => item.id !== guide.id);
  if (remove) delete usage[guide.id];
  else usage[guide.id] = guideUsage(guide);
  tx.set(metaRef("guide_index"), {
    items: remove ? others : [guideSummary(guide), ...others],
    updated_at: now,
  });
  tx.set(metaRef("usage_counts"), { guides: usage, updated_at: now });
}

export function writeActivity(
  tx: Transaction,
  entries: ActivityLogEntry[],
  actor: ActorIdentity,
  item: Pick<
    ActivityLogEntry,
    "action" | "entity_type" | "entity_id" | "title" | "detail"
  >,
  now: string,
) {
  tx.set(metaRef("activity"), {
    entries: [
      {
        ...item,
        id: crypto.randomUUID(),
        uploaded_by: actor.name,
        role: actor.role,
        timestamp: now,
      },
      ...entries,
    ].slice(0, 500),
    updated_at: now,
  });
}

import {
  collection,
  doc,
  documentId,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  startAfter,
  where,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import {
  AgencySchema,
  ContactSchema,
  DocumentSchema,
  SourceSchema,
  createId,
} from "@shared/index";
import type { z } from "zod";
import { ApiError } from "../api";
import {
  db,
  firebaseActor,
  requireAdmin,
  requireSuperAdmin,
} from "../firebase";
import {
  cached,
  invalidate,
  logActivityEntry,
  usedBy,
  usageIndex,
} from "./metadata";

const records = {
  contacts: {
    schema: ContactSchema,
    entity_type: "contact",
    title: (item: z.infer<typeof ContactSchema>) => item.label.en,
  },
  agencies: {
    schema: AgencySchema,
    entity_type: "agency",
    title: (item: z.infer<typeof AgencySchema>) => item.name.en,
  },
  documents: {
    schema: DocumentSchema,
    entity_type: "document",
    title: (item: z.infer<typeof DocumentSchema>) => item.name.en,
  },
  sources: {
    schema: SourceSchema,
    entity_type: "source",
    title: (item: z.infer<typeof SourceSchema>) => item.title,
  },
} as const;
type Collection = keyof typeof records;
type RecordItem<K extends Collection> = z.infer<(typeof records)[K]["schema"]>;

function parseRecord<K extends Collection>(
  kind: K,
  data: unknown,
): RecordItem<K> {
  const parsed = records[kind].schema.safeParse(data);
  if (!parsed.success)
    throw new ApiError(400, "VALIDATION_ERROR", parsed.error.issues[0].message);
  return parsed.data as RecordItem<K>;
}

function titleOf<K extends Collection>(kind: K, item: RecordItem<K>): string {
  return (records[kind].title as (item: RecordItem<K>) => string)(item);
}

const bootstrapRef = () => doc(db, "publicConfig", "bootstrap");

function isCitizenDirectoryCollection(kind: Collection): boolean {
  return kind === "agencies" || kind === "contacts";
}

function buildDirectoryBootstrapBump(
  raw: Record<string, unknown> | undefined,
  contentVersion: string,
  updatedAt: string,
) {
  if (!raw || raw.schemaVersion !== 1 || !Array.isArray(raw.categories)) {
    return null;
  }
  if (raw.contentVersion === contentVersion) return null;
  return {
    schemaVersion: 1,
    contentVersion,
    updatedAt,
    categories: raw.categories,
    lifeEvents: raw.lifeEvents,
    emergencyNumbers: raw.emergencyNumbers,
    suggestedSearches: raw.suggestedSearches,
  };
}

async function readAll<K extends Collection>(kind: K) {
  return cached("collection:" + kind, async () => {
    const reference = collection(db, kind);
    const rows: Array<{ item: RecordItem<K>; revision: string }> = [];
    let cursor: QueryDocumentSnapshot | undefined;
    do {
      const page = await getDocs(
        query(
          reference,
          orderBy(documentId()),
          ...(cursor ? [startAfter(cursor)] : []),
          limit(100),
        ),
      );
      for (const snapshot of page.docs) {
        const data = snapshot.data();
        rows.push({
          item: parseRecord(kind, data),
          revision:
            typeof data._revision === "string" ? data._revision : "initial",
        });
      }
      cursor = page.docs.length === 100 ? page.docs.at(-1) : undefined;
    } while (cursor);
    return rows;
  });
}

export async function listRecords<K extends Collection>(kind: K) {
  const [rows, usage] = await Promise.all([readAll(kind), usageIndex()]);
  return {
    items: rows.map(({ item, revision }) => {
      const guides = usedBy(usage, kind, item.id);
      return {
        ...item,
        revision,
        used_in_count: guides.length,
        used_in_guides: guides,
      };
    }),
  };
}

export async function saveRecord<K extends Collection>(
  kind: K,
  input: Partial<RecordItem<K>>,
  id?: string,
) {
  const actor = await firebaseActor();
  requireAdmin(actor);
  const item = parseRecord(kind, {
    ...input,
    id: id ?? input.id ?? createId(records[kind].entity_type),
  });
  const path = doc(db, kind, item.id);
  const revision = crypto.randomUUID();
  const now = new Date().toISOString();
  await runTransaction(db, async (tx) => {
    const [snapshot, bootstrapSnap] = await Promise.all([
      tx.get(path),
      isCitizenDirectoryCollection(kind) ? tx.get(bootstrapRef()) : Promise.resolve(null),
    ]);
    if (id && !snapshot.exists())
      throw new ApiError(404, "NOT_FOUND", "Record not found.");
    if (!id && snapshot.exists())
      throw new ApiError(409, "ID_EXISTS", "That record already exists.");
    tx.set(path, { ...snapshot.data(), ...item, _revision: revision });
    const nextBootstrap = buildDirectoryBootstrapBump(
      bootstrapSnap?.exists() ? (bootstrapSnap.data() as Record<string, unknown>) : undefined,
      revision,
      now,
    );
    if (nextBootstrap) {
      tx.set(bootstrapRef(), nextBootstrap);
    }
    await logActivityEntry(
      actor,
      {
        action: id ? "updated" : "created",
        entity_type: records[kind].entity_type,
        entity_id: item.id,
        title: titleOf(kind, item),
        detail: kind + "/" + item.id,
      },
      now,
      tx,
    );
  });
  invalidate("collection:" + kind);

  // Problem 1A Fix: Automatically republish any live published guides referencing this updated record
  // so citizens immediately see updated phone numbers, addresses, agencies, documents, or sources.
  let syncedGuides = 0;
  const syncWarnings: string[] = [];
  if (id) {
    const usage = await usageIndex();
    const publishedGuides = usedBy(usage, kind, item.id).filter(
      (g) => g.status === "published",
    );
    if (publishedGuides.length > 0) {
      const { publishGuide } = await import("./guides");
      for (const guide of publishedGuides) {
        try {
          await publishGuide(guide.slug, { skipActivity: true });
          syncedGuides += 1;
        } catch (err) {
          syncWarnings.push(
            `${guide.title}: ${err instanceof Error ? err.message : "could not sync"}`,
          );
        }
      }
    }
  }

  return {
    item,
    revision,
    synced_guides: syncedGuides,
    ...(syncWarnings.length > 0 ? { sync_warnings: syncWarnings } : {}),
  };
}

export async function deleteRecord(
  kind: Collection,
  id: string,
  permanent = false,
) {
  const actor = await firebaseActor();
  requireSuperAdmin(actor);
  const path = doc(db, kind, id);
  const now = new Date().toISOString();
  const trashId = kind + "_" + crypto.randomUUID();

  // Automatically clear agency_id on contacts when Super Admin deletes an agency.
  if (kind === "agencies") {
    const linkedContacts = await getDocs(
      query(collection(db, "contacts"), where("agency_id", "==", id)),
    );
    for (const contactDoc of linkedContacts.docs) {
      await runTransaction(db, async (tx) => {
        const fresh = await tx.get(contactDoc.ref);
        if (!fresh.exists()) return;
        tx.set(contactDoc.ref, {
          ...fresh.data(),
          agency_id: null,
          _revision: crypto.randomUUID(),
        });
      });
    }
    if (!linkedContacts.empty) invalidate("collection:contacts");
  }

  // Automatically unlink from any referencing guides so Super Admin isn't blocked.
  const usage = await usageIndex();
  const linkedGuides = usedBy(usage, kind, id);
  if (linkedGuides.length > 0) {
    const { unlinkRecordFromGuides } = await import("./guides");
    await unlinkRecordFromGuides(kind, id, linkedGuides);
  }

  await runTransaction(db, async (tx) => {
    const [snapshot, bootstrapSnap] = await Promise.all([
      tx.get(path),
      isCitizenDirectoryCollection(kind) ? tx.get(bootstrapRef()) : Promise.resolve(null),
    ]);
    if (!snapshot.exists())
      throw new ApiError(404, "NOT_FOUND", "Record not found.");
    const item = parseRecord(kind, snapshot.data());
    if (!permanent) {
      tx.set(doc(db, "trash", trashId), {
        id: trashId,
        kind,
        title: titleOf(kind, item),
        data: snapshot.data(),
        timestamp: now,
        deleted_by: actor.name,
      });
    }
    tx.delete(path);
    const nextBootstrap = buildDirectoryBootstrapBump(
      bootstrapSnap?.exists() ? (bootstrapSnap.data() as Record<string, unknown>) : undefined,
      crypto.randomUUID(),
      now,
    );
    if (nextBootstrap) {
      tx.set(bootstrapRef(), nextBootstrap);
    }
    await logActivityEntry(
      actor,
      {
        action: permanent ? "deleted" : "archived",
        entity_type: records[kind].entity_type,
        entity_id: item.id,
        title: titleOf(kind, item),
        detail: kind + "/" + item.id,
      },
      now,
      tx,
    );
  });
  invalidate("collection:" + kind, "trash:list");
  return permanent
    ? { ok: true, permanently_deleted: id }
    : { ok: true, trashed_as: trashId };
}

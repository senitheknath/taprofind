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
import { db, firebaseActor } from "../firebase";
import {
  activity,
  cached,
  invalidate,
  usedBy,
  usageIndex,
  writeActivity,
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
  const [records, usage] = await Promise.all([readAll(kind), usageIndex()]);
  return {
    items: records.map(({ item, revision }) => {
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
  const item = parseRecord(kind, {
    ...input,
    id: id ?? input.id ?? createId(records[kind].entity_type),
  });
  const path = doc(db, kind, item.id);
  const revision = crypto.randomUUID();
  const now = new Date().toISOString();
  await runTransaction(db, async (tx) => {
    const [snapshot, entries] = await Promise.all([tx.get(path), activity(tx)]);
    if (id && !snapshot.exists())
      throw new ApiError(404, "NOT_FOUND", "Record not found.");
    if (!id && snapshot.exists())
      throw new ApiError(409, "ID_EXISTS", "That record already exists.");
    tx.set(path, { ...snapshot.data(), ...item, _revision: revision });
    writeActivity(
      tx,
      entries,
      actor,
      {
        action: id ? "updated" : "created",
        entity_type: records[kind].entity_type,
        entity_id: item.id,
        title: titleOf(kind, item),
        detail: kind + "/" + item.id,
      },
      now,
    );
  });
  invalidate("collection:" + kind, "meta:activity");
  return { item, revision };
}

export async function deleteRecord(
  kind: Collection,
  id: string,
  permanent = false,
) {
  const actor = await firebaseActor();
  const path = doc(db, kind, id);
  const now = new Date().toISOString();
  const trashId = kind + "_" + crypto.randomUUID();
  if (kind === "agencies") {
    const contacts = await getDocs(
      query(collection(db, "contacts"), where("agency_id", "==", id), limit(1)),
    );
    if (!contacts.empty) {
      throw new ApiError(
        409,
        "ITEM_IN_USE",
        "Reassign the contacts for this agency before deleting it.",
      );
    }
  }
  await runTransaction(db, async (tx) => {
    const [snapshot, usage, entries] = await Promise.all([
      tx.get(path),
      usageIndex(tx),
      activity(tx),
    ]);
    if (!snapshot.exists())
      throw new ApiError(404, "NOT_FOUND", "Record not found.");
    if (usedBy(usage, kind, id).length > 0) {
      throw new ApiError(
        409,
        "ITEM_IN_USE",
        "Remove this record from its guides or archive it before deleting.",
      );
    }
    const item = parseRecord(kind, snapshot.data());
    if (!permanent)
      tx.set(doc(db, "trash", trashId), {
        kind,
        data: snapshot.data(),
        timestamp: now,
        deleted_by: actor.name,
      });
    tx.delete(path);
    writeActivity(
      tx,
      entries,
      actor,
      {
        action: permanent ? "deleted" : "archived",
        entity_type: records[kind].entity_type,
        entity_id: item.id,
        title: titleOf(kind, item),
        detail: kind + "/" + item.id,
      },
      now,
    );
  });
  invalidate("collection:" + kind, "meta:activity");
  return permanent
    ? { ok: true, permanently_deleted: id }
    : { ok: true, trashed_as: trashId };
}

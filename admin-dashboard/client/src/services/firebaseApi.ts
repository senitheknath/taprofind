import { fuzzyMatchScore } from "@shared/index";
import { type AdminApi, type ReportsResponse } from "./api";
import { firebaseActor, firebaseLogin, firebaseLogout } from "./firebase";
import {
  approveGuide,
  createGuide,
  deleteGuide,
  getGuide,
  listGuides,
  listReviewGuides,
  publishGuide,
  updateGuide,
} from "./firebase/guides";
import { deleteMedia, listMedia, uploadMedia } from "./firebase/media";
import {
  activity,
  guideIndex,
  invalidate,
  usedBy,
  usageIndex,
} from "./firebase/metadata";
import { deleteRecord, listRecords, saveRecord } from "./firebase/records";
import {
  listTrash,
  permanentlyDeleteTrashItem,
  restoreTrashItem,
} from "./firebase/trash";
import {
  createStaffUser,
  listStaffUsers,
  sendStaffPasswordReset,
  updateStaffUser,
} from "./firebase/users";

export { mapFirebaseError } from "./firebase";

function findMatches<T>(
  items: T[],
  term: string,
  fields: (item: T) => string[],
) {
  return items
    .map((item) => ({ ...item, score: fuzzyMatchScore(term, fields(item)) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 20);
}

async function search(term: string, signal?: AbortSignal) {
  signal?.throwIfAborted();
  const [guides, contacts, agencies, documents, sources] = await Promise.all([
    guideIndex(),
    listRecords("contacts"),
    listRecords("agencies"),
    listRecords("documents"),
    listRecords("sources"),
  ]);
  signal?.throwIfAborted();
  return {
    query: term,
    results: {
      guides: findMatches(guides, term, (item) => [
        item.title,
        item.slug,
        item.service_name ?? "",
        ...(item.search_fields ?? []),
      ]),
      contacts: findMatches(contacts.items, term, (item) => [
        ...Object.values(item.label),
        item.value,
        ...Object.values(item.address),
      ]),
      agencies: findMatches(agencies.items, term, (item) => [
        ...Object.values(item.name),
        item.hotline,
        item.website,
      ]),
      documents: findMatches(documents.items, term, (item) => [
        ...Object.values(item.name),
        item.where_to_get.en,
        item.description.en,
      ]),
      sources: findMatches(sources.items, term, (item) => [
        item.title,
        item.url,
        item.type,
      ]),
    },
  };
}

async function health() {
  const [guides, contacts, agencies, documents, sources] = await Promise.all([
    guideIndex(),
    listRecords("contacts"),
    listRecords("agencies"),
    listRecords("documents"),
    listRecords("sources"),
  ]);
  return {
    ok: true,
    dataRoot: "",
    counts: {
      guides: guides.length,
      contacts: contacts.items.length,
      agencies: agencies.items.length,
      documents: documents.items.length,
      sources: sources.items.length,
    },
  };
}

async function listActivityEntries() {
  const entries = await activity(100);
  return { entries };
}

async function reports(): Promise<ReportsResponse> {
  const now = new Date().toISOString();
  const today = now.slice(0, 10);
  const day = 86_400_000;
  const daysAgo = (date: string) =>
    Math.floor((Date.parse(today) - Date.parse(date)) / day);
  const [
    items,
    usage,
    uploads_activity,
    contacts,
    agencies,
    documents,
    sources,
  ] = await Promise.all([
    guideIndex(),
    usageIndex(),
    activity(100),
    listRecords("contacts"),
    listRecords("agencies"),
    listRecords("documents"),
    listRecords("sources"),
  ]);
  return {
    generated_at: now,
    uploads_activity,
    missing_translations: items.flatMap((item) => {
      const si_status = item.locale_statuses?.["si-LK"] ?? "missing";
      const ta_status = item.locale_statuses?.["ta-LK"] ?? "missing";
      return si_status === "missing" || ta_status === "missing"
        ? [{ ...item, si_status, ta_status }]
        : [];
    }),
    stale_contacts: contacts.items.flatMap((item) => {
      const days = item.last_verified ? daysAgo(item.last_verified) : null;
      return item.status !== "archived" && (days === null || days > 180)
        ? [
            {
              id: item.id,
              label: item.label.en,
              type: item.type,
              value: item.value,
              last_verified: item.last_verified,
              days_since_verified: days,
            },
          ]
        : [];
    }),
    orphaned_items: {
      documents: documents.items
        .filter(
          (item) =>
            item.status !== "archived" &&
            !usedBy(usage, "documents", item.id).length,
        )
        .map((item) => ({ id: item.id, name: item.name.en })),
      contacts: contacts.items
        .filter(
          (item) =>
            item.status !== "archived" &&
            !usedBy(usage, "contacts", item.id).length,
        )
        .map((item) => ({
          id: item.id,
          label: item.label.en,
          type: item.type,
        })),
      agencies: agencies.items
        .filter(
          (item) =>
            item.status !== "archived" &&
            !usedBy(usage, "agencies", item.id).length,
        )
        .map((item) => ({ id: item.id, name: item.name.en })),
      sources: sources.items
        .filter(
          (item) =>
            item.status !== "archived" &&
            !usedBy(usage, "sources", item.id).length,
        )
        .map((item) => ({ id: item.id, title: item.title })),
    },
  };
}

export const firebaseApi: AdminApi = {
  authMe: firebaseActor,
  authLogin: async (username, password) => {
    invalidate();
    return firebaseLogin(username, password);
  },
  authLogout: async () => {
    invalidate();
    return firebaseLogout();
  },
  refreshCache: async () => {
    invalidate();
    return { ok: true };
  },
  health,
  listGuides,
  listReviewGuides,
  getGuide,
  createGuide,
  updateGuide,
  deleteGuide,
  approveGuide,
  publishGuide,
  listContacts: () => listRecords("contacts"),
  createContact: (item) => saveRecord("contacts", item),
  updateContact: (id, item) => saveRecord("contacts", item, id),
  deleteContact: (id, permanent) => deleteRecord("contacts", id, permanent),
  listAgencies: () => listRecords("agencies"),
  createAgency: (item) => saveRecord("agencies", item),
  updateAgency: (id, item) => saveRecord("agencies", item, id),
  deleteAgency: (id, permanent) => deleteRecord("agencies", id, permanent),
  listDocuments: () => listRecords("documents"),
  createDocument: (item) => saveRecord("documents", item),
  updateDocument: (id, item) => saveRecord("documents", item, id),
  deleteDocument: (id, permanent) => deleteRecord("documents", id, permanent),
  listSources: () => listRecords("sources"),
  createSource: (item) => saveRecord("sources", item),
  updateSource: (id, item) => saveRecord("sources", item, id),
  deleteSource: (id, permanent) => deleteRecord("sources", id, permanent),
  listMedia,
  uploadMedia,
  deleteMedia,
  search,
  reports,
  listActivity: listActivityEntries,
  listUsers: listStaffUsers,
  createUser: createStaffUser,
  updateUser: updateStaffUser,
  sendPasswordReset: sendStaffPasswordReset,
  listTrash,
  restoreTrashItem,
  permanentlyDeleteTrashItem,
};

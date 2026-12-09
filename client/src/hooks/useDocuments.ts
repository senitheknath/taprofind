import { useCallback, useEffect, useMemo, useState } from "react";
import {
  createId,
  fuzzyMatchScore,
  type GuideIndexItem,
  type RequiredDocument,
} from "@shared/index";
import { api, type WithUsage } from "@/services/api";
import { usesFirebase } from "@/services/backendMode";
import { roleCapabilities } from "@/services/guidePermissions";
import { useApp } from "@/contexts/appContextStore";

export function useDocuments() {
  const [docs, setDocs] = useState<Array<WithUsage<RequiredDocument>>>([]);
  const [guides, setGuides] = useState<GuideIndexItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<WithUsage<RequiredDocument> | null>(
    null,
  );
  const [pendingDelete, setPendingDelete] =
    useState<WithUsage<RequiredDocument> | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [nameEn, setNameEn] = useState("");
  const [nameSi, setNameSi] = useState("");
  const [nameTa, setNameTa] = useState("");
  const [descEn, setDescEn] = useState("");
  const [whereEn, setWhereEn] = useState("");
  const [whereSi, setWhereSi] = useState("");
  const [whereTa, setWhereTa] = useState("");
  const [getItGuideId, setGetItGuideId] = useState("");
  const [saving, setSaving] = useState(false);
  const { actor, notify, t } = useApp();
  const capabilities = roleCapabilities(actor.role);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [dRes, gRes] = await Promise.all([
        api.listDocuments(),
        api.listGuides(),
      ]);
      setDocs(dRes.items);
      setGuides(gRes.items);
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.loadFailed", { items: t("nav.documents").toLowerCase() }),
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setLoading(false);
    }
  }, [notify, t]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setNameEn("");
    setNameSi("");
    setNameTa("");
    setDescEn("");
    setWhereEn("");
    setWhereSi("");
    setWhereTa("");
    setGetItGuideId("");
    setDrawerOpen(true);
  };

  const openEdit = (d: WithUsage<RequiredDocument>) => {
    setEditing(d);
    setNameEn(d.name.en);
    setNameSi(d.name.si);
    setNameTa(d.name.ta);
    setDescEn(d.description.en);
    setWhereEn(d.where_to_get.en);
    setWhereSi(d.where_to_get.si);
    setWhereTa(d.where_to_get.ta);
    setGetItGuideId(d.get_it_guide_id ?? "");
    setDrawerOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: RequiredDocument = {
        id: editing?.id ?? createId("document"),
        name: { en: nameEn.trim(), si: nameSi.trim(), ta: nameTa.trim() },
        description: {
          en: descEn.trim(),
          si: editing?.description.si ?? "",
          ta: editing?.description.ta ?? "",
        },
        where_to_get: {
          en: whereEn.trim(),
          si: whereSi.trim(),
          ta: whereTa.trim(),
        },
        get_it_guide_id: getItGuideId || null,
        status: editing?.status ?? "active",
      };
      const res = editing
        ? await api.updateDocument(editing.id, payload)
        : await api.createDocument(payload);
      notify({
        tone: "success",
        title: t("msg.documentSaved"),
        message: res.synced_guides
          ? `Automatically updated ${res.synced_guides} live guide(s).`
          : undefined,
      });
      if (res.sync_warnings?.length) {
        notify({
          tone: "warning",
          title: "Some linked live guides need manual review",
          message: res.sync_warnings[0],
        });
      }
      setDrawerOpen(false);
      load();
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.saveFailed", {
          item: t("citizen.requiredDocs").toLowerCase(),
        }),
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleArchive = async (d: WithUsage<RequiredDocument>) => {
    const nextArchived = d.status !== "archived";
    try {
      await api.updateDocument(d.id, {
        ...d,
        status: nextArchived ? "archived" : "active",
      });
      notify({
        tone: "success",
        title: nextArchived
          ? t("msg.documentArchived")
          : t("msg.documentRestored"),
      });
      load();
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.updateFailed", {
          item: t("citizen.requiredDocs").toLowerCase(),
        }),
        message: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await api.deleteDocument(pendingDelete.id, !usesFirebase);
      notify({
        tone: "success",
        title: usesFirebase
          ? t("msg.movedToTrash")
          : t("msg.documentDeleted"),
      });
      setPendingDelete(null);
      load();
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.deleteFailed", { item: pendingDelete.name.en }),
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setDeleting(false);
    }
  };

  const filtered = useMemo(() => {
    if (!query.trim()) return docs;
    return docs.filter(
      (d) =>
        fuzzyMatchScore(query, [
          d.name.en,
          d.name.si,
          d.name.ta,
          d.where_to_get.en,
          d.description.en,
        ]) > 0,
    );
  }, [docs, query]);

  return {
    capabilities,
    guides,
    loading,
    query,
    setQuery,
    drawerOpen,
    setDrawerOpen,
    editing,
    pendingDelete,
    setPendingDelete,
    deleting,
    nameEn,
    setNameEn,
    nameSi,
    setNameSi,
    nameTa,
    setNameTa,
    descEn,
    setDescEn,
    whereEn,
    setWhereEn,
    whereSi,
    setWhereSi,
    whereTa,
    setWhereTa,
    getItGuideId,
    setGetItGuideId,
    saving,
    t,
    openCreate,
    openEdit,
    handleSave,
    toggleArchive,
    confirmDelete,
    filtered,
  };
}

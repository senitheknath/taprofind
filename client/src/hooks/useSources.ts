import { useCallback, useEffect, useMemo, useState } from "react";
import {
  createId,
  fuzzyMatchScore,
  type SourceRef,
  type SourceType,
} from "@shared/index";
import { api, type WithUsage } from "@/services/api";
import { useApp } from "@/contexts/appContextStore";

export function useSources() {
  const [sources, setSources] = useState<Array<WithUsage<SourceRef>>>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<WithUsage<SourceRef> | null>(null);
  const [pendingDelete, setPendingDelete] =
    useState<WithUsage<SourceRef> | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [type, setType] = useState<SourceType>("official_portal");
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("https://");
  const [retrievedAt, setRetrievedAt] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [saving, setSaving] = useState(false);
  const { notify, t } = useApp();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listSources();
      setSources(res.items);
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.loadFailed", { items: t("nav.sources").toLowerCase() }),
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
    setType("official_portal");
    setTitle("");
    setUrl("https://");
    setRetrievedAt(new Date().toISOString().slice(0, 10));
    setDrawerOpen(true);
  };

  const openEdit = (s: WithUsage<SourceRef>) => {
    setEditing(s);
    setType(s.type);
    setTitle(s.title);
    setUrl(s.url);
    setRetrievedAt(s.retrieved_at);
    setDrawerOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: SourceRef = {
        id: editing?.id ?? createId("source"),
        type,
        title: title.trim(),
        url: url.trim(),
        retrieved_at: retrievedAt,
        status: editing?.status ?? "active",
      };
      if (editing) await api.updateSource(editing.id, payload);
      else await api.createSource(payload);
      notify({ tone: "success", title: t("msg.sourceSaved") });
      setDrawerOpen(false);
      load();
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.saveFailed", { item: t("fields.source").toLowerCase() }),
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleArchive = async (s: WithUsage<SourceRef>) => {
    const nextArchived = s.status !== "archived";
    try {
      await api.updateSource(s.id, {
        ...s,
        status: nextArchived ? "archived" : "active",
      });
      notify({
        tone: "success",
        title: nextArchived ? t("msg.sourceArchived") : t("msg.sourceRestored"),
      });
      load();
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.updateFailed", {
          item: t("fields.source").toLowerCase(),
        }),
        message: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await api.deleteSource(pendingDelete.id, true);
      notify({ tone: "success", title: t("msg.sourceDeleted") });
      setPendingDelete(null);
      load();
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.deleteFailed", { item: pendingDelete.title }),
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setDeleting(false);
    }
  };

  const filtered = useMemo(() => {
    if (!query.trim()) return sources;
    return sources.filter(
      (s) => fuzzyMatchScore(query, [s.title, s.url, s.type]) > 0,
    );
  }, [sources, query]);

  return {
    loading,
    query,
    setQuery,
    drawerOpen,
    setDrawerOpen,
    editing,
    pendingDelete,
    setPendingDelete,
    deleting,
    type,
    setType,
    title,
    setTitle,
    url,
    setUrl,
    retrievedAt,
    setRetrievedAt,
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

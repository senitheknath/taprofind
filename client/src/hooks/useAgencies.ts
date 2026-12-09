import { useCallback, useEffect, useMemo, useState } from "react";
import { createId, fuzzyMatchScore, type Agency } from "@shared/index";
import { api, type WithUsage } from "@/services/api";
import { usesFirebase } from "@/services/backendMode";
import { roleCapabilities } from "@/services/guidePermissions";
import { useApp } from "@/contexts/appContextStore";

export function useAgencies() {
  const [agencies, setAgencies] = useState<Array<WithUsage<Agency>>>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<WithUsage<Agency> | null>(null);
  const [pendingDelete, setPendingDelete] = useState<WithUsage<Agency> | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);
  const [nameEn, setNameEn] = useState("");
  const [nameSi, setNameSi] = useState("");
  const [nameTa, setNameTa] = useState("");
  const [website, setWebsite] = useState("");
  const [hotline, setHotline] = useState("");
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const { actor, notify, t } = useApp();
  const capabilities = roleCapabilities(actor.role);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listAgencies();
      setAgencies(res.items);
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.loadFailed", { items: t("nav.agencies").toLowerCase() }),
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
    setWebsite("");
    setHotline("");
    setEmail("");
    setDrawerOpen(true);
  };

  const openEdit = (a: WithUsage<Agency>) => {
    setEditing(a);
    setNameEn(a.name.en);
    setNameSi(a.name.si);
    setNameTa(a.name.ta);
    setWebsite(a.website);
    setHotline(a.hotline);
    setEmail(a.email);
    setDrawerOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Agency = {
        id: editing?.id ?? createId("agency"),
        name: { en: nameEn.trim(), si: nameSi.trim(), ta: nameTa.trim() },
        website: website.trim(),
        hotline: hotline.trim(),
        email: email.trim(),
        status: editing?.status ?? "active",
      };
      const res = editing
        ? await api.updateAgency(editing.id, payload)
        : await api.createAgency(payload);
      notify({
        tone: "success",
        title: t("msg.agencySaved"),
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
        title: t("msg.saveFailed", { item: t("fields.agency").toLowerCase() }),
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleArchive = async (a: WithUsage<Agency>) => {
    const nextArchived = a.status !== "archived";
    try {
      await api.updateAgency(a.id, {
        ...a,
        status: nextArchived ? "archived" : "active",
      });
      notify({
        tone: "success",
        title: nextArchived ? t("msg.agencyArchived") : t("msg.agencyRestored"),
      });
      load();
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.updateFailed", {
          item: t("fields.agency").toLowerCase(),
        }),
        message: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await api.deleteAgency(pendingDelete.id, !usesFirebase);
      notify({
        tone: "success",
        title: usesFirebase ? t("msg.movedToTrash") : t("msg.agencyDeleted"),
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
    if (!query.trim()) return agencies;
    return agencies.filter(
      (a) =>
        fuzzyMatchScore(query, [
          a.name.en,
          a.name.si,
          a.name.ta,
          a.hotline,
          a.website,
        ]) > 0,
    );
  }, [agencies, query]);

  return {
    capabilities,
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
    website,
    setWebsite,
    hotline,
    setHotline,
    email,
    setEmail,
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

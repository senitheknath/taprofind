import { useCallback, useEffect, useState } from "react";
import { api, type TrashItemRecord } from "@/services/api";
import { useApp } from "@/contexts/appContextStore";
import { roleCapabilities } from "@/services/guidePermissions";

export function useTrash() {
  const { actor, notify, t } = useApp();
  const capabilities = roleCapabilities(actor.role);
  const [items, setItems] = useState<TrashItemRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<TrashItemRecord | null>(
    null,
  );

  const load = useCallback(async () => {
    if (!capabilities.canDelete) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await api.listTrash();
      setItems(res.items);
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.loadFailed", { items: t("nav.trash").toLowerCase() }),
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setLoading(false);
    }
  }, [capabilities.canDelete, notify, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRestore = async (item: TrashItemRecord) => {
    setBusyId(item.id);
    try {
      await api.restoreTrashItem(item.id);
      notify({ tone: "success", title: t("trash.restored"), message: item.title });
      void load();
    } catch (err) {
      notify({
        tone: "error",
        title: t("trash.restoreFailed"),
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setBusyId(null);
    }
  };

  const confirmPermanentDelete = async () => {
    if (!pendingDelete) return;
    setBusyId(pendingDelete.id);
    try {
      await api.permanentlyDeleteTrashItem(pendingDelete.id);
      notify({
        tone: "success",
        title: t("trash.permanentlyDeleted"),
        message: pendingDelete.title,
      });
      setPendingDelete(null);
      void load();
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.deleteFailed", { item: pendingDelete.title }),
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setBusyId(null);
    }
  };

  return {
    capabilities,
    items,
    loading,
    busyId,
    pendingDelete,
    setPendingDelete,
    load,
    handleRestore,
    confirmPermanentDelete,
    t,
  };
}

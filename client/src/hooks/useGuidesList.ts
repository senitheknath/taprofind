import { useCallback, useEffect, useMemo, useState } from "react";
import { fuzzyMatchScore, type GuideIndexItem } from "@shared/index";
import { api } from "@/services/api";
import { useApp } from "@/contexts/appContextStore";

export function useGuidesList() {
  const [items, setItems] = useState<GuideIndexItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<{
    mode: "archive" | "delete";
    slug: string;
    title: string;
  } | null>(null);
  const [processingAction, setProcessingAction] = useState(false);
  const { notify, t } = useApp();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listGuides();
      setItems(res.items);
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.loadFailed", { items: t("nav.guides").toLowerCase() }),
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setLoading(false);
    }
  }, [notify, t]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    return items.filter((g) => {
      if (statusFilter !== "all" && g.status !== statusFilter) return false;
      if (categoryFilter !== "all" && g.category !== categoryFilter)
        return false;
      if (!query.trim()) return true;
      return (
        fuzzyMatchScore(query, [
          g.title,
          g.slug,
          g.service_name ?? "",
          g.category,
        ]) > 0
      );
    });
  }, [items, statusFilter, categoryFilter, query]);

  const confirmGuideAction = async () => {
    if (!pendingAction) return;
    setProcessingAction(true);
    try {
      if (pendingAction.mode === "archive") {
        await api.deleteGuide(pendingAction.slug);
        notify({ tone: "success", title: t("msg.guideArchived") });
      } else {
        await api.deleteGuide(pendingAction.slug, true);
        notify({ tone: "success", title: t("msg.guideDeleted") });
      }
      setPendingAction(null);
      load();
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.deleteFailed", { item: pendingAction.title }),
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setProcessingAction(false);
    }
  };


  return {
    items,
    loading,
    query,
    setQuery,
    statusFilter,
    setStatusFilter,
    categoryFilter,
    setCategoryFilter,
    newModalOpen,
    setNewModalOpen,
    pendingAction,
    setPendingAction,
    processingAction,
    t,
    filtered,
    confirmGuideAction,
  };
}

import { useCallback, useEffect, useMemo, useState } from "react";
import { api, type ActivityLogEntry } from "@/services/api";
import { useApp } from "@/contexts/appContextStore";

type TypeFilter = "all" | ActivityLogEntry["entity_type"];

export function useReports() {
  const [entries, setEntries] = useState<ActivityLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [query, setQuery] = useState("");
  const { notify, t } = useApp();

  const load = useCallback(
    async (force = false) => {
      setLoading(true);
      try {
        if (force) await api.refreshCache();
        const res = await api.listActivity();
        setEntries(res.entries ?? []);
      } catch (err) {
        notify({
          tone: "error",
          title: t("msg.loadFailed", { items: t("nav.reports").toLowerCase() }),
          message: err instanceof Error ? err.message : undefined,
        });
      } finally {
        setLoading(false);
      }
    },
    [notify, t],
  );

  useEffect(() => {
    void load(false);
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((item) => {
      if (typeFilter !== "all" && item.entity_type !== typeFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q) ||
        item.uploaded_by.toLowerCase().includes(q) ||
        item.action.toLowerCase().includes(q) ||
        item.entity_type.toLowerCase().includes(q)
      );
    });
  }, [entries, typeFilter, query]);

  return {
    entries,
    loading,
    typeFilter,
    setTypeFilter,
    query,
    setQuery,
    t,
    load: () => void load(true),
    filtered,
  };
}

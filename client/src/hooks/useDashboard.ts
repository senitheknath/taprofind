import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { GuideIndexItem } from "@shared/index";
import { api } from "@/services/api";
import { useApp } from "@/contexts/appContextStore";

export function useDashboard() {
  const [guides, setGuides] = useState<GuideIndexItem[]>([]);
  const [staleContactsCount, setStaleContactsCount] = useState(0);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [templateOpen, setTemplateOpen] = useState(false);
  const { notify, t } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    const todayMs = Date.parse(new Date().toISOString().slice(0, 10));
    const dayMs = 86_400_000;

    // Fetch only what Dashboard displays (skips 100 activity reads + sources/media reads on Spark)
    Promise.all([
      api.listGuides(),
      api.listContacts(),
      api.listAgencies(),
      api.listDocuments(),
    ])
      .then(([gRes, cRes, aRes, dRes]) => {
        if (!active) return;
        setGuides(gRes.items);
        setCounts({
          guides: gRes.items.length,
          contacts: cRes.items.length,
          agencies: aRes.items.length,
          documents: dRes.items.length,
        });
        const stale = cRes.items.filter((c) => {
          if (c.status === "archived") return false;
          if (!c.last_verified) return true;
          const days = Math.floor((todayMs - Date.parse(c.last_verified)) / dayMs);
          return Number.isNaN(days) || days > 180;
        }).length;
        setStaleContactsCount(stale);
      })
      .catch((err) => {
        if (!active) return;
        notify({
          tone: "error",
          title: t("msg.loadFailed", {
            items: t("nav.dashboard").toLowerCase(),
          }),
          message: err instanceof Error ? err.message : undefined,
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [notify, t]);

  const publishedCount = guides.filter((g) => g.status === "published").length;
  const inReviewCount = guides.filter((g) => g.status === "in_review").length;
  const draftCount = guides.filter((g) => g.status === "draft").length;
  const missingTranslationsCount = useMemo(
    () =>
      guides.filter((g) => {
        const si = g.locale_statuses?.["si-LK"] ?? "missing";
        const ta = g.locale_statuses?.["ta-LK"] ?? "missing";
        return si === "missing" || ta === "missing";
      }).length,
    [guides],
  );

  return {
    guides,
    reports: {
      stale_contacts: Array.from({ length: staleContactsCount }),
      missing_translations: Array.from({ length: missingTranslationsCount }),
    },
    counts,
    loading,
    templateOpen,
    setTemplateOpen,
    t,
    navigate,
    publishedCount,
    inReviewCount,
    draftCount,
  };
}

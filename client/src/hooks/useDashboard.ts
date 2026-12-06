import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { GuideIndexItem } from "@shared/index";
import { api, type ReportsResponse } from "@/services/api";
import { useApp } from "@/contexts/appContextStore";

export function useDashboard() {
  const [guides, setGuides] = useState<GuideIndexItem[]>([]);
  const [reports, setReports] = useState<ReportsResponse | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [templateOpen, setTemplateOpen] = useState(false);
  const { notify, t } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    Promise.all([api.listGuides(), api.health(), api.reports()])
      .then(([gRes, hRes, rRes]) => {
        if (!active) return;
        setGuides(gRes.items);
        setCounts(hRes.counts);
        setReports(rRes);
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

  return {
    guides,
    reports,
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

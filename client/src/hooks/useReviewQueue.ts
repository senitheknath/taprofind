import { guidePermissions } from "@/services/guidePermissions";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Guide } from "@shared/index";
import { api, getPublishErrors } from "@/services/api";
import { useApp } from "@/contexts/appContextStore";

export function useReviewQueue() {
  const [guides, setGuides] = useState<
    Array<{ guide: Guide; revision: string }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set());
  const operations = useRef(new Set<string>());
  const { actor, isOnline, notify, t } = useApp();

  const load = useCallback(
    async (force = false) => {
      setLoading(true);
      setLoadFailed(false);
      try {
        if (force) await api.refreshCache();
        const { guides } = await api.listReviewGuides();
        setGuides(guides);
      } catch (err) {
        setLoadFailed(true);
        notify({
          tone: "error",
          title: t("msg.loadFailed", {
            items: t("nav.reviewQueue").toLowerCase(),
          }),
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

  const handleAction = async (g: Guide, action: "approve" | "publish") => {
    if (!isOnline || operations.current.has(g.id)) return;
    operations.current.add(g.id);
    setPending(new Set(operations.current));
    try {
      if (action === "approve") {
        const updated = await api.approveGuide(g.id);
        setGuides((current) =>
          current.map((item) =>
            item.guide.id === g.id
              ? { guide: updated.guide, revision: updated.revision }
              : item,
          ),
        );
      } else {
        const res = await api.publishGuide(g.id);
        setGuides((current) =>
          current.filter(({ guide }) => guide.id !== g.id),
        );
        notify({
          tone: "success",
          title: t("msg.guidePublished"),
          message: res.unpublished_locales?.length
            ? `${g.locales["en-LK"].title} (incomplete translation kept private: ${res.unpublished_locales.join(", ")})`
            : g.locales["en-LK"].title,
        });
        return;
      }
      notify({
        tone: "success",
        title: t("msg.guideApproved"),
        message: g.locales["en-LK"].title,
      });
    } catch (err) {
      notify({
        tone: "error",
        title: t(
          action === "approve" ? "msg.workflowBlocked" : "msg.publishBlocked",
        ),
        message:
          getPublishErrors(err)[0] ??
          (err instanceof Error ? err.message : undefined),
      });
    } finally {
      operations.current.delete(g.id);
      setPending(new Set(operations.current));
    }
  };

  return {
    guides,
    loading,
    t,
    handleAction,
    load: () => void load(true),
    loadFailed,
    pending,
    isOnline,
    permissionsFor: (guide: Guide) => guidePermissions(actor, guide),
  };
}

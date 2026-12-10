import { PageContainer } from "@/components/layout/PageContainer";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  ClipboardCheck,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import {
  Button,
  Card,
  EmptyState,
  StatusBadge,
} from "@/components/common/UiPrimitives";
import { formatStandardDate } from "@/i18n/translations";
import { useReviewQueue } from "@/hooks/useReviewQueue";

export function ReviewQueuePage() {
  const {
    guides,
    loading,
    t,
    handleAction,
    permissionsFor,
    load,
    loadFailed,
    pending,
    isOnline,
  } = useReviewQueue();

  return (
    <PageContainer>
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <h1 className="text-xl font-semibold tracking-tight text-[var(--color-text-primary)]">
          {t("nav.reviewQueue")}
        </h1>
        <Button variant="secondary" size="sm" onClick={() => void load()}>
          <RefreshCw size={16} strokeWidth={1.75} />
          {t("actions.refresh")}
        </Button>
      </div>

      {loading ? (
        <div className="py-8 text-sm text-[var(--color-text-muted)]">
          {t("states.loadingQueue")}
        </div>
      ) : loadFailed ? (
        <EmptyState
          icon={<ClipboardCheck size={16} strokeWidth={1.75} />}
          title={t("msg.loadFailed", {
            items: t("nav.reviewQueue").toLowerCase(),
          })}
          action={
            <Button onClick={() => void load()}>{t("actions.retry")}</Button>
          }
        />
      ) : guides.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck size={16} strokeWidth={1.75} />}
          title={t("empty.noReviewQueue")}
        />
      ) : (
        <div className="space-y-3">
          {guides.map(({ guide: g }) => {
            const permissions = permissionsFor(g);
            return (
              <Card key={g.id} className="p-4">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/guides/${g.slug}`}
                        className="min-w-0 break-words text-base font-bold text-[var(--color-text-primary)] hover:text-[var(--color-action-text)]"
                      >
                        {g.locales["en-LK"].title || g.slug}
                      </Link>
                      <StatusBadge status={g.lifecycle.status} />
                    </div>
                    <div className="text-xs text-[var(--color-text-muted)]">
                      {t("fields.owner")}:{" "}
                      <strong>
                        {g.lifecycle.created_by || t("fields.none")}
                      </strong>{" "}
                      · {t("fields.lastUpdated")}:{" "}
                      {formatStandardDate(g.lifecycle.updated_at)} ·{" "}
                      {t("guides.stepsCount", { count: g.steps.length })}
                    </div>
                    {g.lifecycle.status === "in_review" &&
                      permissions.showSelfApprovalNote && (
                        <div className="mt-1 inline-flex items-center gap-1.5 text-xs text-[var(--color-semantic-warning)]">
                          <ShieldAlert size={16} strokeWidth={1.75} />
                          <span>{t("review.selfApprovalNote")}</span>
                        </div>
                      )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      nativeButton={false}
                      render={<Link to={`/guides/${g.slug}`} />}
                      size="sm"
                      variant="secondary"
                    >
                      {t("actions.openEditor")}
                    </Button>

                    {g.lifecycle.status === "in_review" && (
                      <Button
                        size="sm"
                        variant="primary"
                        disabled={
                          !permissions.canApprove ||
                          pending.has(g.id) ||
                          !isOnline
                        }
                        onClick={() => void handleAction(g, "approve")}
                      >
                        <CheckCircle2 size={16} strokeWidth={1.75} />
                        {t("actions.approveGuide")}
                      </Button>
                    )}

                    {g.lifecycle.status === "approved" && (
                      <Button
                        size="sm"
                        variant="success"
                        disabled={
                          !permissions.canPublish ||
                          pending.has(g.id) ||
                          !isOnline
                        }
                        onClick={() => void handleAction(g, "publish")}
                      >
                        {t("actions.publishGuide")}
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </PageContainer>
  );
}

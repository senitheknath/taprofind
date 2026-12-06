import { PageContainer } from "@/components/layout/PageContainer";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FilePlus2,
  FileText,
  Languages,
  Sparkles,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  StatusBadge,
} from "@/components/common/UiPrimitives";
import { BrandLogo } from "@/components/common/BrandLogo";
import { NewGuideModal } from "@/components/guides/NewGuideModal";
import { formatStandardDate } from "@/i18n/translations";
import { useDashboard } from "@/hooks/useDashboard";

export function DashboardPage() {
  const {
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
  } = useDashboard();

  return (
    <PageContainer>
      {/* Header Banner */}
      <div className="rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-5 py-4">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <BrandLogo size={34} variant="main" />
            <h1 className="text-xl font-semibold tracking-tight text-[var(--color-text-primary)]">
              {t("app.name")}
            </h1>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button variant="primary" onClick={() => setTemplateOpen(true)}>
              <Sparkles size={16} strokeWidth={1.75} />
              {t("actions.createGuide")}
            </Button>
            <Button variant="secondary" onClick={() => navigate("/guides")}>
              <FileText
                size={16}
                className="text-[var(--color-text-secondary)]"
                strokeWidth={1.75}
              />
              {t("actions.browseGuides")}
            </Button>
          </div>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--color-text-secondary)]">
              {t("dashboard.totalGuides")}
            </span>
            <FileText
              size={16}
              className="text-[var(--color-text-secondary)]"
              strokeWidth={1.75}
            />
          </div>
          <div className="mt-2 text-2xl font-semibold text-[var(--color-text-primary)]">
            {loading ? "—" : guides.length}
          </div>
          <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
            {t("dashboard.publishedDraftSummary", {
              published: publishedCount,
              drafts: draftCount,
            })}
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--color-text-secondary)]">
              {t("dashboard.reviewQueue")}
            </span>
            <Clock
              size={16}
              className="text-[var(--color-text-secondary)]"
              strokeWidth={1.75}
            />
          </div>
          <div className="mt-2 text-2xl font-semibold text-[var(--color-text-primary)]">
            {loading ? "—" : inReviewCount}
          </div>
          <Link
            to="/review-queue"
            className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[var(--color-text-link)] hover:underline"
          >
            {t("dashboard.openReviewQueue")}{" "}
            <ArrowRight size={16} strokeWidth={1.75} />
          </Link>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--color-text-secondary)]">
              {t("dashboard.sharedRecords")}
            </span>
            <CheckCircle2
              size={16}
              className="text-[var(--color-text-secondary)]"
              strokeWidth={1.75}
            />
          </div>
          <div className="mt-2 text-2xl font-semibold text-[var(--color-text-primary)]">
            {loading
              ? "—"
              : (counts.contacts ?? 0) +
                (counts.agencies ?? 0) +
                (counts.documents ?? 0)}
          </div>
          <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
            {t("dashboard.sharedSummary", {
              agencies: counts.agencies ?? 0,
              contacts: counts.contacts ?? 0,
              documents: counts.documents ?? 0,
            })}
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--color-text-secondary)]">
              {t("dashboard.attentionNeeded")}
            </span>
            <AlertTriangle
              size={16}
              className="text-[var(--color-text-secondary)]"
              strokeWidth={1.75}
            />
          </div>
          <div className="mt-2 text-2xl font-semibold text-[var(--color-text-primary)]">
            {loading || !reports ? "—" : reports.stale_contacts.length}
          </div>
          <Link
            to="/reports"
            className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[var(--color-text-link)] hover:underline"
          >
            {t("dashboard.viewReports")}{" "}
            <ArrowRight size={16} strokeWidth={1.75} />
          </Link>
        </Card>
      </div>

      {/* Recent guides and translation status */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
              {t("dashboard.recentGuides")}
            </h2>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setTemplateOpen(true)}
            >
              <FilePlus2
                size={16}
                className="text-[var(--color-text-secondary)]"
                strokeWidth={1.75}
              />
              {t("actions.createGuide")}
            </Button>
          </div>

          {loading ? (
            <div className="space-y-2.5">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-14 animate-pulse rounded-[12px] bg-[var(--color-bg-surface-subtle)]"
                />
              ))}
            </div>
          ) : guides.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--color-text-muted)]">
              {t("empty.noGuides")}
            </p>
          ) : (
            <div className="divide-y divide-[var(--color-border-subtle)]">
              {guides.slice(0, 8).map((g) => (
                <Link
                  key={g.id}
                  to={`/guides/${g.slug}`}
                  className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-[var(--color-bg-surface-subtle)] rounded-[10px] px-2 -mx-2"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[var(--color-text-primary)]">
                      {g.title}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-muted)]">
                      <span className="capitalize">{g.category}</span>
                      <span>·</span>
                      <span>
                        {t("fields.lastUpdated")}:{" "}
                        {formatStandardDate(g.updated_at)}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <StatusBadge status={g.status} />
                    <ArrowRight
                      size={16}
                      strokeWidth={1.75}
                      className="text-[var(--color-text-muted)]"
                    />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
            {t("dashboard.contentHealth")}
          </h2>

          <div className="mt-4 space-y-2.5">
            <div className="flex items-center justify-between rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-subtle)] p-3">
              <div className="flex items-center gap-2.5">
                <Languages
                  size={16}
                  className="text-[var(--color-text-secondary)]"
                  strokeWidth={1.75}
                />
                <span className="text-[13px] font-medium">
                  {t("dashboard.missingTranslations")}
                </span>
              </div>
              <Badge
                tone={
                  (reports?.missing_translations.length ?? 0) > 0
                    ? "warning"
                    : "success"
                }
              >
                {reports?.missing_translations.length ?? 0}
              </Badge>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[var(--color-border-subtle)]">
            <Link
              to="/reports"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-text-link)] hover:underline"
            >
              {t("dashboard.viewReports")}{" "}
              <ArrowRight size={16} strokeWidth={1.75} />
            </Link>
          </div>
        </Card>
      </div>

      <NewGuideModal
        open={templateOpen}
        onClose={() => setTemplateOpen(false)}
      />
    </PageContainer>
  );
}

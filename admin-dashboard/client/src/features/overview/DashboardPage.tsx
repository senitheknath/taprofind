import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileEdit,
  FileText,
  Languages,
  Plus,
} from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  Button,
  Card,
  DataTableAvatarCell,
  PriorityBadge,
  RoundedBarChart,
  SemiCircleGauge,
  Skeleton,
  StatCard,
  StatusBadge,
  type BarChartDatum,
  type GaugeSegment,
} from "@/components/common/UiPrimitives";
import { Select } from "@/components/ui/select";
import { NewGuideModal } from "@/components/guides/NewGuideModal";
import { formatStandardDate } from "@/i18n/translations";
import { useDashboard } from "@/hooks/useDashboard";

type DateWindow = "all" | "30d" | "90d";

const CATEGORY_LABELS: Record<string, string> = {
  identity: "Identity",
  transport: "Transport",
  health: "Health",
  education: "Education",
  housing: "Housing",
  business: "Business",
  finance: "Finance",
  travel: "Travel",
  legal: "Legal",
  other: "Other",
};

function formatCategory(raw: string): string {
  return (
    CATEGORY_LABELS[raw] ??
    raw.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase())
  );
}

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

  const [dateWindow, setDateWindow] = useState<DateWindow>("all");

  const filteredGuides = useMemo(() => {
    if (dateWindow === "all") return guides;
    const days = dateWindow === "30d" ? 30 : 90;
    const cutoff = Date.now() - days * 86_400_000;
    const within = guides.filter((g) => {
      const ts = Date.parse(g.updated_at);
      return !Number.isNaN(ts) && ts >= cutoff;
    });
    return within.length > 0 ? within : guides;
  }, [guides, dateWindow]);

  const totalGuides = guides.length;
  const approvedCount = useMemo(
    () => guides.filter((g) => g.status === "approved").length,
    [guides],
  );
  const missingTransCount = reports?.missing_translations.length ?? 0;
  const staleContactsCount = reports?.stale_contacts.length ?? 0;
  const trilingualCount = Math.max(0, totalGuides - missingTransCount);
  const trilingualPct =
    totalGuides > 0 ? Math.round((trilingualCount / totalGuides) * 100) : 0;
  const publishedPct =
    totalGuides > 0 ? Math.round((publishedCount / totalGuides) * 100) : 0;
  const sharedTotal =
    (counts.contacts ?? 0) + (counts.agencies ?? 0) + (counts.documents ?? 0);

  // Category distribution for the rounded bar chart
  const chartData = useMemo<BarChartDatum[]>(() => {
    const map = new Map<string, { published: number; wip: number }>();
    for (const g of filteredGuides) {
      const key = g.category || "other";
      const cur = map.get(key) ?? { published: 0, wip: 0 };
      if (g.status === "published") cur.published += 1;
      else cur.wip += 1;
      map.set(key, cur);
    }
    const entries = Array.from(map.entries())
      .sort((a, b) => b[1].published + b[1].wip - (a[1].published + a[1].wip))
      .slice(0, 10);

    if (entries.length === 0) {
      return [
        { label: "Identity", primary: 0, secondary: 0 },
        { label: "Transport", primary: 0, secondary: 0 },
        { label: "Health", primary: 0, secondary: 0 },
        { label: "Education", primary: 0, secondary: 0 },
        { label: "Business", primary: 0, secondary: 0 },
      ];
    }

    return entries.map(([cat, vals]) => {
      const full = formatCategory(cat);
      return {
        label: full.length > 9 ? full.slice(0, 8) + "…" : full,
        tooltipTitle: full,
        primary: vals.published,
        secondary: vals.wip,
      };
    });
  }, [filteredGuides]);

  // 3-segment semicircle gauge for Content Readiness
  const gaugeSegments = useMemo<GaugeSegment[]>(() => {
    const wipCount = draftCount + inReviewCount + approvedCount;
    return [
      {
        label: t("status.published"),
        value: publishedCount,
        colorVar: "--brand-500",
        meta: `${publishedCount}/${totalGuides}`,
      },
      {
        label: "Trilingual (EN · SI · TA)",
        value: trilingualCount,
        colorVar: "--chart-secondary",
        meta: `${trilingualCount}/${totalGuides}`,
      },
      {
        label: `${t("status.draft")} & ${t("status.in_review")}`,
        value: wipCount,
        colorVar: "--chart-tertiary",
        meta: `${wipCount}/${totalGuides}`,
      },
    ];
  }, [
    publishedCount,
    trilingualCount,
    draftCount,
    inReviewCount,
    approvedCount,
    totalGuides,
    t,
  ]);

  const readinessScore = useMemo(() => {
    if (totalGuides === 0) return 0;
    return Math.round(publishedPct * 0.5 + trilingualPct * 0.5);
  }, [totalGuides, publishedPct, trilingualPct]);

  // Actionable "Pending tasks / Attention needed" items derived from live data
  const pendingItems = useMemo(() => {
    const items: Array<{
      id: string;
      title: string;
      subtitle: string;
      priority: "high" | "medium" | "low";
      to: string;
      icon: "review" | "translation" | "stale";
    }> = [];

    const reviewGuides = guides
      .filter((g) => g.status === "in_review")
      .slice(0, 3);
    for (const g of reviewGuides) {
      items.push({
        id: `rev-${g.id}`,
        title: g.title,
        subtitle: `${t("status.in_review")} · ${formatStandardDate(g.updated_at)}`,
        priority: "high",
        to: `/guides/${g.slug}`,
        icon: "review",
      });
    }

    if (staleContactsCount > 0) {
      items.push({
        id: "stale-contacts",
        title: `${staleContactsCount} stale contact${staleContactsCount === 1 ? "" : "s"} to verify`,
        subtitle: t("dashboard.attentionNeeded"),
        priority: "medium",
        to: "/reports",
        icon: "stale",
      });
    }

    const untranslated = guides
      .filter((g) => {
        const si = g.locale_statuses?.["si-LK"] ?? "missing";
        const ta = g.locale_statuses?.["ta-LK"] ?? "missing";
        return si === "missing" || ta === "missing";
      })
      .slice(0, Math.max(0, 4 - items.length));

    for (const g of untranslated) {
      const missing: string[] = [];
      if ((g.locale_statuses?.["si-LK"] ?? "missing") === "missing")
        missing.push("සිංහල");
      if ((g.locale_statuses?.["ta-LK"] ?? "missing") === "missing")
        missing.push("தமிழ்");
      items.push({
        id: `tr-${g.id}`,
        title: g.title,
        subtitle: `Missing ${missing.join(" & ")}`,
        priority: "low",
        to: `/guides/${g.slug}`,
        icon: "translation",
      });
    }

    return items.slice(0, 5);
  }, [guides, staleContactsCount, t]);

  return (
    <PageContainer>
      {/* Page Header matching Reference */}
      <PageHeader
        title={t("nav.dashboard")}
        actions={
          <>
            <div className="w-36">
              <Select<DateWindow>
                label="Date range"
                value={dateWindow}
                onChange={setDateWindow}
                items={[
                  { value: "all", label: "All time" },
                  { value: "30d", label: "Last 30 days" },
                  { value: "90d", label: "Last 90 days" },
                ]}
              />
            </div>
            <Button variant="primary" onClick={() => setTemplateOpen(true)}>
              <Plus size={16} strokeWidth={1.75} />
              {t("actions.createGuide")}
            </Button>
          </>
        }
      />

      {/* Row of 5 KPI Stat Cards (Reference 5-up desktop grid) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label={t("dashboard.totalGuides")}
          value={totalGuides}
          icon={<FileText size={16} strokeWidth={1.5} />}
          loading={loading}
          delayMs={0}
          delta={{
            text: `${publishedPct}% live`,
            tone: publishedPct >= 50 ? "positive" : "info",
            direction: publishedPct > 0 ? "up" : "none",
          }}
        />

        <StatCard
          label={t("status.published")}
          value={publishedCount}
          icon={<CheckCircle2 size={16} strokeWidth={1.5} />}
          loading={loading}
          delayMs={40}
          delta={{
            text: `${draftCount} drafts`,
            tone: "info",
            direction: "none",
          }}
        />

        <StatCard
          label={t("dashboard.reviewQueue")}
          value={inReviewCount}
          icon={<Clock size={16} strokeWidth={1.5} />}
          loading={loading}
          delayMs={80}
          delta={
            inReviewCount > 0
              ? { text: "Pending", tone: "negative", direction: "up" }
              : { text: "Clear", tone: "positive", direction: "none" }
          }
          footer={
            <Link
              to="/review-queue"
              className="inline-flex items-center gap-1 font-medium text-[var(--brand-600)] hover:underline"
            >
              {t("dashboard.openReviewQueue")}
              <ArrowRight size={13} strokeWidth={1.5} />
            </Link>
          }
        />

        <StatCard
          label="Trilingual Rate"
          value={`${trilingualPct}%`}
          icon={<Languages size={16} strokeWidth={1.5} />}
          loading={loading}
          delayMs={120}
          delta={{
            text: `${trilingualCount}/${totalGuides}`,
            tone:
              trilingualPct >= 80
                ? "positive"
                : trilingualPct >= 40
                  ? "info"
                  : "negative",
            direction: trilingualPct >= 50 ? "up" : "down",
          }}
        />

        <StatCard
          label={t("dashboard.sharedRecords")}
          value={sharedTotal}
          icon={<Building2 size={16} strokeWidth={1.5} />}
          loading={loading}
          delayMs={160}
          delta={{
            text: `${counts.agencies ?? 0} agencies`,
            tone: "neutral",
            direction: "none",
          }}
        />
      </div>

      {/* Middle Analytics Row: Guide Breakdown Bar Chart (8 cols) + Content Readiness Gauge (4 cols) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="animate-card-enter p-6 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[var(--text-heading)]">
              Guides by Category
            </h2>
            <Link
              to="/guides"
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-button)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-body)] shadow-[var(--shadow-control)] transition-colors hover:border-[var(--brand-tint-border)] hover:bg-[var(--bg-hover)]"
            >
              <span>View all</span>
              <ArrowRight size={13} strokeWidth={1.5} />
            </Link>
          </div>

          {/* Mini summary cards inside chart panel (matching Reference Revenue / Expenses tiles) */}
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/55 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 items-center justify-center rounded-[8px] bg-[var(--brand-tint-bg)] text-[var(--brand-tint-fg)]">
                  <CheckCircle2 size={16} strokeWidth={1.5} />
                </span>
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  {t("status.published")}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-semibold tabular-nums text-[var(--text-heading)]">
                  {loading ? "—" : publishedCount}
                </span>
                <span className="rounded-full bg-[var(--sem-success-bg)] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[var(--sem-success-text)]">
                  {publishedPct}%
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/55 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 items-center justify-center rounded-[8px] bg-[var(--sem-success-bg)] text-[var(--sem-success-text)]">
                  <FileEdit size={16} strokeWidth={1.5} />
                </span>
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  In Progress
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-semibold tabular-nums text-[var(--text-heading)]">
                  {loading ? "—" : draftCount + inReviewCount + approvedCount}
                </span>
                <span className="rounded-full bg-[var(--sem-purple-bg)] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[var(--sem-purple-text)]">
                  {inReviewCount} review
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5">
            {loading ? (
              <Skeleton className="h-[220px] w-full" />
            ) : (
              <RoundedBarChart
                data={chartData}
                primaryLabel={t("status.published")}
                secondaryLabel="Draft / Review"
                ariaLabel="Guides by category"
              />
            )}
          </div>
        </Card>

        <Card className="animate-card-enter flex flex-col justify-between p-6 lg:col-span-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[var(--text-heading)]">
              {t("dashboard.contentHealth")}
            </h2>
            <Link
              to="/reports"
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-button)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-body)] shadow-[var(--shadow-control)] transition-colors hover:border-[var(--brand-tint-border)] hover:bg-[var(--bg-hover)]"
            >
              <span>View all</span>
              <ArrowRight size={13} strokeWidth={1.5} />
            </Link>
          </div>

          <div className="mt-4 flex-1">
            {loading ? (
              <div className="space-y-4">
                <Skeleton className="mx-auto h-32 w-48 rounded-t-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-4 w-4/6" />
              </div>
            ) : (
              <SemiCircleGauge
                percent={readinessScore}
                subtitle="Readiness"
                segments={gaugeSegments}
              />
            )}
          </div>
        </Card>
      </div>

      {/* Bottom Row: Recent Guides Table (8 cols) + Attention Needed / Pending Tasks (4 cols) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="animate-card-enter overflow-hidden p-6 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[var(--text-heading)]">
              {t("dashboard.recentGuides")}
            </h2>
            <Link
              to="/guides"
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-button)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-body)] shadow-[var(--shadow-control)] transition-colors hover:border-[var(--brand-tint-border)] hover:bg-[var(--bg-hover)]"
            >
              <span>View all</span>
              <ArrowRight size={13} strokeWidth={1.5} />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((n) => (
                <Skeleton key={n} className="h-14 w-full" />
              ))}
            </div>
          ) : filteredGuides.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--text-muted)]">
              {t("empty.noGuides")}
            </p>
          ) : (
            <div className="-mx-6 overflow-x-auto">
              <table className="ui-table w-full border-collapse text-left text-sm tabular-nums">
                <thead>
                  <tr className="bg-[var(--bg-subtle)]/50">
                    <th className="py-3 pl-6 pr-4">Guide</th>
                    <th className="px-4 py-3">Languages</th>
                    <th className="px-4 py-3">{t("fields.lastUpdated")}</th>
                    <th className="py-3 pl-4 pr-6 text-right">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredGuides.slice(0, 6).map((g) => {
                    const enOk =
                      (g.locale_statuses?.["en-LK"] ?? "missing") !== "missing";
                    const siOk =
                      (g.locale_statuses?.["si-LK"] ?? "missing") !== "missing";
                    const taOk =
                      (g.locale_statuses?.["ta-LK"] ?? "missing") !== "missing";
                    return (
                      <tr
                        key={g.id}
                        onClick={() => navigate(`/guides/${g.slug}`)}
                        className="h-16 cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
                      >
                        <td className="py-3 pl-6 pr-4">
                          <DataTableAvatarCell
                            title={g.title}
                            subtitle={formatCategory(g.category)}
                            initials={g.title.slice(0, 2).toUpperCase()}
                            tone={
                              g.status === "published"
                                ? "info"
                                : g.status === "in_review"
                                  ? "purple"
                                  : "warning"
                            }
                          />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            {(
                              [
                                { code: "EN", ok: enOk },
                                { code: "SI", ok: siOk },
                                { code: "TA", ok: taOk },
                              ] as const
                            ).map((loc) => (
                              <span
                                key={loc.code}
                                className={`rounded-[6px] px-1.5 py-0.5 text-[11px] font-medium ${
                                  loc.ok
                                    ? "bg-[var(--sem-info-bg)] text-[var(--sem-info-text)]"
                                    : "bg-[var(--bg-subtle)] text-[var(--text-muted)]"
                                }`}
                              >
                                {loc.code}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-[var(--text-muted)]">
                          {formatStandardDate(g.updated_at)}
                        </td>
                        <td className="py-3 pl-4 pr-6 text-right">
                          <StatusBadge status={g.status} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="animate-card-enter p-6 lg:col-span-4">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[var(--text-heading)]">
              Pending Tasks
            </h2>
            <Link
              to="/review-queue"
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-button)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-body)] shadow-[var(--shadow-control)] transition-colors hover:border-[var(--brand-tint-border)] hover:bg-[var(--bg-hover)]"
            >
              <span>View all</span>
              <ArrowRight size={13} strokeWidth={1.5} />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <Skeleton key={n} className="h-14 w-full" />
              ))}
            </div>
          ) : pendingItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[var(--radius-control)] bg-[var(--bg-subtle)]/60 px-4 py-10 text-center">
              <span className="flex size-10 items-center justify-center rounded-full bg-[var(--sem-success-bg)] text-[var(--sem-success-text)]">
                <CheckCircle2 size={18} strokeWidth={1.5} />
              </span>
              <p className="mt-2.5 text-sm font-medium text-[var(--text-heading)]">
                All caught up
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                No pending reviews, stale contacts, or missing translations.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {pendingItems.map((item) => (
                <Link
                  key={item.id}
                  to={item.to}
                  className="-mx-2 flex items-center justify-between gap-3 rounded-[var(--radius-row)] px-2 py-3 transition-colors hover:bg-[var(--bg-hover)]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex size-9 shrink-0 items-center justify-center rounded-full ${
                        item.icon === "review"
                          ? "bg-[var(--sem-purple-bg)] text-[var(--sem-purple-text)]"
                          : item.icon === "stale"
                            ? "bg-[var(--sem-warning-bg)] text-[var(--sem-warning-text)]"
                            : "bg-[var(--sem-info-bg)] text-[var(--sem-info-text)]"
                      }`}
                    >
                      {item.icon === "review" ? (
                        <ClipboardCheck size={16} strokeWidth={1.5} />
                      ) : item.icon === "stale" ? (
                        <AlertTriangle size={16} strokeWidth={1.5} />
                      ) : (
                        <Languages size={16} strokeWidth={1.5} />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[var(--text-heading)]">
                        {item.title}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1 truncate text-xs text-[var(--text-muted)]">
                        <Calendar size={11} strokeWidth={1.5} aria-hidden />
                        <span className="truncate">{item.subtitle}</span>
                      </div>
                    </div>
                  </div>
                  <PriorityBadge priority={item.priority} />
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>

      <NewGuideModal
        open={templateOpen}
        onClose={() => setTemplateOpen(false)}
      />
    </PageContainer>
  );
}

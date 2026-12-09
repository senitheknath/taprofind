import { Input } from "@/components/ui/input";
import { PageContainer } from "@/components/layout/PageContainer";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Table } from "@/components/ui/table";
import { Link } from "react-router-dom";
import { FileText, RefreshCw, Search, UploadCloud } from "lucide-react";
import { type ActivityLogEntry } from "@/services/api";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  INPUT_CLASS,
  type BadgeTone,
} from "@/components/common/UiPrimitives";
import { formatStandardDateTime } from "@/i18n/translations";
import { useReports } from "@/hooks/useReports";

const ACTION_TONE: Record<ActivityLogEntry["action"], BadgeTone> = {
  uploaded: "primary",
  created: "primary",
  updated: "neutral",
  approved: "purple",
  published: "success",
  restored: "warning",
  archived: "danger",
  deleted: "danger",
};

function getEntryLink(entry: ActivityLogEntry): string | null {
  if (entry.action === "archived" || entry.action === "deleted") return null;
  switch (entry.entity_type) {
    case "guide": {
      const slug = entry.detail.split(" ")[0];
      return slug ? `/guides/${slug}` : "/guides";
    }
    case "media":
      return "/media";
    case "contact":
      return "/contacts";
    case "agency":
      return "/agencies";
    case "document":
      return "/documents";
    case "source":
      return "/sources";
    case "user":
      return "/settings";
  }
}

export function ReportsPage() {
  const {
    entries,
    loading,
    typeFilter,
    setTypeFilter,
    query,
    setQuery,
    t,
    load,
    filtered,
  } = useReports();

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl p-8 text-sm text-[var(--color-text-muted)]">
        {t("states.loadingReports")}
      </div>
    );
  }

  return (
    <PageContainer>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <h1 className="text-xl font-semibold tracking-tight text-[var(--color-text-primary)]">
          {t("nav.reports")}
        </h1>
        <Button variant="secondary" size="sm" onClick={load}>
          <RefreshCw size={16} strokeWidth={1.75} />
          {t("actions.refresh")}
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              size={16}
              className="pointer-events-none absolute top-2.5 left-3 text-[var(--color-text-muted)]"
              strokeWidth={1.75}
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("reports.searchPlaceholder")}
              aria-label={t("reports.searchPlaceholder")}
              className={`${INPUT_CLASS} pl-9`}
            />
          </div>

          <SegmentedControl
            label={t("actions.filter")}
            items={[
              { id: "all", label: t("reports.allTypes") },
              { id: "guide", label: t("nav.guides") },
              { id: "media", label: t("nav.media") },
              { id: "contact", label: t("nav.contacts") },
              { id: "agency", label: t("nav.agencies") },
              { id: "document", label: t("nav.documents") },
              { id: "source", label: t("nav.sources") },
              { id: "user", label: t("settings.staffShort") },
            ]}
            value={typeFilter}
            onChange={setTypeFilter}
          />
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<UploadCloud size={16} strokeWidth={1.75} />}
          title={
            entries.length === 0
              ? t("empty.noReports")
              : query.trim()
                ? t("states.noResultsFor", { query })
                : t("states.noResults")
          }
          action={
            entries.length === 0 ? (
              <Button
                nativeButton={false}
                render={<Link to="/guides" />}
                variant="primary"
              >
                <FileText size={16} strokeWidth={1.75} />
                {t("actions.browseGuides")}
              </Button>
            ) : (
              <Button
                variant="secondary"
                onClick={() => {
                  setQuery("");
                  setTypeFilter("all");
                }}
              >
                {t("actions.clearFilters")}
              </Button>
            )
          }
        />
      ) : (
        <Table aria-label={t("nav.reports")}>
          <thead>
            <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-subtle)] text-xs font-medium text-[var(--color-text-secondary)]">
              <th className="px-4 py-3">{t("reports.colItem")}</th>
              <th className="px-4 py-3">{t("reports.colType")}</th>
              <th className="px-4 py-3">{t("reports.colAction")}</th>
              <th className="px-4 py-3">{t("reports.colOwner")}</th>
              <th className="px-4 py-3 text-right">{t("reports.colDate")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border-subtle)]">
            {filtered.map((entry) => {
              const href = getEntryLink(entry);
              return (
                <tr
                  key={entry.id}
                  className="transition-colors hover:bg-[var(--color-bg-surface-subtle)]"
                >
                  <td className="px-4 py-3.5">
                    {href ? (
                      <Link
                        to={href}
                        className="font-semibold text-[var(--color-text-link)] hover:underline"
                      >
                        {entry.title}
                      </Link>
                    ) : (
                      <span className="font-semibold text-[var(--color-text-primary)]">
                        {entry.title}
                      </span>
                    )}
                    {entry.detail && (
                      <div className="text-xs font-mono text-[var(--color-text-muted)]">
                        {entry.detail}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 capitalize text-xs font-medium text-[var(--color-text-secondary)]">
                    {entry.entity_type}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={ACTION_TONE[entry.action]}>
                      <span className="capitalize">{entry.action}</span>
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-xs font-semibold text-[var(--color-text-primary)]">
                      {entry.uploaded_by}
                    </div>
                    <div className="text-[11px] capitalize text-[var(--color-text-muted)]">
                      {entry.role}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right text-xs text-[var(--color-text-secondary)] whitespace-nowrap">
                    {formatStandardDateTime(entry.timestamp)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </PageContainer>
  );
}

import { NativeSelect } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { PageContainer } from "@/components/layout/PageContainer";
import { Table } from "@/components/ui/table";
import { Link } from "react-router-dom";
import { Archive, FilePlus2, FileText, RefreshCw, Search, Trash2 } from "lucide-react";
import { GuideCategorySchema, LifecycleStatusSchema } from "@shared/index";
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  INPUT_CLASS,
  StatusBadge,
} from "@/components/common/UiPrimitives";
import { NewGuideModal } from "@/components/guides/NewGuideModal";
import { formatStandardDate } from "@/i18n/translations";
import { useGuidesList } from "@/hooks/useGuidesList";

export function GuidesListPage() {
  const {
    capabilities,
    items,
    loading,
    refresh,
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
  } = useGuidesList();

  return (
    <PageContainer>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <h1 className="text-xl font-semibold tracking-tight text-[var(--color-text-primary)]">
          {t("nav.guides")}
        </h1>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={refresh}>
            <RefreshCw size={16} strokeWidth={1.75} />
            {t("actions.refresh")}
          </Button>
          <Button variant="primary" onClick={() => setNewModalOpen(true)}>
            <FilePlus2 size={16} strokeWidth={1.75} />
            {t("actions.createGuide")}
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search
              size={16}
              className="pointer-events-none absolute top-2.5 left-3 text-[var(--color-text-muted)]"
              strokeWidth={1.75}
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("guides.filterPlaceholder")}
              aria-label={t("guides.filterPlaceholder")}
              className={`${INPUT_CLASS} pl-9`}
            />
          </div>
          <NativeSelect
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label={t("guides.allStatuses")}
            className={INPUT_CLASS}
          >
            <option value="all">{t("guides.allStatuses")}</option>
            {LifecycleStatusSchema.options.map((s) => (
              <option key={s} value={s}>
                {t(`status.${s}` as const)}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label={t("guides.allCategories")}
            className={INPUT_CLASS}
          >
            <option value="all">{t("guides.allCategories")}</option>
            {GuideCategorySchema.options.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </NativeSelect>
        </div>
      </Card>

      {loading ? (
        <div className="py-8 text-sm text-[var(--color-text-muted)]">
          {t("states.loadingGuides")}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FileText size={16} strokeWidth={1.75} />}
          title={
            query.trim()
              ? t("states.noResultsFor", { query })
              : items.length === 0
                ? t("empty.noGuides")
                : t("states.noResults")
          }
          action={
            query.trim() ||
            statusFilter !== "all" ||
            categoryFilter !== "all" ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setQuery("");
                  setStatusFilter("all");
                  setCategoryFilter("all");
                }}
              >
                {t("actions.clearFilters")}
              </Button>
            ) : (
              <Button variant="primary" onClick={() => setNewModalOpen(true)}>
                {t("actions.createGuide")}
              </Button>
            )
          }
        />
      ) : (
        <Table aria-label={t("nav.guides")} className="guide-table">
          <thead className="bg-[var(--color-bg-surface-subtle)] text-xs text-[var(--color-text-secondary)]">
            <tr>
              <th scope="col" className="w-full px-4 py-3">
                {t("nav.guides")}
              </th>
              <th scope="col" className="px-4 py-3">
                {t("editor.languageStatus")}
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                {t("fields.lastUpdated")}
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                {t("reports.colAction")}
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((g) => {
              return (
                <tr
                  key={g.id}
                  className="hover:bg-[var(--color-bg-surface-subtle)]"
                >
                  <td className="min-w-56 px-4 py-3.5 align-top">
                    <Link
                      to={`/guides/${g.slug}`}
                      className="font-medium text-[var(--color-text-primary)] hover:text-[var(--color-action-text)]"
                    >
                      {g.title}
                    </Link>
                    <div className="mt-1 flex flex-wrap items-center gap-2.5 text-xs text-[var(--color-text-muted)]">
                      <span className="capitalize">{g.category}</span>
                      <span>·</span>
                      <span className="capitalize">{g.type ?? "guide"}</span>
                      {g.locale_statuses && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            EN:{" "}
                            <strong className="text-[var(--color-text-secondary)]">
                              {t(
                                `status.${g.locale_statuses["en-LK"]}` as const,
                              )}
                            </strong>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            SI:{" "}
                            <strong className="text-[var(--color-text-secondary)]">
                              {t(
                                `status.${g.locale_statuses["si-LK"]}` as const,
                              )}
                            </strong>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            TA:{" "}
                            <strong className="text-[var(--color-text-secondary)]">
                              {t(
                                `status.${g.locale_statuses["ta-LK"]}` as const,
                              )}
                            </strong>
                          </span>
                        </>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-top">
                    <div className="flex flex-wrap items-center gap-1">
                      <StatusBadge status={g.status} />
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right text-xs text-[var(--color-text-secondary)] align-top">
                    {formatStandardDate(g.updated_at)}
                  </td>
                  <td className="px-4 py-2 align-top">
                    <div className="flex shrink-0 items-center gap-1 whitespace-nowrap">
                      <Button
                        nativeButton={false}
                        render={<Link to={`/guides/${g.slug}`} />}
                        variant="primary"
                        size="sm"
                      >
                        {t("actions.openEditor")}
                      </Button>
                      {capabilities.canDelete && (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`${t("actions.archive")} ${g.title}`}
                            onClick={() =>
                              setPendingAction({
                                mode: "archive",
                                slug: g.slug,
                                title: g.title,
                              })
                            }
                          >
                            <Archive size={16} strokeWidth={1.75} />
                            {t("actions.archive")}
                          </Button>
                          <Button
                            variant="danger-ghost"
                            size="sm"
                            aria-label={`${t("actions.delete")} ${g.title}`}
                            onClick={() =>
                              setPendingAction({
                                mode: "delete",
                                slug: g.slug,
                                title: g.title,
                              })
                            }
                          >
                            <Trash2 size={16} strokeWidth={1.75} />
                            {t("actions.delete")}
                          </Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}

      <NewGuideModal
        open={newModalOpen}
        onClose={() => setNewModalOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={
          pendingAction?.mode === "archive"
            ? t("confirm.archiveTitle", { item: pendingAction.title })
            : t("confirm.deleteTitle", { item: pendingAction?.title ?? "" })
        }
        body={
          pendingAction?.mode === "archive"
            ? t("confirm.archiveBody")
            : t("confirm.deleteBody")
        }
        confirmLabel={
          pendingAction?.mode === "archive"
            ? t("actions.archive")
            : t("actions.delete")
        }
        confirmVariant={
          pendingAction?.mode === "archive" ? "primary" : "danger"
        }
        busy={processingAction}
        onConfirm={() => void confirmGuideAction()}
        onCancel={() => setPendingAction(null)}
      />
    </PageContainer>
  );
}

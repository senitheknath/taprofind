import { usesFirebase } from "@/services/backendMode";
import { NativeSelect } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { PageContainer } from "@/components/layout/PageContainer";
import {
  Archive,
  Edit3,
  ExternalLink,
  Link2,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { SourceTypeSchema, type SourceType } from "@shared/index";
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  INPUT_CLASS,
  LABEL_CLASS,
  SideDrawer,
  StatusBadge,
} from "@/components/common/UiPrimitives";
import { UsageBadgeButton } from "@/components/common/UsageModalButton";
import { formatStandardDate } from "@/i18n/translations";
import { useSources } from "@/hooks/useSources";

export function SourcesPage() {
  const {
    capabilities,
    loading,
    query,
    setQuery,
    drawerOpen,
    setDrawerOpen,
    editing,
    pendingDelete,
    setPendingDelete,
    deleting,
    type,
    setType,
    title,
    setTitle,
    url,
    setUrl,
    retrievedAt,
    setRetrievedAt,
    saving,
    t,
    openCreate,
    openEdit,
    handleSave,
    toggleArchive,
    confirmDelete,
    filtered,
  } = useSources();

  return (
    <PageContainer>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <h1 className="text-xl font-semibold tracking-tight text-[var(--color-text-primary)]">
          {t("nav.sources")}
        </h1>
        {capabilities.canManageRecords && (
          <Button variant="primary" onClick={openCreate}>
            <Plus size={16} strokeWidth={1.75} />
            {t("actions.addSource")}
          </Button>
        )}
      </div>

      <Card className="p-4">
        <div className="relative">
          <Search
            size={16}
            strokeWidth={1.75}
            className="pointer-events-none absolute top-2.5 left-3 text-[var(--color-text-muted)]"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("sources.filterPlaceholder")}
            aria-label={t("sources.filterPlaceholder")}
            className={`${INPUT_CLASS} pl-9`}
          />
        </div>
      </Card>

      {loading ? (
        <div className="py-8 text-sm text-[var(--color-text-muted)]">
          {t("states.loadingSources")}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Link2 size={16} strokeWidth={1.75} />}
          title={
            query.trim()
              ? t("states.noResultsFor", { query })
              : t("empty.noSources")
          }
          action={
            query.trim() ? (
              <Button variant="secondary" onClick={() => setQuery("")}>
                {t("actions.clearFilters")}
              </Button>
            ) : capabilities.canManageRecords ? (
              <Button variant="primary" onClick={openCreate}>
                {t("actions.addSource")}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((s) => (
            <Card key={s.id} className="p-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-bold">{s.title}</span>
                    <StatusBadge status={s.status} />
                    <UsageBadgeButton
                      itemName={s.title}
                      usedInCount={s.used_in_count}
                      usedInGuides={s.used_in_guides}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-muted)]">
                    <span className="uppercase font-semibold">
                      {s.type.replace("_", " ")}
                    </span>
                    <span>·</span>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--color-text-link)] hover:underline"
                    >
                      {s.url}
                      <ExternalLink size={16} strokeWidth={1.75} />
                    </a>
                    <span>·</span>
                    <span>
                      {t("fields.lastVerified")}:{" "}
                      {formatStandardDate(s.retrieved_at)}
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  {capabilities.canManageRecords && (
                    <>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => openEdit(s)}
                      >
                        <Edit3 size={16} strokeWidth={1.75} />
                        {t("actions.edit")}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => void toggleArchive(s)}
                      >
                        <Archive size={16} strokeWidth={1.75} />
                        {s.status === "archived"
                          ? t("actions.restore")
                          : t("actions.archive")}
                      </Button>
                    </>
                  )}
                  {capabilities.canDelete && (
                    <Button
                      size="sm"
                      variant="danger-ghost"
                      aria-label={`${t("actions.delete")} ${s.title}`}
                      onClick={() => setPendingDelete(s)}
                    >
                      <Trash2 size={16} strokeWidth={1.75} />
                      {t("actions.delete")}
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <SideDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editing ? t("sources.editTitle") : t("sources.createTitle")}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block">
              <span className={LABEL_CLASS}>{t("fields.type")}</span>
              <NativeSelect
                value={type}
                onChange={(e) => setType(e.target.value as SourceType)}
                className={INPUT_CLASS}
              >
                {SourceTypeSchema.options.map((tp) => (
                  <option key={tp} value={tp}>
                    {tp.replace("_", " ")}
                  </option>
                ))}
              </NativeSelect>
            </label>
          </div>
          <div>
            <label className="block">
              <span className={LABEL_CLASS}>{t("fields.title")} *</span>
              <Input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={INPUT_CLASS}
              />
            </label>
          </div>
          <div>
            <label className="block">
              <span className={LABEL_CLASS}>{t("fields.link")} *</span>
              <Input
                required
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className={INPUT_CLASS}
              />
            </label>
          </div>
          <div>
            <label className="block">
              <span className={LABEL_CLASS}>{t("fields.lastVerified")} *</span>
              <Input
                required
                type="date"
                value={retrievedAt}
                onChange={(e) => setRetrievedAt(e.target.value)}
                className={INPUT_CLASS}
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-border-subtle)]">
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              {t("actions.cancel")}
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? t("states.saving") : t("actions.saveSource")}
            </Button>
          </div>
        </form>
      </SideDrawer>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={t("confirm.deleteTitle", { item: pendingDelete?.title ?? "" })}
        body={
          pendingDelete && pendingDelete.used_in_count > 0
            ? t("confirm.deleteInUseBody", {
                count: pendingDelete.used_in_count,
              })
            : usesFirebase
              ? t("confirm.moveToTrashBody")
              : t("confirm.deleteBody")
        }
        confirmLabel={t("actions.delete")}
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </PageContainer>
  );
}

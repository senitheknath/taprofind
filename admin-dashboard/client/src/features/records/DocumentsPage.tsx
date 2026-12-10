import { usesFirebase } from "@/services/backendMode";
import { NativeSelect } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { PageContainer } from "@/components/layout/PageContainer";
import { Archive, Edit3, FileCheck2, Plus, Search, Trash2 } from "lucide-react";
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
import { useDocuments } from "@/hooks/useDocuments";

export function DocumentsPage() {
  const {
    capabilities,
    guides,
    loading,
    query,
    setQuery,
    drawerOpen,
    setDrawerOpen,
    editing,
    pendingDelete,
    setPendingDelete,
    deleting,
    nameEn,
    setNameEn,
    nameSi,
    setNameSi,
    nameTa,
    setNameTa,
    descEn,
    setDescEn,
    whereEn,
    setWhereEn,
    whereSi,
    setWhereSi,
    whereTa,
    setWhereTa,
    getItGuideId,
    setGetItGuideId,
    saving,
    t,
    openCreate,
    openEdit,
    handleSave,
    toggleArchive,
    confirmDelete,
    filtered,
  } = useDocuments();

  return (
    <PageContainer>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <h1 className="text-xl font-semibold tracking-tight text-[var(--color-text-primary)]">
          {t("nav.documents")}
        </h1>
        {capabilities.canManageRecords && (
          <Button variant="primary" onClick={openCreate}>
            <Plus size={16} strokeWidth={1.75} />
            {t("actions.addDocument")}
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
            placeholder={t("documents.filterPlaceholder")}
            aria-label={t("documents.filterPlaceholder")}
            className={`${INPUT_CLASS} pl-9`}
          />
        </div>
      </Card>

      {loading ? (
        <div className="py-8 text-sm text-[var(--color-text-muted)]">
          {t("states.loadingDocuments")}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FileCheck2 size={16} strokeWidth={1.75} />}
          title={
            query.trim()
              ? t("states.noResultsFor", { query })
              : t("empty.noDocuments")
          }
          action={
            query.trim() ? (
              <Button variant="secondary" onClick={() => setQuery("")}>
                {t("actions.clearFilters")}
              </Button>
            ) : capabilities.canManageRecords ? (
              <Button variant="primary" onClick={openCreate}>
                {t("actions.addDocument")}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((d) => (
            <Card key={d.id} className="p-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-bold">{d.name.en}</span>
                    <StatusBadge status={d.status} />
                    <UsageBadgeButton
                      itemName={d.name.en}
                      usedInCount={d.used_in_count}
                      usedInGuides={d.used_in_guides}
                    />
                  </div>
                  {d.description.en && (
                    <p className="text-xs text-[var(--color-text-secondary)]">
                      {d.description.en}
                    </p>
                  )}
                  {d.where_to_get.en && (
                    <p className="text-xs text-[var(--color-text-link)]">
                      {t("fields.whereToGo")}: {d.where_to_get.en}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  {capabilities.canManageRecords && (
                    <>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => openEdit(d)}
                      >
                        <Edit3 size={16} strokeWidth={1.75} />
                        {t("actions.edit")}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => void toggleArchive(d)}
                      >
                        <Archive size={16} strokeWidth={1.75} />
                        {d.status === "archived"
                          ? t("actions.restore")
                          : t("actions.archive")}
                      </Button>
                    </>
                  )}
                  {capabilities.canDelete && (
                    <Button
                      size="sm"
                      variant="danger-ghost"
                      aria-label={`${t("actions.delete")} ${d.name.en}`}
                      onClick={() => setPendingDelete(d)}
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
        title={editing ? t("documents.editTitle") : t("documents.createTitle")}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block">
              <span className={LABEL_CLASS}>{t("fields.nameEn")} *</span>
              <Input
                required
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                className={INPUT_CLASS}
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.nameSi")}</span>
                <Input
                  value={nameSi}
                  onChange={(e) => setNameSi(e.target.value)}
                  className={`${INPUT_CLASS} lang-si`}
                />
              </label>
            </div>
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.nameTa")}</span>
                <Input
                  value={nameTa}
                  onChange={(e) => setNameTa(e.target.value)}
                  className={`${INPUT_CLASS} lang-ta`}
                />
              </label>
            </div>
          </div>
          <div>
            <label className="block">
              <span className={LABEL_CLASS}>{t("fields.descEn")}</span>
              <textarea
                rows={2}
                value={descEn}
                onChange={(e) => setDescEn(e.target.value)}
                className={INPUT_CLASS}
              />
            </label>
          </div>
          <div>
            <label className="block">
              <span className={LABEL_CLASS}>{t("fields.whereEn")}</span>
              <Input
                value={whereEn}
                onChange={(e) => setWhereEn(e.target.value)}
                className={INPUT_CLASS}
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.whereSi")}</span>
                <Input
                  value={whereSi}
                  onChange={(e) => setWhereSi(e.target.value)}
                  className={`${INPUT_CLASS} lang-si`}
                />
              </label>
            </div>
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.whereTa")}</span>
                <Input
                  value={whereTa}
                  onChange={(e) => setWhereTa(e.target.value)}
                  className={`${INPUT_CLASS} lang-ta`}
                />
              </label>
            </div>
          </div>
          <div>
            <label className="block">
              <span className={LABEL_CLASS}>{t("fields.howToGetGuide")}</span>
              <NativeSelect
                value={getItGuideId}
                onChange={(e) => setGetItGuideId(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">{t("fields.none")}</option>
                {guides.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </NativeSelect>
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-border-subtle)]">
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              {t("actions.cancel")}
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? t("states.saving") : t("actions.saveDocument")}
            </Button>
          </div>
        </form>
      </SideDrawer>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={t("confirm.deleteTitle", { item: pendingDelete?.name.en ?? "" })}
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

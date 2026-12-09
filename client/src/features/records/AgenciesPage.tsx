import { usesFirebase } from "@/services/backendMode";
import { Input } from "@/components/ui/input";
import { PageContainer } from "@/components/layout/PageContainer";
import { Archive, Building2, Edit3, Plus, Search, Trash2 } from "lucide-react";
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
import { useAgencies } from "@/hooks/useAgencies";

export function AgenciesPage() {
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
    nameEn,
    setNameEn,
    nameSi,
    setNameSi,
    nameTa,
    setNameTa,
    website,
    setWebsite,
    hotline,
    setHotline,
    email,
    setEmail,
    saving,
    t,
    openCreate,
    openEdit,
    handleSave,
    toggleArchive,
    confirmDelete,
    filtered,
  } = useAgencies();

  return (
    <PageContainer>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <h1 className="text-xl font-semibold tracking-tight text-[var(--color-text-primary)]">
          {t("nav.agencies")}
        </h1>
        {capabilities.canManageRecords && (
          <Button variant="primary" onClick={openCreate}>
            <Plus size={16} strokeWidth={1.75} />
            {t("actions.addAgency")}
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
            placeholder={t("agencies.filterPlaceholder")}
            aria-label={t("agencies.filterPlaceholder")}
            className={`${INPUT_CLASS} pl-9`}
          />
        </div>
      </Card>

      {loading ? (
        <div className="py-8 text-sm text-[var(--color-text-muted)]">
          {t("states.loadingAgencies")}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Building2 size={16} strokeWidth={1.75} />}
          title={
            query.trim()
              ? t("states.noResultsFor", { query })
              : t("empty.noAgencies")
          }
          action={
            query.trim() ? (
              <Button variant="secondary" onClick={() => setQuery("")}>
                {t("actions.clearFilters")}
              </Button>
            ) : capabilities.canManageRecords ? (
              <Button variant="primary" onClick={openCreate}>
                {t("actions.addAgency")}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((a) => (
            <Card key={a.id} className="p-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-bold">{a.name.en}</span>
                    <StatusBadge status={a.status} />
                    <UsageBadgeButton
                      itemName={a.name.en}
                      usedInCount={a.used_in_count}
                      usedInGuides={a.used_in_guides}
                    />
                  </div>
                  {(a.name.si || a.name.ta) && (
                    <div className="flex flex-wrap gap-3 text-xs text-[var(--color-text-secondary)]">
                      {a.name.si && (
                        <span className="lang-si">{a.name.si}</span>
                      )}
                      {a.name.ta && (
                        <span className="lang-ta">{a.name.ta}</span>
                      )}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs text-[var(--color-text-muted)]">
                    {a.website && <span>{a.website}</span>}
                    {a.hotline && (
                      <span>
                        {t("fields.phone")}: {a.hotline}
                      </span>
                    )}
                    {a.email && <span>{a.email}</span>}
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  {capabilities.canManageRecords && (
                    <>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => openEdit(a)}
                      >
                        <Edit3 size={16} strokeWidth={1.75} />
                        {t("actions.edit")}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => void toggleArchive(a)}
                      >
                        <Archive size={16} strokeWidth={1.75} />
                        {a.status === "archived"
                          ? t("actions.restore")
                          : t("actions.archive")}
                      </Button>
                    </>
                  )}
                  {capabilities.canDelete && (
                    <Button
                      size="sm"
                      variant="danger-ghost"
                      aria-label={`${t("actions.delete")} ${a.name.en}`}
                      onClick={() => setPendingDelete(a)}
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
        title={editing ? t("agencies.editTitle") : t("agencies.createTitle")}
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
          <div>
            <label className="block">
              <span className={LABEL_CLASS}>{t("fields.officialLink")}</span>
              <Input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://gov.lk"
                className={INPUT_CLASS}
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.phone")}</span>
                <Input
                  value={hotline}
                  onChange={(e) => setHotline(e.target.value)}
                  placeholder="+94 11 000 0101"
                  className={INPUT_CLASS}
                />
              </label>
            </div>
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.email")}</span>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-border-subtle)]">
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              {t("actions.cancel")}
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? t("states.saving") : t("actions.saveAgency")}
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

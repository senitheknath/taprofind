import { usesFirebase } from "@/services/backendMode";
import { NativeSelect } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { PageContainer } from "@/components/layout/PageContainer";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  MapPin,
  Phone,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { ContactTypeSchema, type ContactType } from "@shared/index";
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
import { useContacts } from "@/hooks/useContacts";

export function ContactsPage() {
  const {
    capabilities,
    agencies,
    loading,
    query,
    setQuery,
    typeFilter,
    setTypeFilter,
    agencyFilter,
    setAgencyFilter,
    drawerOpen,
    setDrawerOpen,
    editing,
    pendingDelete,
    setPendingDelete,
    deleting,
    t,
    type,
    setType,
    agencyId,
    setAgencyId,
    labelEn,
    setLabelEn,
    labelSi,
    setLabelSi,
    labelTa,
    setLabelTa,
    value,
    setValue,
    hours,
    setHours,
    addrEn,
    setAddrEn,
    addrSi,
    setAddrSi,
    addrTa,
    setAddrTa,
    latText,
    setLatText,
    lngText,
    setLngText,
    mapsUrl,
    setMapsUrl,
    lastVerified,
    setLastVerified,
    saving,
    openCreate,
    openEdit,
    possibleDupes,
    handleSubmit,
    toggleArchive,
    handleVerifyToday,
    confirmDelete,
    filtered,
  } = useContacts();

  return (
    <PageContainer>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <h1 className="text-xl font-semibold tracking-tight text-[var(--color-text-primary)]">
          {t("nav.contacts")}
        </h1>
        {capabilities.canManageRecords && (
          <Button variant="primary" onClick={() => openCreate()}>
            <Plus size={16} strokeWidth={1.75} />
            {t("actions.addContact")}
          </Button>
        )}
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search
              size={16}
              strokeWidth={1.75}
              className="pointer-events-none absolute top-2.5 left-3 text-[var(--color-text-muted)]"
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("contacts.filterPlaceholder")}
              aria-label={t("contacts.filterPlaceholder")}
              className={`${INPUT_CLASS} pl-9`}
            />
          </div>
          <NativeSelect
            value={agencyFilter}
            onChange={(e) => setAgencyFilter(e.target.value)}
            aria-label={t("contacts.allAgencies")}
            className={INPUT_CLASS}
          >
            <option value="all">{t("contacts.allAgencies")}</option>
            {agencies.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name.en}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label={t("contacts.allTypes")}
            className={INPUT_CLASS}
          >
            <option value="all">{t("contacts.allTypes")}</option>
            {ContactTypeSchema.options.map((ct) => (
              <option key={ct} value={ct}>
                {ct}
              </option>
            ))}
          </NativeSelect>
        </div>
      </Card>

      {loading ? (
        <div className="py-8 text-sm text-[var(--color-text-muted)]">
          {t("states.loadingContacts")}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Phone size={16} strokeWidth={1.75} />}
          title={
            query.trim()
              ? t("states.noResultsFor", { query })
              : typeFilter !== "all"
                ? t("states.noResults")
                : t("empty.noContacts")
          }
          action={
            query.trim() || typeFilter !== "all" || agencyFilter !== "all" ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setQuery("");
                  setTypeFilter("all");
                  setAgencyFilter("all");
                }}
              >
                {t("actions.clearFilters")}
              </Button>
            ) : capabilities.canManageRecords ? (
              <Button variant="primary" onClick={() => openCreate()}>
                {t("actions.addContact")}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((c) => {
            const agency = agencies.find((a) => a.id === c.agency_id);
            return (
              <Card key={c.id} className="p-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold">{c.label.en}</span>
                      <StatusBadge status={c.status} />
                      <UsageBadgeButton
                        itemName={c.label.en}
                        usedInCount={c.used_in_count}
                        usedInGuides={c.used_in_guides}
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-secondary)]">
                      <span className="uppercase font-semibold">{c.type}</span>
                      <span>·</span>
                      <span className="font-mono font-semibold text-[var(--color-text-primary)]">
                        {c.value}
                      </span>
                      {agency && (
                        <>
                          <span>·</span>
                          <span>{agency.name.en}</span>
                        </>
                      )}
                      {c.last_verified && (
                        <>
                          <span>·</span>
                          <span>
                            {t("fields.lastVerified")}:{" "}
                            {formatStandardDate(c.last_verified)}
                          </span>
                        </>
                      )}
                    </div>
                    {(c.address.en || c.hours || c.geo || c.maps_url) && (
                      <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--color-text-secondary)]">
                        {c.address.en && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin size={13} strokeWidth={1.75} />
                            {c.address.en}
                          </span>
                        )}
                        {c.hours && (
                          <span className="inline-flex items-center gap-1">
                            <Clock size={13} strokeWidth={1.75} />
                            {c.hours}
                          </span>
                        )}
                        {(c.maps_url || c.geo || c.address.en) && (
                          <a
                            href={
                              c.maps_url ||
                              `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                                c.geo
                                  ? `${c.geo.lat},${c.geo.lng}`
                                  : /sri lanka|united kingdom/i.test(c.address.en)
                                    ? c.address.en
                                    : `${c.address.en}, Sri Lanka`,
                              )}`
                            }
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[var(--color-action-text)] hover:underline"
                          >
                            <ExternalLink size={12} strokeWidth={1.75} />
                            {t("contacts.openInMaps")}
                          </a>
                        )}
                      </div>
                    )}
                    {(c.label.si || c.label.ta) && (
                      <div className="flex flex-wrap gap-3 text-xs text-[var(--color-text-muted)]">
                        {c.label.si && (
                          <span className="lang-si">{c.label.si}</span>
                        )}
                        {c.label.ta && (
                          <span className="lang-ta">{c.label.ta}</span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {capabilities.canManageRecords && (
                      <>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => void handleVerifyToday(c)}
                        >
                          <CheckCircle2
                            size={16}
                            strokeWidth={1.75}
                            className="text-[var(--color-semantic-success)]"
                          />
                          {t("actions.verifyToday")}
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => openEdit(c)}
                        >
                          <Edit3 size={16} strokeWidth={1.75} />
                          {t("actions.edit")}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void toggleArchive(c)}
                        >
                          <Archive size={16} strokeWidth={1.75} />
                          {c.status === "archived"
                            ? t("actions.restore")
                            : t("actions.archive")}
                        </Button>
                      </>
                    )}
                    {capabilities.canDelete && (
                      <Button
                        size="sm"
                        variant="danger-ghost"
                        aria-label={`${t("actions.delete")} ${c.label.en}`}
                        onClick={() => setPendingDelete(c)}
                      >
                        <Trash2 size={16} strokeWidth={1.75} />
                        {t("actions.delete")}
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <SideDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editing ? t("contacts.editTitle") : t("contacts.createTitle")}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {possibleDupes.length > 0 && (
            <div className="rounded-[12px] border border-[var(--color-semantic-warning)] bg-[var(--color-semantic-warning-soft)] p-3 text-xs text-[var(--color-semantic-warning)]">
              <div className="flex items-center gap-1.5 font-bold">
                <AlertTriangle size={16} strokeWidth={1.75} />
                {t("contacts.possibleDuplicates")}
              </div>
              <ul className="mt-1 list-disc pl-5">
                {possibleDupes.slice(0, 3).map((d) => (
                  <li key={d.id}>
                    {d.label.en} ({d.value})
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.type")}</span>
                <NativeSelect
                  value={type}
                  onChange={(e) => setType(e.target.value as ContactType)}
                  className={INPUT_CLASS}
                >
                  {ContactTypeSchema.options.map((ct) => (
                    <option key={ct} value={ct}>
                      {ct}
                    </option>
                  ))}
                </NativeSelect>
              </label>
            </div>
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.agency")}</span>
                <NativeSelect
                  value={agencyId}
                  onChange={(e) => setAgencyId(e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="">{t("fields.none")}</option>
                  {agencies.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name.en}
                    </option>
                  ))}
                </NativeSelect>
              </label>
            </div>
          </div>

          <div>
            <label className="block">
              <span className={LABEL_CLASS}>{t("fields.labelEn")} *</span>
              <Input
                required
                value={labelEn}
                onChange={(e) => setLabelEn(e.target.value)}
                className={INPUT_CLASS}
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.labelSi")}</span>
                <Input
                  value={labelSi}
                  onChange={(e) => setLabelSi(e.target.value)}
                  className={`${INPUT_CLASS} lang-si`}
                />
              </label>
            </div>
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.labelTa")}</span>
                <Input
                  value={labelTa}
                  onChange={(e) => setLabelTa(e.target.value)}
                  className={`${INPUT_CLASS} lang-ta`}
                />
              </label>
            </div>
          </div>
          <div>
            <label className="block">
              <span className={LABEL_CLASS}>{t("fields.contactValue")} *</span>
              <Input
                required
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="+94 11 000 0101"
                className={INPUT_CLASS}
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.openingHours")}</span>
                <Input
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
            </div>
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.lastVerified")}</span>
                <Input
                  type="date"
                  value={lastVerified}
                  onChange={(e) => setLastVerified(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
            </div>
          </div>
          <div>
            <label className="block">
              <span className={LABEL_CLASS}>{t("fields.addressEn")}</span>
              <Input
                value={addrEn}
                onChange={(e) => setAddrEn(e.target.value)}
                className={INPUT_CLASS}
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.addressSi")}</span>
                <Input
                  value={addrSi}
                  onChange={(e) => setAddrSi(e.target.value)}
                  className={`${INPUT_CLASS} lang-si`}
                />
              </label>
            </div>
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.addressTa")}</span>
                <Input
                  value={addrTa}
                  onChange={(e) => setAddrTa(e.target.value)}
                  className={`${INPUT_CLASS} lang-ta`}
                />
              </label>
            </div>
          </div>

          <div>
            <label className="block">
              <span className={LABEL_CLASS}>{t("fields.mapsUrl")}</span>
              <Input
                type="url"
                value={mapsUrl}
                onChange={(e) => setMapsUrl(e.target.value)}
                placeholder="https://maps.app.goo.gl/..."
                className={INPUT_CLASS}
              />
            </label>
            <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">
              {t("contacts.mapsUrlHint")}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.latitude")}</span>
                <Input
                  inputMode="decimal"
                  value={latText}
                  onChange={(e) => setLatText(e.target.value)}
                  placeholder="6.9001"
                  className={INPUT_CLASS}
                />
              </label>
            </div>
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.longitude")}</span>
                <Input
                  inputMode="decimal"
                  value={lngText}
                  onChange={(e) => setLngText(e.target.value)}
                  placeholder="79.9182"
                  className={INPUT_CLASS}
                />
              </label>
            </div>
          </div>
          <p className="text-[11px] text-[var(--color-text-muted)]">
            {t("contacts.coordinatesHint")}
          </p>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-border-subtle)]">
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              {t("actions.cancel")}
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? t("states.saving") : t("actions.saveContact")}
            </Button>
          </div>
        </form>
      </SideDrawer>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={t("confirm.deleteTitle", {
          item: pendingDelete?.label.en ?? "",
        })}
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

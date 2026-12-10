import { NativeSelect } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import {
  Combobox,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxPopup,
} from "@/components/ui/combobox";
import { AlertTriangle, Edit3, Plus, Search, X } from "lucide-react";
import {
  ContactTypeSchema,
  SourceTypeSchema,
  type Agency,
  type Contact,
  type ContactType,
  type GuideIndexItem,
  type RequiredDocument,
  type SourceRef,
  type SourceType,
} from "@shared/index";
import { type WithUsage } from "@/services/api";
import {
  Badge,
  Button,
  INPUT_CLASS,
  LABEL_CLASS,
  SideDrawer,
} from "@/components/common/UiPrimitives";
import { useSearchOrCreatePicker } from "@/hooks/useSearchOrCreatePicker";
import { useSharedEntityDrawer } from "@/hooks/useSharedEntityDrawer";
import { useApp } from "@/contexts/appContextStore";
import { roleCapabilities } from "@/services/guidePermissions";

type PickerEntityKind =
  "contacts" | "agencies" | "documents" | "sources" | "guides";

interface SearchOrCreatePickerProps {
  kind: PickerEntityKind;
  label: string;
  placeholder?: string;
  selectedIds: string[];
  onAdd: (id: string) => void;
  onRemove?: (id: string) => void;
  contacts: Array<WithUsage<Contact>>;
  agencies: Array<WithUsage<Agency>>;
  documents: Array<WithUsage<RequiredDocument>>;
  sources: Array<WithUsage<SourceRef>>;
  guides?: GuideIndexItem[];
  onCreatedOrUpdated?: () => void;
  singleSelect?: boolean;
}

const addRecordLabels = {
  agencies: "actions.addAgency",
  contacts: "actions.addContact",
  documents: "actions.addDocument",
  sources: "actions.addSource",
} as const;

export function SearchOrCreatePicker({
  kind,
  label,
  placeholder,
  selectedIds,
  onAdd,
  onRemove,
  contacts,
  agencies,
  documents,
  sources,
  guides = [],
  onCreatedOrUpdated,
  singleSelect = false,
}: SearchOrCreatePickerProps) {
  const { actor } = useApp();
  const canManageRecords = roleCapabilities(actor.role).canManageRecords;
  const {
    query,
    setQuery,
    open,
    setOpen,
    drawerOpen,
    setDrawerOpen,
    editingId,
    notify,
    t,
    resolvedPlaceholder,
    filtered,
    selectedItems,
    openCreateDrawer,
    openEditDrawer,
  } = useSearchOrCreatePicker({
    kind,
    placeholder,
    selectedIds,
    contacts,
    agencies,
    documents,
    sources,
    guides,
  });

  return (
    <div className="space-y-2">
      <label className={LABEL_CLASS}>{label}</label>

      {/* Selected chips */}
      {selectedItems.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedItems.map((item) => {
            if (!item) return null;
            return (
              <span
                key={item.id}
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-subtle)] px-2.5 py-1 text-xs"
              >
                <span className="font-semibold text-[var(--color-text-primary)]">
                  {item.title}
                </span>
                {kind !== "guides" && (
                  <span className="text-[10px] text-[var(--color-text-muted)]">
                    ·{" "}
                    {item.usedInCount === 1
                      ? t("usage.badgeSingle")
                      : t("usage.badge", { count: item.usedInCount })}
                  </span>
                )}
                {kind !== "guides" && canManageRecords && (
                  <button
                    type="button"
                    onClick={() => openEditDrawer(item.id)}
                    aria-label={`${t("actions.edit")} ${item.title}`}
                    className="rounded p-0.5 text-[var(--color-action-text)] hover:bg-[var(--color-bg-active-nav)] cursor-pointer"
                  >
                    <Edit3 size={16} strokeWidth={1.75} />
                  </button>
                )}
                {onRemove && (
                  <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    aria-label={`${t("actions.remove")} ${item.title}`}
                    className="rounded p-0.5 text-[var(--color-text-muted)] hover:text-[var(--color-semantic-danger)] cursor-pointer"
                  >
                    <X size={16} strokeWidth={1.75} />
                  </button>
                )}
              </span>
            );
          })}
        </div>
      )}

      {(!singleSelect || selectedIds.length === 0) && (
        <Combobox
          open={open}
          onOpenChange={setOpen}
          items={[
            ...filtered.map((item) => item.id),
            ...(kind === "guides" || !canManageRecords ? [] : ["__create"]),
          ]}
          filter={null}
          openOnInputClick
          inputValue={query}
          onInputValueChange={(value, details) => {
            if (details.reason === "input-change") {
              setQuery(value);
              setOpen(true);
            }
          }}
          value={null}
          onValueChange={(id: string | null) => {
            if (id === null) return;
            if (id === "__create") {
              openCreateDrawer();
              return;
            }
            onAdd(id);
            setQuery("");
            setOpen(false);
          }}
        >
          <div className="ui-field-shell flex min-h-10 items-center gap-2.5 px-3.5">
            <Search
              size={16}
              strokeWidth={1.5}
              aria-hidden
              className="shrink-0 text-[var(--text-icon)]"
            />
            <ComboboxInput
              data-bare-input=""
              onFocus={() => setOpen(true)}
              placeholder={resolvedPlaceholder}
              aria-label={label}
              className="w-full min-w-0 border-0 bg-transparent text-sm text-[var(--text-body)] placeholder:text-[var(--text-muted)] outline-none shadow-none"
            />
            {open && (
              <button
                type="button"
                aria-label={t("actions.close")}
                className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-[8px] text-[var(--text-icon)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-heading)]"
                onClick={() => setOpen(false)}
              >
                <X size={15} strokeWidth={1.5} />
              </button>
            )}
          </div>
          <ComboboxPopup>
            {filtered.length === 0 && (
              <p className="px-2.5 py-2 text-xs text-[var(--color-text-muted)]">
                {t("empty.noMatches")}
              </p>
            )}
            <ComboboxList>
              {filtered.map((item) => (
                <ComboboxItem
                  key={item.id}
                  value={item.id}
                  disabled={selectedIds.includes(item.id)}
                  className="ui-option"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">
                      {item.title}
                    </span>
                    <span className="block truncate text-xs text-[var(--color-text-muted)]">
                      {item.subtitle}
                    </span>
                  </span>
                  {kind !== "guides" && (
                    <Badge tone="neutral">
                      {t("usage.badgeShort", { count: item.usedInCount })}
                    </Badge>
                  )}
                </ComboboxItem>
              ))}
              {kind !== "guides" && canManageRecords && (
                <ComboboxItem
                  value="__create"
                  className="ui-option justify-start border-t border-[var(--color-border-subtle)] font-medium"
                >
                  <Plus size={16} strokeWidth={1.75} className="shrink-0" />
                  <span className="truncate">
                    {t(addRecordLabels[kind])}
                    {query.trim() ? ` "${query.trim()}"` : ""}
                  </span>
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxPopup>
        </Combobox>
      )}

      {kind !== "guides" && (
        <SharedEntityDrawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          kind={kind}
          initialQuery={query.trim()}
          editingId={editingId}
          contacts={contacts}
          agencies={agencies}
          documents={documents}
          sources={sources}
          onSaved={(savedId) => {
            if (!editingId) {
              onAdd(savedId);
            }
            setQuery("");
            setDrawerOpen(false);
            onCreatedOrUpdated?.();
            notify({
              tone: "success",
              title: editingId
                ? t("msg.sharedUpdated")
                : t("msg.sharedAttached"),
            });
          }}
        />
      )}
    </div>
  );
}

interface SharedEntityDrawerProps {
  open: boolean;
  onClose: () => void;
  kind: Exclude<PickerEntityKind, "guides">;
  initialQuery: string;
  editingId: string | null;
  contacts: Array<WithUsage<Contact>>;
  agencies: Array<WithUsage<Agency>>;
  documents: Array<WithUsage<RequiredDocument>>;
  sources: Array<WithUsage<SourceRef>>;
  onSaved: (id: string) => void;
}

function SharedEntityDrawer({
  open,
  onClose,
  kind,
  initialQuery,
  editingId,
  contacts,
  agencies,
  documents,
  sources,
  onSaved,
}: SharedEntityDrawerProps) {
  const {
    t,
    saving,
    ctType,
    setCtType,
    ctLabelEn,
    setCtLabelEn,
    ctLabelSi,
    setCtLabelSi,
    ctLabelTa,
    setCtLabelTa,
    ctValue,
    setCtValue,
    ctHours,
    setCtHours,
    ctAddrEn,
    setCtAddrEn,
    ctLatText,
    setCtLatText,
    ctLngText,
    setCtLngText,
    ctMapsUrl,
    setCtMapsUrl,
    ctAgencyId,
    setCtAgencyId,
    agNameEn,
    setAgNameEn,
    agNameSi,
    setAgNameSi,
    agNameTa,
    setAgNameTa,
    agWeb,
    setAgWeb,
    agHotline,
    setAgHotline,
    agEmail,
    setAgEmail,
    agHours,
    setAgHours,
    agAddrEn,
    setAgAddrEn,
    agLatText,
    setAgLatText,
    agLngText,
    setAgLngText,
    agMapsUrl,
    setAgMapsUrl,
    docNameEn,
    setDocNameEn,
    docNameSi,
    setDocNameSi,
    docNameTa,
    setDocNameTa,
    docDescEn,
    setDocDescEn,
    docWhereEn,
    setDocWhereEn,
    srcType,
    setSrcType,
    srcTitle,
    setSrcTitle,
    srcUrl,
    setSrcUrl,
    srcRetrieved,
    setSrcRetrieved,
    possibleDuplicates,
    handleSubmit,
  } = useSharedEntityDrawer({
    open,
    kind,
    initialQuery,
    editingId,
    contacts,
    agencies,
    documents,
    sources,
    onSaved,
  });

  return (
    <SideDrawer
      open={open}
      onClose={onClose}
      title={`${editingId ? t("actions.edit") : t("actions.create")} ${kind.slice(0, -1)}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {possibleDuplicates.length > 0 && (
          <div className="rounded-[12px] border border-[var(--color-semantic-warning)] bg-[var(--color-semantic-warning-soft)] p-3 text-xs text-[var(--color-semantic-warning)]">
            <div className="flex items-center gap-1.5 font-bold">
              <AlertTriangle size={16} strokeWidth={1.75} />
              {t("editor.duplicateCheck")}
            </div>
            <ul className="mt-1 list-disc pl-5">
              {possibleDuplicates.slice(0, 3).map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ul>
          </div>
        )}

        {kind === "contacts" && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block">
                  <span className={LABEL_CLASS}>{t("fields.type")}</span>
                  <NativeSelect
                    value={ctType}
                    onChange={(e) => setCtType(e.target.value as ContactType)}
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
                    value={ctAgencyId}
                    onChange={(e) => setCtAgencyId(e.target.value)}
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
                  value={ctLabelEn}
                  onChange={(e) => setCtLabelEn(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block">
                  <span className={LABEL_CLASS}>{t("fields.labelSi")}</span>
                  <Input
                    value={ctLabelSi}
                    onChange={(e) => setCtLabelSi(e.target.value)}
                    className={`${INPUT_CLASS} lang-si`}
                  />
                </label>
              </div>
              <div>
                <label className="block">
                  <span className={LABEL_CLASS}>{t("fields.labelTa")}</span>
                  <Input
                    value={ctLabelTa}
                    onChange={(e) => setCtLabelTa(e.target.value)}
                    className={`${INPUT_CLASS} lang-ta`}
                  />
                </label>
              </div>
            </div>
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>
                  {t("fields.contactValue")} *
                </span>
                <Input
                  required
                  value={ctValue}
                  onChange={(e) => setCtValue(e.target.value)}
                  placeholder="+94 11 000 0101"
                  className={INPUT_CLASS}
                />
              </label>
            </div>
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.openingHours")}</span>
                <Input
                  value={ctHours}
                  onChange={(e) => setCtHours(e.target.value)}
                  placeholder="08:30–16:15"
                  className={INPUT_CLASS}
                />
              </label>
            </div>
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.addressEn")}</span>
                <Input
                  value={ctAddrEn}
                  onChange={(e) => setCtAddrEn(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
            </div>
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.mapsUrl")}</span>
                <Input
                  type="url"
                  value={ctMapsUrl}
                  onChange={(e) => setCtMapsUrl(e.target.value)}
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
                    value={ctLatText}
                    onChange={(e) => setCtLatText(e.target.value)}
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
                    value={ctLngText}
                    onChange={(e) => setCtLngText(e.target.value)}
                    placeholder="79.9182"
                    className={INPUT_CLASS}
                  />
                </label>
              </div>
            </div>
            <p className="text-[11px] text-[var(--color-text-muted)]">
              {t("contacts.coordinatesHint")}
            </p>
          </>
        )}

        {kind === "agencies" && (
          <>
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.nameEn")} *</span>
                <Input
                  required
                  value={agNameEn}
                  onChange={(e) => setAgNameEn(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
            </div>
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.nameSi")}</span>
                <Input
                  value={agNameSi}
                  onChange={(e) => setAgNameSi(e.target.value)}
                  className={`${INPUT_CLASS} lang-si`}
                />
              </label>
            </div>
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.nameTa")}</span>
                <Input
                  value={agNameTa}
                  onChange={(e) => setAgNameTa(e.target.value)}
                  className={`${INPUT_CLASS} lang-ta`}
                />
              </label>
            </div>
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.officialLink")}</span>
                <Input
                  type="url"
                  value={agWeb}
                  onChange={(e) => setAgWeb(e.target.value)}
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
                    value={agHotline}
                    onChange={(e) => setAgHotline(e.target.value)}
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
                    value={agEmail}
                    onChange={(e) => setAgEmail(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
              </div>
            </div>
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.openingHours")}</span>
                <Input
                  value={agHours}
                  onChange={(e) => setAgHours(e.target.value)}
                  placeholder="Weekdays 8:30 a.m.–4:15 p.m."
                  className={INPUT_CLASS}
                />
              </label>
            </div>
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.addressEn")}</span>
                <Input
                  value={agAddrEn}
                  onChange={(e) => setAgAddrEn(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
            </div>
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.mapsUrl")}</span>
                <Input
                  type="url"
                  value={agMapsUrl}
                  onChange={(e) => setAgMapsUrl(e.target.value)}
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
                    value={agLatText}
                    onChange={(e) => setAgLatText(e.target.value)}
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
                    value={agLngText}
                    onChange={(e) => setAgLngText(e.target.value)}
                    placeholder="79.9182"
                    className={INPUT_CLASS}
                  />
                </label>
              </div>
            </div>
            <p className="text-[11px] text-[var(--color-text-muted)]">
              {t("contacts.coordinatesHint")}
            </p>
          </>
        )}

        {kind === "documents" && (
          <>
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.nameEn")} *</span>
                <Input
                  required
                  value={docNameEn}
                  onChange={(e) => setDocNameEn(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block">
                  <span className={LABEL_CLASS}>{t("fields.nameSi")}</span>
                  <Input
                    value={docNameSi}
                    onChange={(e) => setDocNameSi(e.target.value)}
                    className={`${INPUT_CLASS} lang-si`}
                  />
                </label>
              </div>
              <div>
                <label className="block">
                  <span className={LABEL_CLASS}>{t("fields.nameTa")}</span>
                  <Input
                    value={docNameTa}
                    onChange={(e) => setDocNameTa(e.target.value)}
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
                  value={docDescEn}
                  onChange={(e) => setDocDescEn(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
            </div>
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.whereEn")}</span>
                <Input
                  value={docWhereEn}
                  onChange={(e) => setDocWhereEn(e.target.value)}
                  placeholder="Divisional Secretariat"
                  className={INPUT_CLASS}
                />
              </label>
            </div>
          </>
        )}

        {kind === "sources" && (
          <>
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.type")}</span>
                <NativeSelect
                  value={srcType}
                  onChange={(e) => setSrcType(e.target.value as SourceType)}
                  className={INPUT_CLASS}
                >
                  {SourceTypeSchema.options.map((st) => (
                    <option key={st} value={st}>
                      {st.replace("_", " ")}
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
                  value={srcTitle}
                  onChange={(e) => setSrcTitle(e.target.value)}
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
                  value={srcUrl}
                  onChange={(e) => setSrcUrl(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
            </div>
            <div>
              <label className="block">
                <span className={LABEL_CLASS}>{t("fields.lastVerified")}</span>
                <Input
                  type="date"
                  required
                  value={srcRetrieved}
                  onChange={(e) => setSrcRetrieved(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
            </div>
          </>
        )}

        <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-border-subtle)]">
          <Button variant="secondary" onClick={onClose}>
            {t("actions.cancel")}
          </Button>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving
              ? t("states.saving")
              : editingId
                ? t("actions.saveChanges")
                : t("actions.createAndAttach")}
          </Button>
        </div>
      </form>
    </SideDrawer>
  );
}

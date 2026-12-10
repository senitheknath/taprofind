import { NativeSelect } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { AlertTriangle } from "lucide-react";
import {
  ContactTypeSchema,
  SourceTypeSchema,
  type Agency,
  type Contact,
  type ContactType,
  type RequiredDocument,
  type SourceRef,
  type SourceType,
} from "@shared/index";
import type { WithUsage } from "@/services/api";
import {
  Button,
  INPUT_CLASS,
  LABEL_CLASS,
  SideDrawer,
} from "@/components/common/UiPrimitives";
import { useSharedEntityDrawer } from "@/hooks/useSharedEntityDrawer";

export interface SharedEntityDrawerProps {
  open: boolean;
  onClose: () => void;
  kind: "contacts" | "agencies" | "documents" | "sources";
  initialQuery: string;
  editingId: string | null;
  contacts: Array<WithUsage<Contact>>;
  agencies: Array<WithUsage<Agency>>;
  documents: Array<WithUsage<RequiredDocument>>;
  sources: Array<WithUsage<SourceRef>>;
  onSaved: (id: string) => void;
}

export function SharedEntityDrawer({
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

  const drawerTitle =
    kind === "agencies"
      ? editingId
        ? t("agencies.editTitle")
        : t("agencies.createTitle")
      : kind === "contacts"
        ? editingId
          ? t("contacts.editTitle")
          : t("contacts.createTitle")
        : `${editingId ? t("actions.edit") : t("actions.create")} ${kind.slice(0, -1)}`;

  return (
    <SideDrawer open={open} onClose={onClose} title={drawerTitle}>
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

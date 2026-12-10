import type { PickerEntityKind } from "./useSearchOrCreatePicker";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  createId,
  fuzzyMatchScore,
  isSafeGoogleMapsUrl,
  type Agency,
  type Contact,
  type ContactType,
  type RequiredDocument,
  type SourceRef,
  type SourceType,
} from "@shared/index";
import { api, type WithUsage } from "@/services/api";
import { useApp } from "@/contexts/appContextStore";

export interface SharedEntityDrawerProps {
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

export function useSharedEntityDrawer({
  open,
  kind,
  initialQuery,
  editingId,
  contacts,
  agencies,
  documents,
  sources,
  onSaved,
}: Omit<SharedEntityDrawerProps, "onClose">) {
  const { notify, t } = useApp();
  const [saving, setSaving] = useState(false);

  // Contact form fields
  const existingContact = editingId
    ? contacts.find((c) => c.id === editingId)
    : undefined;
  const [ctType, setCtType] = useState<ContactType>(
    existingContact?.type ?? "phone",
  );
  const [ctLabelEn, setCtLabelEn] = useState(
    existingContact?.label.en ?? initialQuery,
  );
  const [ctLabelSi, setCtLabelSi] = useState(existingContact?.label.si ?? "");
  const [ctLabelTa, setCtLabelTa] = useState(existingContact?.label.ta ?? "");
  const [ctValue, setCtValue] = useState(existingContact?.value ?? "");
  const [ctHours, setCtHours] = useState(existingContact?.hours ?? "");
  const [ctAddrEn, setCtAddrEn] = useState(existingContact?.address.en ?? "");
  const [ctLatText, setCtLatText] = useState(
    existingContact?.geo ? String(existingContact.geo.lat) : "",
  );
  const [ctLngText, setCtLngText] = useState(
    existingContact?.geo ? String(existingContact.geo.lng) : "",
  );
  const [ctMapsUrl, setCtMapsUrl] = useState(existingContact?.maps_url ?? "");
  const [ctAgencyId, setCtAgencyId] = useState<string>(
    existingContact?.agency_id ?? "",
  );

  // Agency form fields
  const existingAgency = editingId
    ? agencies.find((a) => a.id === editingId)
    : undefined;
  const [agNameEn, setAgNameEn] = useState(
    existingAgency?.name.en ?? initialQuery,
  );
  const [agNameSi, setAgNameSi] = useState(existingAgency?.name.si ?? "");
  const [agNameTa, setAgNameTa] = useState(existingAgency?.name.ta ?? "");
  const [agWeb, setAgWeb] = useState(existingAgency?.website ?? "");
  const [agHotline, setAgHotline] = useState(existingAgency?.hotline ?? "");
  const [agEmail, setAgEmail] = useState(existingAgency?.email ?? "");
  const [agHours, setAgHours] = useState(existingAgency?.hours ?? "");
  const [agAddrEn, setAgAddrEn] = useState(existingAgency?.address?.en ?? "");
  const [agLatText, setAgLatText] = useState(
    existingAgency?.geo ? String(existingAgency.geo.lat) : "",
  );
  const [agLngText, setAgLngText] = useState(
    existingAgency?.geo ? String(existingAgency.geo.lng) : "",
  );
  const [agMapsUrl, setAgMapsUrl] = useState(existingAgency?.maps_url ?? "");

  // Document form fields
  const existingDoc = editingId
    ? documents.find((d) => d.id === editingId)
    : undefined;
  const [docNameEn, setDocNameEn] = useState(
    existingDoc?.name.en ?? initialQuery,
  );
  const [docNameSi, setDocNameSi] = useState(existingDoc?.name.si ?? "");
  const [docNameTa, setDocNameTa] = useState(existingDoc?.name.ta ?? "");
  const [docDescEn, setDocDescEn] = useState(existingDoc?.description.en ?? "");
  const [docWhereEn, setDocWhereEn] = useState(
    existingDoc?.where_to_get.en ?? "",
  );

  // Source form fields
  const existingSrc = editingId
    ? sources.find((s) => s.id === editingId)
    : undefined;
  const [srcType, setSrcType] = useState<SourceType>(
    existingSrc?.type ?? "official_portal",
  );
  const [srcTitle, setSrcTitle] = useState(existingSrc?.title ?? initialQuery);
  const [srcUrl, setSrcUrl] = useState(existingSrc?.url ?? "https://");
  const [srcRetrieved, setSrcRetrieved] = useState(
    existingSrc?.retrieved_at ?? new Date().toISOString().slice(0, 10),
  );

  const initializedKeyRef = useRef<string | null>(null);

  // Sync form fields once when the drawer opens for a given entity kind/id
  useEffect(() => {
    if (!open) {
      initializedKeyRef.current = null;
      return;
    }
    const initKey = `${kind}:${editingId ?? "new"}:${initialQuery}`;
    if (initializedKeyRef.current === initKey) return;
    initializedKeyRef.current = initKey;

    if (kind === "contacts") {
      const c = editingId
        ? contacts.find((x) => x.id === editingId)
        : undefined;
      setCtType(c?.type ?? "phone");
      setCtLabelEn(c?.label.en ?? initialQuery);
      setCtLabelSi(c?.label.si ?? "");
      setCtLabelTa(c?.label.ta ?? "");
      setCtValue(c?.value ?? "");
      setCtHours(c?.hours ?? "");
      setCtAddrEn(c?.address.en ?? "");
      setCtLatText(c?.geo ? String(c.geo.lat) : "");
      setCtLngText(c?.geo ? String(c.geo.lng) : "");
      setCtMapsUrl(c?.maps_url ?? "");
      setCtAgencyId(c?.agency_id ?? "");
    } else if (kind === "agencies") {
      const a = editingId
        ? agencies.find((x) => x.id === editingId)
        : undefined;
      setAgNameEn(a?.name.en ?? initialQuery);
      setAgNameSi(a?.name.si ?? "");
      setAgNameTa(a?.name.ta ?? "");
      setAgWeb(a?.website ?? "");
      setAgHotline(a?.hotline ?? "");
      setAgEmail(a?.email ?? "");
      setAgHours(a?.hours ?? "");
      setAgAddrEn(a?.address?.en ?? "");
      setAgLatText(a?.geo ? String(a.geo.lat) : "");
      setAgLngText(a?.geo ? String(a.geo.lng) : "");
      setAgMapsUrl(a?.maps_url ?? "");
    } else if (kind === "documents") {
      const d = editingId
        ? documents.find((x) => x.id === editingId)
        : undefined;
      setDocNameEn(d?.name.en ?? initialQuery);
      setDocNameSi(d?.name.si ?? "");
      setDocNameTa(d?.name.ta ?? "");
      setDocDescEn(d?.description.en ?? "");
      setDocWhereEn(d?.where_to_get.en ?? "");
    } else if (kind === "sources") {
      const s = editingId ? sources.find((x) => x.id === editingId) : undefined;
      setSrcType(s?.type ?? "official_portal");
      setSrcTitle(s?.title ?? initialQuery);
      setSrcUrl(s?.url ?? "https://");
      setSrcRetrieved(s?.retrieved_at ?? new Date().toISOString().slice(0, 10));
    }
  }, [
    open,
    editingId,
    kind,
    initialQuery,
    contacts,
    agencies,
    documents,
    sources,
  ]);

  // Duplicate detection warning
  const possibleDuplicates = useMemo(() => {
    if (editingId) return [];
    if (kind === "contacts") {
      const q = `${ctLabelEn} ${ctValue}`.trim();
      if (q.length < 3) return [];
      return contacts
        .filter((c) => fuzzyMatchScore(q, [c.label.en, c.value]) >= 50)
        .map((c) => `${c.label.en} (${c.value})`);
    }
    if (kind === "agencies") {
      if (agNameEn.trim().length < 3) return [];
      return agencies
        .filter((a) => fuzzyMatchScore(agNameEn, [a.name.en, a.hotline]) >= 50)
        .map((a) => a.name.en);
    }
    if (kind === "documents") {
      if (docNameEn.trim().length < 3) return [];
      return documents
        .filter((d) => fuzzyMatchScore(docNameEn, [d.name.en]) >= 50)
        .map((d) => d.name.en);
    }
    if (kind === "sources") {
      if (srcTitle.trim().length < 3) return [];
      return sources
        .filter((s) => fuzzyMatchScore(srcTitle, [s.title, s.url]) >= 55)
        .map((s) => s.title);
    }
    return [];
  }, [
    editingId,
    kind,
    ctLabelEn,
    ctValue,
    agNameEn,
    docNameEn,
    srcTitle,
    contacts,
    agencies,
    documents,
    sources,
  ]);

  const parseGeo = (latRaw: string, lngRaw: string) => {
    const rawLat = latRaw.trim();
    const rawLng = lngRaw.trim();
    if (!rawLat && !rawLng) return { ok: true as const, value: null };
    const lat = Number(rawLat);
    const lng = Number(rawLng);
    const valid =
      rawLat.length > 0 &&
      rawLng.length > 0 &&
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      lat >= -90 &&
      lat <= 90 &&
      lng >= -180 &&
      lng <= 180;
    if (!valid) return { ok: false as const, value: null };
    return { ok: true as const, value: { lat, lng } };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (kind === "contacts") {
      const parsedGeo = parseGeo(ctLatText, ctLngText);
      if (!parsedGeo.ok) {
        notify({
          tone: "error",
          title: t("msg.saveFailed", { item: "contact" }),
          message: t("contacts.invalidCoordinates"),
        });
        return;
      }
      if (ctMapsUrl.trim() && !isSafeGoogleMapsUrl(ctMapsUrl.trim())) {
        notify({
          tone: "error",
          title: t("msg.saveFailed", { item: "contact" }),
          message: t("contacts.invalidMapsUrl"),
        });
        return;
      }
    } else if (kind === "agencies") {
      const parsedGeo = parseGeo(agLatText, agLngText);
      if (!parsedGeo.ok) {
        notify({
          tone: "error",
          title: t("msg.saveFailed", { item: "agency" }),
          message: t("contacts.invalidCoordinates"),
        });
        return;
      }
      if (agMapsUrl.trim() && !isSafeGoogleMapsUrl(agMapsUrl.trim())) {
        notify({
          tone: "error",
          title: t("msg.saveFailed", { item: "agency" }),
          message: t("contacts.invalidMapsUrl"),
        });
        return;
      }
    }
    setSaving(true);
    try {
      if (kind === "contacts") {
        const parsedGeo = parseGeo(ctLatText, ctLngText);
        const payload: Contact = {
          id: editingId || createId("contact"),
          type: ctType,
          agency_id: ctAgencyId || null,
          label: {
            en: ctLabelEn.trim(),
            si: ctLabelSi.trim(),
            ta: ctLabelTa.trim(),
          },
          value: ctValue.trim(),
          hours: ctHours.trim(),
          address: {
            en: ctAddrEn.trim(),
            si: existingContact?.address.si ?? "",
            ta: existingContact?.address.ta ?? "",
          },
          geo: parsedGeo.value,
          maps_url: ctMapsUrl.trim(),
          status: existingContact?.status ?? "active",
          last_verified: new Date().toISOString().slice(0, 10),
        };
        if (editingId) await api.updateContact(editingId, payload);
        else await api.createContact(payload);
        onSaved(payload.id);
      } else if (kind === "agencies") {
        const parsedGeo = parseGeo(agLatText, agLngText);
        const payload: Agency = {
          id: editingId || createId("agency"),
          name: {
            en: agNameEn.trim(),
            si: agNameSi.trim(),
            ta: agNameTa.trim(),
          },
          website: agWeb.trim(),
          hotline: agHotline.trim(),
          email: agEmail.trim(),
          hours: agHours.trim(),
          address: {
            en: agAddrEn.trim(),
            si: existingAgency?.address?.si ?? "",
            ta: existingAgency?.address?.ta ?? "",
          },
          geo: parsedGeo.value,
          maps_url: agMapsUrl.trim(),
          status: existingAgency?.status ?? "active",
        };
        if (editingId) await api.updateAgency(editingId, payload);
        else await api.createAgency(payload);
        onSaved(payload.id);
      } else if (kind === "documents") {
        const payload: RequiredDocument = {
          id: editingId || createId("document"),
          name: {
            en: docNameEn.trim(),
            si: docNameSi.trim(),
            ta: docNameTa.trim(),
          },
          description: {
            en: docDescEn.trim(),
            si: existingDoc?.description.si ?? "",
            ta: existingDoc?.description.ta ?? "",
          },
          where_to_get: {
            en: docWhereEn.trim(),
            si: existingDoc?.where_to_get.si ?? "",
            ta: existingDoc?.where_to_get.ta ?? "",
          },
          get_it_guide_id: existingDoc?.get_it_guide_id ?? null,
          status: existingDoc?.status ?? "active",
        };
        if (editingId) await api.updateDocument(editingId, payload);
        else await api.createDocument(payload);
        onSaved(payload.id);
      } else if (kind === "sources") {
        const payload: SourceRef = {
          id: editingId || createId("source"),
          type: srcType,
          title: srcTitle.trim(),
          url: srcUrl.trim(),
          retrieved_at: srcRetrieved,
          status: existingSrc?.status ?? "active",
        };
        if (editingId) await api.updateSource(editingId, payload);
        else await api.createSource(payload);
        onSaved(payload.id);
      }
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.saveFailed", { item: kind.slice(0, -1) }),
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSaving(false);
    }
  };
  return {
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
  };
}

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  createId,
  fuzzyMatchScore,
  isSafeGoogleMapsUrl,
  type Agency,
  type Contact,
  type ContactType,
} from "@shared/index";
import { api, type WithUsage } from "@/services/api";
import { usesFirebase } from "@/services/backendMode";
import { roleCapabilities } from "@/services/guidePermissions";
import { useApp } from "@/contexts/appContextStore";

export function useContacts() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [contacts, setContacts] = useState<Array<WithUsage<Contact>>>([]);
  const [agencies, setAgencies] = useState<Array<WithUsage<Agency>>>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const agencyFilter = searchParams.get("agency") ?? "all";
  const setAgencyFilter = useCallback(
    (next: string) => {
      const updated = new URLSearchParams(searchParams);
      if (!next || next === "all") updated.delete("agency");
      else updated.set("agency", next);
      setSearchParams(updated, { replace: true });
    },
    [searchParams, setSearchParams],
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<WithUsage<Contact> | null>(null);
  const [pendingDelete, setPendingDelete] = useState<WithUsage<Contact> | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);
  const { actor, notify, t } = useApp();
  const capabilities = roleCapabilities(actor.role);

  // Form state
  const [type, setType] = useState<ContactType>("phone");
  const [agencyId, setAgencyId] = useState("");
  const [labelEn, setLabelEn] = useState("");
  const [labelSi, setLabelSi] = useState("");
  const [labelTa, setLabelTa] = useState("");
  const [value, setValue] = useState("");
  const [hours, setHours] = useState("");
  const [addrEn, setAddrEn] = useState("");
  const [addrSi, setAddrSi] = useState("");
  const [addrTa, setAddrTa] = useState("");
  const [latText, setLatText] = useState("");
  const [lngText, setLngText] = useState("");
  const [mapsUrl, setMapsUrl] = useState("");
  const [lastVerified, setLastVerified] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, aRes] = await Promise.all([
        api.listContacts(),
        api.listAgencies(),
      ]);
      setContacts(cRes.items);
      setAgencies(aRes.items);
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.loadFailed", { items: t("nav.contacts").toLowerCase() }),
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setLoading(false);
    }
  }, [notify, t]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = useCallback(
    (prefillAgencyId?: string) => {
      setEditing(null);
      setType("phone");
      setAgencyId(
        prefillAgencyId !== undefined
          ? prefillAgencyId
          : agencyFilter !== "all"
            ? agencyFilter
            : "",
      );
      setLabelEn("");
      setLabelSi("");
      setLabelTa("");
      setValue("");
      setHours("");
      setAddrEn("");
      setAddrSi("");
      setAddrTa("");
      setLatText("");
      setLngText("");
      setMapsUrl("");
      setLastVerified(new Date().toISOString().slice(0, 10));
      setDrawerOpen(true);
    },
    [agencyFilter],
  );

  useEffect(() => {
    if (searchParams.get("new") !== "1" || !capabilities.canManageRecords) {
      return;
    }
    const targetAgency = searchParams.get("agency") ?? "";
    const updated = new URLSearchParams(searchParams);
    updated.delete("new");
    setSearchParams(updated, { replace: true });
    openCreate(targetAgency);
  }, [
    capabilities.canManageRecords,
    openCreate,
    searchParams,
    setSearchParams,
  ]);

  const openEdit = (c: WithUsage<Contact>) => {
    setEditing(c);
    setType(c.type);
    setAgencyId(c.agency_id ?? "");
    setLabelEn(c.label.en);
    setLabelSi(c.label.si);
    setLabelTa(c.label.ta);
    setValue(c.value);
    setHours(c.hours);
    setAddrEn(c.address.en);
    setAddrSi(c.address.si);
    setAddrTa(c.address.ta);
    setLatText(c.geo ? String(c.geo.lat) : "");
    setLngText(c.geo ? String(c.geo.lng) : "");
    setMapsUrl(c.maps_url ?? "");
    setLastVerified(c.last_verified || new Date().toISOString().slice(0, 10));
    setDrawerOpen(true);
  };

  const possibleDupes = useMemo(() => {
    if (editing) return [];
    const q = `${labelEn} ${value}`.trim();
    if (q.length < 3) return [];
    return contacts.filter(
      (c) => fuzzyMatchScore(q, [c.label.en, c.value]) >= 50,
    );
  }, [editing, labelEn, value, contacts]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawLat = latText.trim();
    const rawLng = lngText.trim();
    let parsedGeo: Contact["geo"] = null;
    if (rawLat || rawLng) {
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
      if (!valid) {
        notify({
          tone: "error",
          title: t("msg.saveFailed", {
            item: t("citizen.contactsTitle").toLowerCase(),
          }),
          message: t("contacts.invalidCoordinates"),
        });
        return;
      }
      parsedGeo = { lat, lng };
    }

    const trimmedMapsUrl = mapsUrl.trim();
    if (trimmedMapsUrl && !isSafeGoogleMapsUrl(trimmedMapsUrl)) {
      notify({
        tone: "error",
        title: t("msg.saveFailed", {
          item: t("citizen.contactsTitle").toLowerCase(),
        }),
        message: t("contacts.invalidMapsUrl"),
      });
      return;
    }

    setSaving(true);
    try {
      const payload: Contact = {
        id: editing?.id ?? createId("contact"),
        type,
        agency_id: agencyId || null,
        label: { en: labelEn.trim(), si: labelSi.trim(), ta: labelTa.trim() },
        value: value.trim(),
        hours: hours.trim(),
        address: { en: addrEn.trim(), si: addrSi.trim(), ta: addrTa.trim() },
        geo: parsedGeo,
        maps_url: trimmedMapsUrl,
        status: editing?.status ?? "active",
        last_verified: lastVerified || new Date().toISOString().slice(0, 10),
      };
      const res = editing
        ? await api.updateContact(editing.id, payload)
        : await api.createContact(payload);
      notify({
        tone: "success",
        title: t("msg.contactSaved"),
        message: res.synced_guides
          ? `Automatically updated ${res.synced_guides} live guide(s).`
          : undefined,
      });
      if (res.sync_warnings?.length) {
        notify({
          tone: "warning",
          title: "Some linked live guides need manual review",
          message: res.sync_warnings[0],
        });
      }
      setDrawerOpen(false);
      load();
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.saveFailed", {
          item: t("citizen.contactsTitle").toLowerCase(),
        }),
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleArchive = async (c: WithUsage<Contact>) => {
    try {
      const nextArchived = c.status !== "archived";
      await api.updateContact(c.id, {
        ...c,
        status: nextArchived ? "archived" : "active",
      });
      notify({
        tone: "success",
        title: nextArchived
          ? t("msg.contactArchived")
          : t("msg.contactRestored"),
      });
      load();
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.updateFailed", {
          item: t("citizen.contactsTitle").toLowerCase(),
        }),
        message: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const handleVerifyToday = async (c: WithUsage<Contact>) => {
    try {
      await api.updateContact(c.id, {
        ...c,
        last_verified: new Date().toISOString().slice(0, 10),
      });
      notify({ tone: "success", title: t("msg.contactVerified") });
      load();
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.updateFailed", {
          item: t("citizen.contactsTitle").toLowerCase(),
        }),
        message: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await api.deleteContact(pendingDelete.id, !usesFirebase);
      notify({
        tone: "success",
        title: usesFirebase
          ? t("msg.movedToTrash")
          : t("msg.contactDeleted"),
      });
      setPendingDelete(null);
      load();
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.deleteFailed", { item: pendingDelete.label.en }),
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setDeleting(false);
    }
  };

  const filtered = useMemo(() => {
    return contacts.filter((c) => {
      if (typeFilter !== "all" && c.type !== typeFilter) return false;
      if (agencyFilter !== "all" && c.agency_id !== agencyFilter) return false;
      if (!query.trim()) return true;
      return (
        fuzzyMatchScore(query, [
          c.label.en,
          c.label.si,
          c.label.ta,
          c.value,
          c.address.en,
          c.address.si,
          c.address.ta,
          c.hours,
        ]) > 0
      );
    });
  }, [contacts, typeFilter, agencyFilter, query]);

  return {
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
  };
}

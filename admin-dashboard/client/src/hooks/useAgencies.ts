import { useCallback, useEffect, useMemo, useState } from "react";
import {
  createId,
  fuzzyMatchScore,
  isSafeGoogleMapsUrl,
  type Agency,
  type Contact,
} from "@shared/index";
import { api, type WithUsage } from "@/services/api";
import { usesFirebase } from "@/services/backendMode";
import { roleCapabilities } from "@/services/guidePermissions";
import { useApp } from "@/contexts/appContextStore";

export function useAgencies() {
  const [agencies, setAgencies] = useState<Array<WithUsage<Agency>>>([]);
  const [contacts, setContacts] = useState<Array<WithUsage<Contact>>>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<WithUsage<Agency> | null>(null);
  const [pendingDelete, setPendingDelete] = useState<WithUsage<Agency> | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);
  const [nameEn, setNameEn] = useState("");
  const [nameSi, setNameSi] = useState("");
  const [nameTa, setNameTa] = useState("");
  const [website, setWebsite] = useState("");
  const [hotline, setHotline] = useState("");
  const [email, setEmail] = useState("");
  const [hours, setHours] = useState("");
  const [addrEn, setAddrEn] = useState("");
  const [addrSi, setAddrSi] = useState("");
  const [addrTa, setAddrTa] = useState("");
  const [latText, setLatText] = useState("");
  const [lngText, setLngText] = useState("");
  const [mapsUrl, setMapsUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const { actor, notify, t } = useApp();
  const capabilities = roleCapabilities(actor.role);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [aRes, cRes] = await Promise.all([
        api.listAgencies(),
        api.listContacts(),
      ]);
      setAgencies(aRes.items);
      setContacts(cRes.items);
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.loadFailed", { items: t("nav.agencies").toLowerCase() }),
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setLoading(false);
    }
  }, [notify, t]);

  useEffect(() => {
    load();
  }, [load]);

  const contactsByAgency = useMemo(() => {
    const map = new Map<string, Array<WithUsage<Contact>>>();
    for (const c of contacts) {
      if (!c.agency_id) continue;
      const list = map.get(c.agency_id) ?? [];
      list.push(c);
      map.set(c.agency_id, list);
    }
    return map;
  }, [contacts]);

  const openCreate = () => {
    setEditing(null);
    setNameEn("");
    setNameSi("");
    setNameTa("");
    setWebsite("");
    setHotline("");
    setEmail("");
    setHours("");
    setAddrEn("");
    setAddrSi("");
    setAddrTa("");
    setLatText("");
    setLngText("");
    setMapsUrl("");
    setDrawerOpen(true);
  };

  const openEdit = (a: WithUsage<Agency>) => {
    setEditing(a);
    setNameEn(a.name.en);
    setNameSi(a.name.si);
    setNameTa(a.name.ta);
    setWebsite(a.website);
    setHotline(a.hotline);
    setEmail(a.email);
    setHours(a.hours ?? "");
    setAddrEn(a.address?.en ?? "");
    setAddrSi(a.address?.si ?? "");
    setAddrTa(a.address?.ta ?? "");
    setLatText(a.geo ? String(a.geo.lat) : "");
    setLngText(a.geo ? String(a.geo.lng) : "");
    setMapsUrl(a.maps_url ?? "");
    setDrawerOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawLat = latText.trim();
    const rawLng = lngText.trim();
    let parsedGeo: Agency["geo"] = null;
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
            item: t("fields.agency").toLowerCase(),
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
          item: t("fields.agency").toLowerCase(),
        }),
        message: t("contacts.invalidMapsUrl"),
      });
      return;
    }

    setSaving(true);
    try {
      const payload: Agency = {
        id: editing?.id ?? createId("agency"),
        name: { en: nameEn.trim(), si: nameSi.trim(), ta: nameTa.trim() },
        website: website.trim(),
        hotline: hotline.trim(),
        email: email.trim(),
        hours: hours.trim(),
        address: { en: addrEn.trim(), si: addrSi.trim(), ta: addrTa.trim() },
        geo: parsedGeo,
        maps_url: trimmedMapsUrl,
        status: editing?.status ?? "active",
      };
      const res = editing
        ? await api.updateAgency(editing.id, payload)
        : await api.createAgency(payload);
      notify({
        tone: "success",
        title: t("msg.agencySaved"),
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
        title: t("msg.saveFailed", { item: t("fields.agency").toLowerCase() }),
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleArchive = async (a: WithUsage<Agency>) => {
    const nextArchived = a.status !== "archived";
    try {
      await api.updateAgency(a.id, {
        ...a,
        status: nextArchived ? "archived" : "active",
      });
      notify({
        tone: "success",
        title: nextArchived ? t("msg.agencyArchived") : t("msg.agencyRestored"),
      });
      load();
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.updateFailed", {
          item: t("fields.agency").toLowerCase(),
        }),
        message: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await api.deleteAgency(pendingDelete.id, !usesFirebase);
      notify({
        tone: "success",
        title: usesFirebase ? t("msg.movedToTrash") : t("msg.agencyDeleted"),
      });
      setPendingDelete(null);
      load();
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.deleteFailed", { item: pendingDelete.name.en }),
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setDeleting(false);
    }
  };

  const filtered = useMemo(() => {
    if (!query.trim()) return agencies;
    return agencies.filter((a) => {
      const linked = contactsByAgency.get(a.id) ?? [];
      return (
        fuzzyMatchScore(query, [
          a.name.en,
          a.name.si,
          a.name.ta,
          a.hotline,
          a.website,
          a.address?.en ?? "",
          a.hours ?? "",
          ...linked.map((c) => `${c.label.en} ${c.value}`),
        ]) > 0
      );
    });
  }, [agencies, contactsByAgency, query]);

  return {
    capabilities,
    contactsByAgency,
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
    saving,
    t,
    openCreate,
    openEdit,
    handleSave,
    toggleArchive,
    confirmDelete,
    filtered,
  };
}

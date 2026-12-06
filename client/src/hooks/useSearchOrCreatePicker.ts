import { useMemo, useState } from "react";
import {
  fuzzyMatchScore,
  type Agency,
  type Contact,
  type GuideIndexItem,
  type RequiredDocument,
  type SourceRef,
} from "@shared/index";
import { type WithUsage } from "@/services/api";
import { useApp } from "@/contexts/appContextStore";

export type PickerEntityKind =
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

export function useSearchOrCreatePicker({
  kind,
  placeholder,
  selectedIds,
  contacts,
  agencies,
  documents,
  sources,
  guides = [],
}: Omit<
  SearchOrCreatePickerProps,
  "label" | "onAdd" | "onRemove" | "onCreatedOrUpdated" | "singleSelect"
>) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const { notify, t } = useApp();
  const resolvedPlaceholder = placeholder ?? t("editor.pickerPlaceholder");

  const entries = useMemo(() => {
    if (kind === "contacts") {
      return contacts
        .filter((c) => c.status !== "archived")
        .map((c) => ({
          id: c.id,
          title: c.label.en,
          subtitle: `${c.type} · ${c.value}`,
          usedInCount: c.used_in_count,
          searchFields: [
            c.label.en,
            c.label.si,
            c.label.ta,
            c.value,
            c.address.en,
            c.address.si,
            c.address.ta,
          ],
        }));
    }
    if (kind === "agencies") {
      return agencies
        .filter((a) => a.status !== "archived")
        .map((a) => ({
          id: a.id,
          title: a.name.en,
          subtitle:
            [a.hotline, a.website].filter(Boolean).join(" · ") ||
            "Government agency",
          usedInCount: a.used_in_count,
          searchFields: [a.name.en, a.name.si, a.name.ta, a.hotline, a.website],
        }));
    }
    if (kind === "documents") {
      return documents
        .filter((d) => d.status !== "archived")
        .map((d) => ({
          id: d.id,
          title: d.name.en,
          subtitle:
            d.where_to_get.en || d.description.en || "Reusable document",
          usedInCount: d.used_in_count,
          searchFields: [
            d.name.en,
            d.name.si,
            d.name.ta,
            d.where_to_get.en,
            d.description.en,
          ],
        }));
    }
    if (kind === "sources") {
      return sources
        .filter((s) => s.status !== "archived")
        .map((s) => ({
          id: s.id,
          title: s.title,
          subtitle: `${s.type.replace("_", " ")} · ${s.url}`,
          usedInCount: s.used_in_count,
          searchFields: [s.title, s.url, s.type],
        }));
    }
    return guides.map((g) => ({
      id: g.id,
      title: g.title,
      subtitle: `${g.category} · ${g.status}`,
      usedInCount: 0,
      searchFields: [g.title, g.slug, g.service_name ?? "", g.category],
    }));
  }, [kind, contacts, agencies, documents, sources, guides]);

  const filtered = useMemo(() => {
    if (!query.trim()) return entries.slice(0, 8);
    return entries
      .map((e) => ({ e, score: fuzzyMatchScore(query, e.searchFields) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10)
      .map((x) => x.e);
  }, [entries, query]);

  const selectedItems = useMemo(
    () =>
      selectedIds.map((id) => entries.find((e) => e.id === id)).filter(Boolean),
    [selectedIds, entries],
  );

  const openCreateDrawer = () => {
    setEditingId(null);
    setDrawerOpen(true);
    setOpen(false);
  };

  const openEditDrawer = (id: string) => {
    setEditingId(id);
    setDrawerOpen(true);
  };

  return {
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
  };
}

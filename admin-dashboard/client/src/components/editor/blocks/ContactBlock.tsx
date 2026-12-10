import { useApp } from "@/contexts/appContextStore";
import { SearchOrCreatePicker } from "@/components/editor/SearchOrCreatePicker";
import type { BlockEditorProps } from "@/components/editor/blocks/BlockSharedTypes";

export function ContactBlock({
  refId,
  onChangeGuide,
  contacts,
  agencies,
  documents,
  sources,
  guides,
  onRefreshCollections,
}: BlockEditorProps) {
  const { t } = useApp();
  const isPlaceholder = refId.startsWith("ct_unassigned_");
  const attached = isPlaceholder
    ? undefined
    : contacts.find((c) => c.id === refId);

  return (
    <div className="space-y-2">
      <SearchOrCreatePicker
        kind="contacts"
        label={t("citizen.contactsTitle")}
        singleSelect
        selectedIds={attached ? [refId] : []}
        onAdd={(newId) => {
          onChangeGuide((prev) => ({
            ...prev,
            contact_ids: (prev.contact_ids ?? []).map((id) =>
              id === refId ? newId : id,
            ),
            block_order: (prev.block_order ?? []).map((b) =>
              b.kind === "contact" && b.ref_id === refId
                ? { ...b, ref_id: newId }
                : b,
            ),
          }));
        }}
        onRemove={() => {
          const placeholder = `ct_unassigned_${Date.now().toString(36)}`;
          onChangeGuide((prev) => ({
            ...prev,
            contact_ids: (prev.contact_ids ?? []).map((id) =>
              id === refId ? placeholder : id,
            ),
            block_order: (prev.block_order ?? []).map((b) =>
              b.kind === "contact" && b.ref_id === refId
                ? { ...b, ref_id: placeholder }
                : b,
            ),
          }));
        }}
        contacts={contacts}
        agencies={agencies}
        documents={documents}
        sources={sources}
        guides={guides}
        onCreatedOrUpdated={onRefreshCollections}
      />
      {attached && (
        <div className="rounded-[10px] bg-[var(--color-bg-canvas)] p-2.5 text-xs text-[var(--color-text-secondary)]">
          <strong className="text-[var(--color-text-primary)]">
            {attached.type.toUpperCase()}
          </strong>
          : {attached.value}
          {attached.hours ? ` · ${attached.hours}` : ""}
        </div>
      )}
    </div>
  );
}

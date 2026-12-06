import { NativeSelect } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import {
  DocumentRequirementSchema,
  type DocumentRequirement,
} from "@shared/index";
import { useApp } from "@/contexts/appContextStore";
import { INPUT_CLASS, LABEL_CLASS } from "@/components/common/UiPrimitives";
import { SearchOrCreatePicker } from "@/components/editor/SearchOrCreatePicker";
import type { BlockEditorProps } from "@/components/editor/blocks/BlockSharedTypes";

export function DocumentBlock({
  refId,
  guide,
  onChangeGuide,
  contacts,
  agencies,
  documents,
  sources,
  guides,
  onRefreshCollections,
}: BlockEditorProps) {
  const { t } = useApp();
  const docEntry = guide.documents.find((d) => d.document_id === refId);
  if (!docEntry) return null;

  const isPlaceholder = refId.startsWith("doc_unassigned_");

  return (
    <div className="space-y-3">
      <SearchOrCreatePicker
        kind="documents"
        label={t("citizen.requiredDocs")}
        singleSelect
        selectedIds={isPlaceholder ? [] : [docEntry.document_id]}
        onAdd={(newDocId) => {
          onChangeGuide((prev) => {
            if (
              prev.documents.some(
                (d) => d.document_id === newDocId && newDocId !== refId,
              )
            ) {
              return prev;
            }
            return {
              ...prev,
              documents: prev.documents.map((d) =>
                d.document_id === refId ? { ...d, document_id: newDocId } : d,
              ),
              block_order: (prev.block_order ?? []).map((b) =>
                b.kind === "document" && b.ref_id === refId
                  ? { ...b, ref_id: newDocId }
                  : b,
              ),
            };
          });
        }}
        onRemove={() => {
          const placeholder = `doc_unassigned_${Date.now().toString(36)}`;
          onChangeGuide((prev) => ({
            ...prev,
            documents: prev.documents.map((d) =>
              d.document_id === refId ? { ...d, document_id: placeholder } : d,
            ),
            block_order: (prev.block_order ?? []).map((b) =>
              b.kind === "document" && b.ref_id === refId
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

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="block">
            <span className={LABEL_CLASS}>{t("fields.requirementLevel")}</span>
            <NativeSelect
              value={docEntry.requirement}
              onChange={(e) => {
                const req = e.target.value as DocumentRequirement;
                onChangeGuide((prev) => ({
                  ...prev,
                  documents: prev.documents.map((d) =>
                    d.document_id === refId ? { ...d, requirement: req } : d,
                  ),
                }));
              }}
              className={INPUT_CLASS}
            >
              {DocumentRequirementSchema.options.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </NativeSelect>
          </label>
        </div>
        <div>
          <label className="block">
            <span className={LABEL_CLASS}>{t("fields.noteKey")}</span>
            <Input
              type="text"
              value={docEntry.note_key ?? ""}
              onChange={(e) =>
                onChangeGuide((prev) => ({
                  ...prev,
                  documents: prev.documents.map((d) =>
                    d.document_id === refId
                      ? { ...d, note_key: e.target.value.trim() || null }
                      : d,
                  ),
                }))
              }
              placeholder="if_damaged_only"
              className={INPUT_CLASS}
            />
          </label>
        </div>
      </div>
    </div>
  );
}

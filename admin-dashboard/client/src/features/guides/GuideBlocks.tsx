import { useEffect, useRef } from "react";
import { DndContext, closestCenter } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import { BLOCK_TYPES } from "@shared/index";
import { Badge, Button } from "@/components/common/UiPrimitives";
import { BLOCK_COMPONENT_MAP } from "@/components/editor/blocks/BlockRegistry";
import { SortableBlockWrapper } from "@/components/editor/blocks/SortableBlockWrapper";

import type { GuideEditorModel } from "./types";

export function GuideBlocks({
  t,
  guide,
  locale,
  activeBlockId,
  setActiveBlockId,
  addMenuOpen,
  setAddMenuOpen,
  contacts,
  agencies,
  documents,
  sources,
  allGuides,
  loadCollections,
  updateGuide,
  sensors,
  blockOrder,
  stepBlocks,
  nonStepSectionGroups,
  handleDragEnd,
  handleAddBlock,
  handleDeleteBlock,
  readiness,
  showValidationErrors,
}: Pick<
  GuideEditorModel,
  | "t"
  | "guide"
  | "locale"
  | "activeBlockId"
  | "setActiveBlockId"
  | "addMenuOpen"
  | "setAddMenuOpen"
  | "contacts"
  | "agencies"
  | "documents"
  | "sources"
  | "allGuides"
  | "loadCollections"
  | "updateGuide"
  | "sensors"
  | "blockOrder"
  | "stepBlocks"
  | "nonStepSectionGroups"
  | "handleDragEnd"
  | "handleAddBlock"
  | "handleDeleteBlock"
  | "readiness"
  | "showValidationErrors"
>) {
  const addMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!addMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (addMenuRef.current && !addMenuRef.current.contains(e.target as Node)) {
        setAddMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAddMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [addMenuOpen, setAddMenuOpen]);
  const renderBlockCard = (
    entry: (typeof blockOrder)[number],
    draggable: boolean,
  ) => {
    const sortableId = `${entry.kind}:${entry.ref_id}`;
    const BlockComp = BLOCK_COMPONENT_MAP[entry.kind];
    const stepObj =
      entry.kind === "step"
        ? guide.steps.find((s) => s.id === entry.ref_id)
        : undefined;
    const blockErrors = showValidationErrors
      ? (readiness?.errors.filter((e) => e.blockId === entry.ref_id) ?? [])
      : [];
    return (
      <SortableBlockWrapper
        key={sortableId}
        sortableId={sortableId}
        kind={entry.kind}
        refId={entry.ref_id}
        stepOrder={stepObj?.order}
        draggable={draggable}
        active={activeBlockId === entry.ref_id}
        onFocusBlock={() => setActiveBlockId(entry.ref_id)}
        onDelete={() => handleDeleteBlock(entry.kind, entry.ref_id)}
      >
        <BlockComp
          refId={entry.ref_id}
          guide={guide}
          locale={locale}
          onChangeGuide={updateGuide}
          contacts={contacts}
          agencies={agencies}
          documents={documents}
          sources={sources}
          guides={allGuides}
          onRefreshCollections={loadCollections}
        />
        {blockErrors.length > 0 && (
          <div className="mt-2 space-y-0.5 border-t border-[var(--color-border-subtle)] pt-2">
            {blockErrors.map((err, idx) => (
              <p
                key={`${err.code}-${idx}`}
                className="text-xs font-medium text-[var(--sem-danger-text)]"
              >
                {err.message}
              </p>
            ))}
          </div>
        )}
      </SortableBlockWrapper>
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-[var(--color-text-primary)]">
          {t("editor.contentBlocks", { count: blockOrder.length })}
        </h2>

        <div ref={addMenuRef} className="relative">
          <Button
            size="sm"
            variant="primary"
            onClick={() => setAddMenuOpen((prev) => !prev)}
            aria-expanded={addMenuOpen}
          >
            <Plus size={16} strokeWidth={1.75} />
            {t("actions.addBlock")}
          </Button>
          {addMenuOpen && (
            <div className="absolute right-0 z-30 mt-1.5 w-56 max-w-[calc(100vw-2rem)] rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-1.5 ">
              {BLOCK_TYPES.map((bt) => (
                <button
                  key={bt.kind}
                  type="button"
                  onClick={() => handleAddBlock(bt.kind)}
                  className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-left hover:bg-[var(--color-bg-surface-subtle)] cursor-pointer"
                >
                  <Badge tone="primary" className="shrink-0">
                    {bt.badge}
                  </Badge>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Steps section (drag-and-drop reordering scoped to steps only) */}
      {stepBlocks.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
            {t("citizen.stepsTitle")}
          </h3>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={stepBlocks.map((b) => `${b.kind}:${b.ref_id}`)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-3">
                {stepBlocks.map((entry) => renderBlockCard(entry, true))}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      )}

      {/* Supporting sections (fixed citizen page layout; not drag-reordered across sections) */}
      {nonStepSectionGroups.map((group) => (
        <div key={group.kind} className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
            {group.title}
          </h3>
          <div className="space-y-3">
            {group.items.map((entry) => renderBlockCard(entry, false))}
          </div>
        </div>
      ))}
    </div>
  );
}

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type MutableRefObject,
  type RefObject,
} from "react";
import {
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import {
  deriveBlockOrder,
  resequenceGuideSteps,
  type BlockKind,
  type Guide,
  type LocaleCode,
} from "@shared/index";
import type { useApp } from "@/contexts/appContextStore";
import {
  addBlockToGuide,
  deleteBlockFromGuide,
} from "@/services/guideBlocks";

type AppCtx = ReturnType<typeof useApp>;

interface UseGuideBlockActionsParams {
  guide: Guide | null;
  editorPaneRef: RefObject<HTMLDivElement | null>;
  localeRef: MutableRefObject<LocaleCode>;
  setGuide: (guide: Guide) => void;
  updateGuide: (updater: (prev: Guide) => Guide) => void;
  markDirty: () => void;
  setActiveBlockId: (id: string | null) => void;
  setAddMenuOpen: (open: boolean) => void;
  setMoreOpen: (open: boolean) => void;
  handleSelectLocale: (nextLoc: LocaleCode) => void;
  notify: AppCtx["notify"];
  t: AppCtx["t"];
}

export function useGuideBlockActions({
  guide,
  editorPaneRef,
  localeRef,
  setGuide,
  updateGuide,
  markDirty,
  setActiveBlockId,
  setAddMenuOpen,
  setMoreOpen,
  handleSelectLocale,
  notify,
  t,
}: UseGuideBlockActionsParams) {
  const addScrollTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (addScrollTimerRef.current !== null) {
        window.clearTimeout(addScrollTimerRef.current);
      }
    };
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const blockOrder = useMemo(
    () => (guide ? deriveBlockOrder(guide) : []),
    [guide],
  );

  const stepBlocks = useMemo(
    () => blockOrder.filter((b) => b.kind === "step"),
    [blockOrder],
  );

  const nonStepSectionGroups = useMemo(
    () =>
      (
        [
          { kind: "callout", title: t("block.callout") },
          { kind: "media", title: t("block.media") },
          { kind: "document", title: t("citizen.requiredDocs") },
          { kind: "fee", title: t("citizen.feesTitle") },
          { kind: "contact", title: t("citizen.contactsTitle") },
          { kind: "faq", title: t("citizen.faqTitle") },
        ] as const
      )
        .map((group) => ({
          ...group,
          items: blockOrder.filter((b) => b.kind === group.kind),
        }))
        .filter((group) => group.items.length > 0),
    [blockOrder, t],
  );

  const scrollToEditorBlock = useCallback(
    (blockId?: string) => {
      if (!blockId) return;
      setActiveBlockId(blockId);
      const el = editorPaneRef.current?.querySelector(
        `[data-block-id="${blockId}"]`,
      );
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    },
    [editorPaneRef, setActiveBlockId],
  );

  const scrollToIssue = useCallback(
    (issue: { field: string; blockId?: string; locale?: LocaleCode }) => {
      if (issue.locale && issue.locale !== localeRef.current) {
        handleSelectLocale(issue.locale);
      }
      if (issue.blockId) {
        window.setTimeout(() => scrollToEditorBlock(issue.blockId), 30);
        return;
      }
      const moreFields: Record<string, string> = {
        slug: "guide-slug",
        processing_time: "guide-proc-time",
        "locales.en-LK.eligibility": "guide-eligibility",
        related: "guide-related",
      };
      const topFields: Record<string, string> = {
        "locales.en-LK.title": "guide-title",
        "locales.si-LK.title": "guide-title",
        "locales.ta-LK.title": "guide-title",
        "locales.en-LK.summary": "guide-summary",
        "locales.si-LK.summary": "guide-summary",
        "locales.ta-LK.summary": "guide-summary",
        service_name: "guide-service",
        agency_ids: "guide-agencies",
        sources: "guide-sources",
      };
      const targetId = topFields[issue.field] ?? moreFields[issue.field];
      if (!targetId) return;
      if (moreFields[issue.field]) setMoreOpen(true);
      window.setTimeout(
        () => {
          const el = document.getElementById(targetId);
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "center" });
            if (
              el instanceof HTMLInputElement ||
              el instanceof HTMLTextAreaElement
            ) {
              el.focus();
            }
          }
        },
        moreFields[issue.field] ? 60 : 30,
      );
    },
    [handleSelectLocale, localeRef, scrollToEditorBlock, setMoreOpen],
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = stepBlocks.findIndex(
      (b) => `${b.kind}:${b.ref_id}` === active.id,
    );
    const newIndex = stepBlocks.findIndex(
      (b) => `${b.kind}:${b.ref_id}` === over.id,
    );
    if (oldIndex < 0 || newIndex < 0) return;

    const reorderedSteps = arrayMove(stepBlocks, oldIndex, newIndex);
    let stepCursor = 0;
    const nextOrder = blockOrder.map((item) =>
      item.kind === "step" ? reorderedSteps[stepCursor++] : item,
    );
    updateGuide((prev) => resequenceGuideSteps(prev, nextOrder));
  };

  const handleAddBlock = (kind: BlockKind) => {
    if (!guide) return;
    setAddMenuOpen(false);
    const result = addBlockToGuide(guide, kind);
    setGuide(result.guide);
    markDirty();
    setActiveBlockId(result.refId);
    if (addScrollTimerRef.current !== null) {
      window.clearTimeout(addScrollTimerRef.current);
    }
    addScrollTimerRef.current = window.setTimeout(() => {
      addScrollTimerRef.current = null;
      scrollToEditorBlock(result.refId);
    }, 60);
  };

  const handleDeleteBlock = (kind: BlockKind, refId: string) => {
    if (!guide) return;
    const previousSnapshot = guide;
    const next = deleteBlockFromGuide(guide, kind, refId);
    setGuide(next);
    markDirty();
    notify({
      tone: "info",
      title: t("msg.blockRemoved"),
      actionLabel: t("actions.undo"),
      onAction: () => {
        setGuide(previousSnapshot);
        markDirty();
      },
    });
  };

  return {
    sensors,
    blockOrder,
    stepBlocks,
    nonStepSectionGroups,
    scrollToIssue,
    handleDragEnd,
    handleAddBlock,
    handleDeleteBlock,
  };
}

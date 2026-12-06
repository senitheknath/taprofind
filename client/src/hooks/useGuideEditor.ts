import { guidePermissions } from "@/services/guidePermissions";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useBlocker, useNavigate, useParams } from "react-router-dom";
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
  formatDurationRange,
  resequenceGuideSteps,
  type Agency,
  type BlockKind,
  type Contact,
  type Guide,
  type GuideIndexItem,
  type LocaleCode,
  type RequiredDocument,
  type SourceRef,
} from "@shared/index";
import {
  ApiError,
  api,
  getPublishErrors,
  type GuideResponse,
  type WithUsage,
} from "@/services/api";
import { useApp } from "@/contexts/appContextStore";
import {
  addBlockToGuide,
  deleteBlockFromGuide,
} from "@/services/guideBlocks";

export function useGuideEditor() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { actor, isOnline, notify, t } = useApp();

  const [guide, setGuide] = useState<Guide | null>(null);
  const [revision, setRevision] = useState<string>("");
  const [hasPublished, setHasPublished] = useState(false);
  const [savedSlug, setSavedSlug] = useState("");
  const [loading, setLoading] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [autoSavePaused, setAutoSavePaused] = useState(false);
  const [saving, setSaving] = useState(false);
  const [workflowPending, setWorkflowPending] = useState(false);
  const [publishErrors, setPublishErrors] = useState<string[]>([]);
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const [locale, setLocale] = useState<LocaleCode>("en-LK");
  const localeRef = useRef<LocaleCode>(locale);
  const notifyRef = useRef(notify);
  const tRef = useRef(t);
  const edits = useRef(0);
  const saveInFlight = useRef(false);
  const workflowInFlight = useRef(false);
  const allowNavigation = useRef(false);
  const addScrollTimerRef = useRef<number | null>(null);

  useEffect(() => {
    localeRef.current = locale;
  }, [locale]);

  useEffect(() => {
    notifyRef.current = notify;
    tRef.current = t;
  }, [notify, t]);

  useEffect(() => {
    return () => {
      if (addScrollTimerRef.current !== null) {
        window.clearTimeout(addScrollTimerRef.current);
      }
    };
  }, []);
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [conflictData, setConflictData] = useState<{
    diskGuide: Guide;
    diskRevision: string;
    transition?: "in_review" | "draft";
  } | null>(null);

  // Friendly duration fields
  const [procTimeDraft, setProcTimeDraft] = useState("");
  const [eligibilityDraft, setEligibilityDraft] = useState("");
  const [searchTermsDraft, setSearchTermsDraft] = useState("");
  const [mistakesDraft, setMistakesDraft] = useState("");

  // Shared collections
  const [contacts, setContacts] = useState<Array<WithUsage<Contact>>>([]);
  const [agencies, setAgencies] = useState<Array<WithUsage<Agency>>>([]);
  const [documents, setDocuments] = useState<
    Array<WithUsage<RequiredDocument>>
  >([]);
  const [sources, setSources] = useState<Array<WithUsage<SourceRef>>>([]);
  const [allGuides, setAllGuides] = useState<GuideIndexItem[]>([]);

  const editorPaneRef = useRef<HTMLDivElement>(null);

  const loadCollections = useCallback(async () => {
    try {
      const [cRes, aRes, dRes, sRes, gRes] = await Promise.all([
        api.listContacts(),
        api.listAgencies(),
        api.listDocuments(),
        api.listSources(),
        api.listGuides(),
      ]);
      setContacts(cRes.items);
      setAgencies(aRes.items);
      setDocuments(dRes.items);
      setSources(sRes.items);
      setAllGuides(gRes.items);
    } catch {
      // non-fatal background refresh error handled elsewhere
    }
  }, []);

  const hydrateFromResponse = useCallback((res: GuideResponse) => {
    const targetLoc = localeRef.current;
    setGuide(res.guide);
    setRevision(res.revision);
    setHasPublished(res.has_published);
    setSavedSlug(res.guide.slug);
    setDirty(false);
    setAutoSavePaused(false);
    setLastSavedAt(Date.now());
    setProcTimeDraft(
      res.guide.processing_time
        ? formatDurationRange(res.guide.processing_time, "en-LK")
        : "",
    );
    const loc = res.guide.locales[targetLoc];
    setEligibilityDraft(loc.eligibility.join("\n"));
    setSearchTermsDraft(loc.search_terms.join(", "));
    setMistakesDraft(loc.common_mistakes.join("\n"));
  }, []);

  const handleSelectLocale = useCallback(
    (nextLoc: LocaleCode) => {
      setLocale(nextLoc);
      if (!guide) return;
      const loc = guide.locales[nextLoc];
      setEligibilityDraft(loc.eligibility.join("\n"));
      setSearchTermsDraft(loc.search_terms.join(", "));
      setMistakesDraft(loc.common_mistakes.join("\n"));
    },
    [guide],
  );

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    Promise.all([api.getGuide(slug), loadCollections()])
      .then(([res]) => {
        if (!active) return;
        hydrateFromResponse(res);
      })
      .catch((err) => {
        if (!active) return;
        notifyRef.current({
          tone: "error",
          title: tRef.current("msg.loadFailed", {
            items: tRef.current("citizen.guideLabel").toLowerCase(),
          }),
          message: err instanceof Error ? err.message : undefined,
        });
        navigate("/guides");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, hydrateFromResponse, loadCollections, navigate]);

  // Tick relative save timestamp every 5s
  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 5000);
    return () => window.clearInterval(id);
  }, []);

  // Warn on tab close with unsaved changes
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  // Block in-app route navigation when dirty (handled by ConfirmDialog)
  const blocker = useBlocker(() => dirty && !allowNavigation.current);

  const navigateAfterSave = useCallback(
    (destination: string, replace = false) => {
      allowNavigation.current = true;
      try {
        navigate(destination, { replace });
      } finally {
        allowNavigation.current = false;
      }
    },
    [navigate],
  );

  const markDirty = useCallback(() => {
    edits.current += 1;
    setDirty(true);
    setAutoSavePaused(false);
  }, []);

  useEffect(() => {
    if (isOnline) setAutoSavePaused(false);
  }, [isOnline]);

  const updateGuide = useCallback(
    (updater: (prev: Guide) => Guide) => {
      setGuide((prev) => (prev ? updater(prev) : prev));
      markDirty();
    },
    [markDirty],
  );

  const performSave = useCallback(
    async (
      options: {
        force?: boolean;
        silent?: boolean;
        transition?: "in_review" | "draft";
      } = {},
    ) => {
      if (!guide || !savedSlug || !isOnline || saveInFlight.current)
        return false;
      if (workflowInFlight.current && !options.silent) return false;
      if (!dirty && !options.transition && !options.force) return true;
      const target = options.transition
        ? {
            ...guide,
            lifecycle: { ...guide.lifecycle, status: options.transition },
          }
        : guide;
      const editAtStart = edits.current;

      saveInFlight.current = true;
      setSaving(true);
      try {
        const res = await api.updateGuide(savedSlug, target, {
          expectedRevision: revision || undefined,
          force: options.force,
        });
        setConflictData(null);
        if (edits.current !== editAtStart) {
          setRevision(res.revision);
          setHasPublished(res.has_published);
          setSavedSlug(res.guide.slug);
          if (options.transition) {
            setGuide(
              (current) =>
                current && { ...current, lifecycle: res.guide.lifecycle },
            );
          }
          return false;
        }
        hydrateFromResponse(res);
        if (options.transition === "in_review") {
          notify({ tone: "success", title: t("msg.guideSubmitted") });
          navigateAfterSave("/review-queue");
        } else if (res.guide.slug !== slug) {
          navigateAfterSave("/guides/" + res.guide.slug, true);
        }
        if (!options.silent) {
          notify({
            tone: "success",
            title: t("msg.guideSaved"),
          });
        }
        return true;
      } catch (err) {
        if (edits.current === editAtStart) setAutoSavePaused(true);
        if (
          err instanceof ApiError &&
          err.status === 409 &&
          err.code === "EDIT_CONFLICT"
        ) {
          const details = err.details as
            { disk_guide?: Guide; disk_revision?: string } | undefined;
          if (details?.disk_guide && details.disk_revision) {
            setConflictData({
              diskGuide: details.disk_guide,
              diskRevision: details.disk_revision,
              transition: options.transition,
            });
          } else {
            notify({
              tone: "error",
              title: t("editor.conflictTitle"),
              message: err.message,
            });
          }
          return false;
        }
        notify({
          tone: "error",
          title: t("msg.saveFailed", {
            item: t("citizen.guideLabel").toLowerCase(),
          }),
          message: err instanceof Error ? err.message : undefined,
        });
        return false;
      } finally {
        saveInFlight.current = false;
        setSaving(false);
      }
    },
    [
      guide,
      savedSlug,
      isOnline,
      dirty,
      slug,
      revision,
      hydrateFromResponse,
      navigateAfterSave,
      notify,
      t,
    ],
  );

  // Autosave drafts every 3 seconds when dirty (for non-published guides)
  useEffect(() => {
    if (
      !dirty ||
      !guide ||
      !isOnline ||
      saving ||
      workflowPending ||
      conflictData ||
      autoSavePaused
    )
      return;
    if (guide.lifecycle.status === "published") return;
    const timer = window.setTimeout(() => {
      void performSave({ silent: true });
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [
    dirty,
    guide,
    isOnline,
    saving,
    workflowPending,
    conflictData,
    autoSavePaused,
    performSave,
  ]);

  // Ctrl+S shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void performSave();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [performSave]);

  // Drag and drop sensors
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

  const scrollToEditorBlock = useCallback((blockId?: string) => {
    if (!blockId) return;
    setActiveBlockId(blockId);
    const el = editorPaneRef.current?.querySelector(
      `[data-block-id="${blockId}"]`,
    );
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, []);

  const langAttr =
    locale === "si-LK" ? "si-LK" : locale === "ta-LK" ? "ta-LK" : "en-LK";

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

  const handleWorkflowTransition = async (
    action: "submit" | "approve" | "draft" | "publish",
  ) => {
    if (!guide || saveInFlight.current || workflowInFlight.current) return;

    workflowInFlight.current = true;
    setWorkflowPending(true);
    try {
      if (action === "submit") {
        await performSave({ transition: "in_review", silent: true });
        return;
      }
      if (action === "draft") {
        if (await performSave({ transition: "draft", silent: true })) {
          notify({ tone: "info", title: t("msg.guideReturned") });
        }
        return;
      }
      if (dirty && !(await performSave({ silent: true }))) return;

      if (action === "approve") {
        const res = await api.approveGuide(guide.id);
        hydrateFromResponse(res);
        notify({ tone: "success", title: t("msg.guideApproved") });
      } else if (action === "publish") {
        const res = await api.publishGuide(guide.id);
        hydrateFromResponse(res);
        notify({
          tone: "success",
          title: t("msg.guidePublished"),
        });
      }
    } catch (err) {
      const errors = getPublishErrors(err);
      if (errors.length) {
        setPublishErrors(errors);
        return;
      }
      notify({
        tone: "error",
        title: t("msg.workflowBlocked"),
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      workflowInFlight.current = false;
      setWorkflowPending(false);
    }
  };

  const permissions = guidePermissions(actor, guide);

  const reloadConflict = () => {
    if (!conflictData) return;
    const { diskGuide, diskRevision } = conflictData;
    hydrateFromResponse({
      guide: diskGuide,
      revision: diskRevision,
      has_published:
        diskGuide.lifecycle.status === "published" ||
        Boolean(diskGuide.lifecycle.first_published_at),
    });
    setConflictData(null);
    notify({ tone: "info", title: t("msg.reloadedDisk") });
  };

  return {
    notify,
    t,
    guide,
    hasPublished,
    loading,
    dirty,
    autoSavePaused,
    isOnline,
    saving: saving || workflowPending,
    workflowPending,
    publishErrors,
    setPublishErrors,
    lastSavedAt,
    nowTick,
    locale,
    activeBlockId,
    setActiveBlockId,
    addMenuOpen,
    setAddMenuOpen,
    moreOpen,
    setMoreOpen,
    slugTouched,
    setSlugTouched,
    conflictData,
    setConflictData,
    reloadConflict,
    procTimeDraft,
    setProcTimeDraft,
    eligibilityDraft,
    setEligibilityDraft,
    searchTermsDraft,
    setSearchTermsDraft,
    mistakesDraft,
    setMistakesDraft,
    contacts,
    agencies,
    documents,
    sources,
    allGuides,
    editorPaneRef,
    loadCollections,
    handleSelectLocale,
    blocker,
    updateGuide,
    performSave,
    sensors,
    blockOrder,
    stepBlocks,
    nonStepSectionGroups,
    langAttr,
    handleDragEnd,
    handleAddBlock,
    handleDeleteBlock,
    handleWorkflowTransition,
    permissions,
  };
}

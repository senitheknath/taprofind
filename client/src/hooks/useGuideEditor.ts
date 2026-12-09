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
  getLocaleTranslationReadiness,
  LOCALE_NAMES,
  resequenceGuideSteps,
  validateGuideReadiness,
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
import { translateGuideWithFirebaseAI } from "@/services/aiTranslate";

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
  const [translating, setTranslating] = useState(false);
  const [showValidationErrors, setShowValidationErrors] = useState(false);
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
    setShowValidationErrors(false);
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
          silent: options.silent,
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

  // Autosave drafts every 15 seconds when dirty (for non-published guides) to conserve Firestore Spark writes
  useEffect(() => {
    if (
      !dirty ||
      !guide ||
      !isOnline ||
      saving ||
      workflowPending ||
      translating ||
      conflictData ||
      autoSavePaused
    )
      return;
    if (guide.lifecycle.status === "published") return;
    const timer = window.setTimeout(() => {
      void performSave({ silent: true });
    }, 15000);
    return () => window.clearTimeout(timer);
  }, [
    dirty,
    guide,
    isOnline,
    saving,
    workflowPending,
    translating,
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

  const readiness = useMemo(
    () =>
      guide
        ? validateGuideReadiness(guide, { agencies, contacts, sources })
        : null,
    [guide, agencies, contacts, sources],
  );

  const translationReadiness = useMemo(
    () =>
      guide
        ? getLocaleTranslationReadiness(guide, locale)
        : { canTranslate: false, reason: null, filledOtherLocales: [] as LocaleCode[] },
    [guide, locale],
  );

  const handleRequestAiTranslate = useCallback(async () => {
    if (!guide || translating || !isOnline) return;
    if (!translationReadiness.canTranslate) return;
    setTranslating(true);
    const previousSnapshot = guide;
    try {
      const result = await translateGuideWithFirebaseAI(guide, locale);
      setGuide(result.guide);
      const cur = result.guide.locales[localeRef.current];
      setEligibilityDraft(cur.eligibility.join("\n"));
      setSearchTermsDraft(cur.search_terms.join(", "));
      setMistakesDraft(cur.common_mistakes.join("\n"));
      markDirty();
      const [t1, t2] = result.targets;
      notify({
        tone: "success",
        title: t("editor.aiTranslateComplete"),
        message: t("editor.aiTranslateDone", {
          first: LOCALE_NAMES[t1],
          second: LOCALE_NAMES[t2],
        }),
        actionLabel: t("actions.undo"),
        onAction: () => {
          setGuide(previousSnapshot);
          const cur = previousSnapshot.locales[localeRef.current];
          setEligibilityDraft(cur.eligibility.join("\n"));
          setSearchTermsDraft(cur.search_terms.join(", "));
          setMistakesDraft(cur.common_mistakes.join("\n"));
          markDirty();
        },
      });
    } catch (err) {
      notify({
        tone: "error",
        title: t("editor.aiTranslateFailed"),
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setTranslating(false);
    }
  }, [guide, translating, isOnline, translationReadiness.canTranslate, locale, markDirty, notify, t]);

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
      window.setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
            el.focus();
          }
        }
      }, moreFields[issue.field] ? 60 : 30);
    },
    [handleSelectLocale, scrollToEditorBlock],
  );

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

    if (
      (action === "submit" || action === "publish") &&
      readiness &&
      readiness.errors.length > 0
    ) {
      setShowValidationErrors(true);
      scrollToIssue(readiness.errors[0]);
      notify({
        tone: "warning",
        title: t("editor.readinessIssues", { count: readiness.errors.length }),
        message: readiness.errors[0].message,
      });
      return;
    }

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
          message: res.unpublished_locales?.length
            ? `Incomplete translation(s) kept private: ${res.unpublished_locales.join(", ")}`
            : undefined,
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
    readiness,
    showValidationErrors,
    translating,
    translationReadiness,
    handleRequestAiTranslate,
  };
}

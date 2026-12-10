import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useBlocker, useNavigate, useParams } from "react-router-dom";
import {
  formatDurationRange,
  validateGuideReadiness,
  type Guide,
  type LocaleCode,
} from "@shared/index";
import { useApp } from "@/contexts/appContextStore";
import { ApiError, api, getPublishErrors, type GuideResponse } from "@/services/api";
import { guidePermissions } from "@/services/guidePermissions";
import { useGuideAiTranslate } from "./useGuideAiTranslate";
import { useGuideBlockActions } from "./useGuideBlockActions";
import { useGuideCollections } from "./useGuideCollections";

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

  useEffect(() => {
    localeRef.current = locale;
  }, [locale]);

  useEffect(() => {
    notifyRef.current = notify;
    tRef.current = t;
  }, [notify, t]);

  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [conflictData, setConflictData] = useState<{
    diskGuide: Guide;
    diskRevision: string;
    transition?: "in_review" | "draft";
  } | null>(null);

  const [procTimeDraft, setProcTimeDraft] = useState("");
  const [eligibilityDraft, setEligibilityDraft] = useState("");
  const [searchTermsDraft, setSearchTermsDraft] = useState("");
  const [mistakesDraft, setMistakesDraft] = useState("");

  const { contacts, agencies, documents, sources, allGuides, loadCollections } =
    useGuideCollections();

  const editorPaneRef = useRef<HTMLDivElement>(null);

  const syncLocaleDrafts = useCallback((target: Guide, targetLoc: LocaleCode) => {
    const loc = target.locales[targetLoc];
    setEligibilityDraft(loc.eligibility.join("\n"));
    setSearchTermsDraft(loc.search_terms.join(", "));
    setMistakesDraft(loc.common_mistakes.join("\n"));
  }, []);

  const hydrateFromResponse = useCallback(
    (res: GuideResponse) => {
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
      syncLocaleDrafts(res.guide, localeRef.current);
    },
    [syncLocaleDrafts],
  );

  const handleSelectLocale = useCallback(
    (nextLoc: LocaleCode) => {
      setLocale(nextLoc);
      if (!guide) return;
      syncLocaleDrafts(guide, nextLoc);
    },
    [guide, syncLocaleDrafts],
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

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 5000);
    return () => window.clearInterval(id);
  }, []);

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
          notify({ tone: "success", title: t("msg.guideSaved") });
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
            | { disk_guide?: Guide; disk_revision?: string }
            | undefined;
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

  const { translating, translationReadiness, handleRequestAiTranslate } =
    useGuideAiTranslate({
      guide,
      locale,
      localeRef,
      isOnline,
      setGuide,
      syncLocaleDrafts,
      markDirty,
      notify,
      t,
    });

  // Autosave drafts every 15 seconds when dirty (for non-published guides)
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

  const {
    sensors,
    blockOrder,
    stepBlocks,
    nonStepSectionGroups,
    scrollToIssue,
    handleDragEnd,
    handleAddBlock,
    handleDeleteBlock,
  } = useGuideBlockActions({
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
  });

  const readiness = useMemo(
    () =>
      guide
        ? validateGuideReadiness(guide, { agencies, contacts, sources })
        : null,
    [guide, agencies, contacts, sources],
  );

  const langAttr =
    locale === "si-LK" ? "si-LK" : locale === "ta-LK" ? "ta-LK" : "en-LK";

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

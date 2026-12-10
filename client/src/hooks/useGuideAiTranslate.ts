import { useCallback, useMemo, useState, type MutableRefObject } from "react";
import {
  getLocaleTranslationReadiness,
  LOCALE_NAMES,
  type Guide,
  type LocaleCode,
} from "@shared/index";
import { translateGuideWithFirebaseAI } from "@/services/aiTranslate";
import type { useApp } from "@/contexts/appContextStore";

type AppCtx = ReturnType<typeof useApp>;

interface UseGuideAiTranslateParams {
  guide: Guide | null;
  locale: LocaleCode;
  localeRef: MutableRefObject<LocaleCode>;
  isOnline: boolean;
  setGuide: (guide: Guide) => void;
  syncLocaleDrafts: (guide: Guide, targetLocale: LocaleCode) => void;
  markDirty: () => void;
  notify: AppCtx["notify"];
  t: AppCtx["t"];
}

export function useGuideAiTranslate({
  guide,
  locale,
  localeRef,
  isOnline,
  setGuide,
  syncLocaleDrafts,
  markDirty,
  notify,
  t,
}: UseGuideAiTranslateParams) {
  const [translating, setTranslating] = useState(false);

  const translationReadiness = useMemo(
    () =>
      guide
        ? getLocaleTranslationReadiness(guide, locale)
        : {
            canTranslate: false,
            reason: null,
            filledOtherLocales: [] as LocaleCode[],
          },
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
      syncLocaleDrafts(result.guide, localeRef.current);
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
          syncLocaleDrafts(previousSnapshot, localeRef.current);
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
  }, [
    guide,
    translating,
    isOnline,
    translationReadiness.canTranslate,
    locale,
    localeRef,
    setGuide,
    syncLocaleDrafts,
    markDirty,
    notify,
    t,
  ]);

  return {
    translating,
    translationReadiness,
    handleRequestAiTranslate,
  };
}

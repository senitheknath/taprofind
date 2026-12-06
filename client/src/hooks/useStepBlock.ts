import { useState } from "react";
import { parseFriendlyAmount, type GuideStep } from "@shared/index";
import { saveImage } from "@/services/mediaSource";
import { useApp } from "@/contexts/appContextStore";
import type { BlockEditorProps } from "@/components/editor/blocks/BlockSharedTypes";

export function useStepBlock({
  refId,
  guide,
  locale,
  onChangeGuide,
}: Omit<
  BlockEditorProps,
  | "contacts"
  | "agencies"
  | "documents"
  | "sources"
  | "guides"
  | "onRefreshCollections"
>) {
  const { notify, t } = useApp();
  const step = guide.steps.find((s) => s.id === refId);
  const [costDraft, setCostDraft] = useState(
    step?.cost ? step.cost.amount : "",
  );
  const [uploading, setUploading] = useState(false);

  if (!step) return null;

  const locContent = guide.locales[locale].steps[step.id] ?? {
    title: "",
    body: "",
    warnings: [],
  };
  const enFallback = guide.locales["en-LK"].steps[step.id];
  const langAttr =
    locale === "si-LK" ? "si-LK" : locale === "ta-LK" ? "ta-LK" : "en-LK";

  const updateStepField = (updater: (s: GuideStep) => GuideStep) => {
    onChangeGuide((prev) => ({
      ...prev,
      steps: prev.steps.map((s) => (s.id === step.id ? updater(s) : s)),
    }));
  };

  const updateLocaleStep = (
    patch: Partial<{ title: string; body: string; warnings: string[] }>,
  ) => {
    onChangeGuide((prev) => {
      const prevLoc = prev.locales[locale];
      const existing = prevLoc.steps[step.id] ?? {
        title: "",
        body: "",
        warnings: [],
      };
      return {
        ...prev,
        locales: {
          ...prev.locales,
          [locale]: {
            ...prevLoc,
            status: prevLoc.status === "missing" ? "draft" : prevLoc.status,
            steps: {
              ...prevLoc.steps,
              [step.id]: { ...existing, ...patch },
            },
          },
        },
      };
    });
  };

  const handleCostBlur = () => {
    const trimmed = costDraft.trim();
    if (!trimmed) {
      updateStepField((s) => ({ ...s, cost: null }));
      return;
    }
    const parsed = parseFriendlyAmount(trimmed);
    if (!parsed) {
      notify({
        tone: "warning",
        title: t("msg.invalidAmount"),
      });
      return;
    }
    setCostDraft(parsed.amount);
    updateStepField((s) => ({ ...s, cost: parsed }));
  };

  const handleSaveImage = async (source: File | string) => {
    setUploading(true);
    try {
      const uploaded = await saveImage(source);
      updateStepField((s) => ({
        ...s,
        media: [
          ...s.media,
          { asset: uploaded.asset, decorative: false, alt: { "en-LK": "" } },
        ],
      }));
      notify({
        tone: "success",
        title: t("msg.imageUploaded"),
        message: uploaded.filename,
      });
      return true;
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.uploadFailed"),
        message: err instanceof Error ? err.message : undefined,
      });
      return false;
    } finally {
      setUploading(false);
    }
  };

  return {
    t,
    step,
    costDraft,
    setCostDraft,
    uploading,
    locContent,
    enFallback,
    langAttr,
    updateStepField,
    updateLocaleStep,
    handleCostBlur,
    handleSaveImage,
  };
}

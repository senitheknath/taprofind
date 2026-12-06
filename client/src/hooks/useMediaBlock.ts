import { useState } from "react";
import { saveImage } from "@/services/mediaSource";
import { useApp } from "@/contexts/appContextStore";
import type { BlockEditorProps } from "@/components/editor/blocks/BlockSharedTypes";

export function useMediaBlock({
  refId,
  guide,
  locale,
  onChangeGuide,
}: Pick<BlockEditorProps, "refId" | "guide" | "locale" | "onChangeGuide">) {
  const { notify, t } = useApp();
  const [uploading, setUploading] = useState(false);
  const mediaItem = (guide.media ?? []).find((m) => m.id === refId);

  const altVal = guide.locales[locale].media_alts?.[refId] ?? "";

  const handleSaveImage = async (source: File | string) => {
    setUploading(true);
    try {
      const uploaded = await saveImage(source);
      onChangeGuide((prev) => ({
        ...prev,
        media: (prev.media ?? []).map((m) =>
          m.id === refId ? { ...m, asset: uploaded.asset } : m,
        ),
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

  return { t, uploading, mediaItem, altVal, handleSaveImage };
}

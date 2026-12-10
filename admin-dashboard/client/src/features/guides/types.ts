import type { Guide } from "@shared/index";
import type { useGuideEditor } from "@/hooks/useGuideEditor";

export type GuideEditorModel = ReturnType<typeof useGuideEditor> & {
  guide: Guide;
};

import { SegmentedControl } from "@/components/ui/segmented-control";
import { Card, StatusBadge } from "@/components/common/UiPrimitives";

import type { GuideEditorModel } from "./types";

export function GuideLocaleControls({
  t,
  guide,
  locale,
  handleSelectLocale,
}: Pick<GuideEditorModel, "t" | "guide" | "locale" | "handleSelectLocale">) {
  return (
    <Card className="p-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <SegmentedControl
            label={t("fields.language")}
            items={(
              [
                { id: "en-LK", label: "EN" },
                { id: "si-LK", label: "සිංහල" },
                { id: "ta-LK", label: "தமிழ்" },
              ] as const
            ).map((item) => ({
              id: item.id,
              label: (
                <span className="flex items-center gap-1.5">
                  {item.label}
                  <StatusBadge status={guide.locales[item.id].status} />
                </span>
              ),
            }))}
            value={locale}
            onChange={handleSelectLocale}
          />
        </div>

        <div role="status" className="flex items-center gap-2 text-xs">
          <span className="font-semibold text-[var(--color-text-secondary)]">
            {t("editor.guideStatus")}
          </span>
          <StatusBadge status={guide.lifecycle.status} />
        </div>
      </div>
    </Card>
  );
}

import { useState } from "react";
import { AlertCircle, Sparkles } from "lucide-react";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Card } from "@/components/common/UiPrimitives";

import type { GuideEditorModel } from "./types";

export function GuideLocaleControls({
  t,
  locale,
  isOnline,
  handleSelectLocale,
  translating,
  translationReadiness,
  handleRequestAiTranslate,
}: Pick<
  GuideEditorModel,
  | "t"
  | "locale"
  | "isOnline"
  | "handleSelectLocale"
  | "translating"
  | "translationReadiness"
  | "handleRequestAiTranslate"
>) {
  const [hintOpen, setHintOpen] = useState(false);
  const isEmptySource = !translationReadiness.canTranslate;
  const tooltipMessage = !isOnline
    ? t("app.offlineBanner")
    : translationReadiness.reason;

  return (
    <Card className="relative z-30 p-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <div inert={translating} className={translating ? "opacity-75" : ""}>
          <SegmentedControl
            label={t("fields.language")}
            items={
              [
                { id: "en-LK", label: "EN" },
                { id: "si-LK", label: "සිංහල" },
                { id: "ta-LK", label: "தமிழ்" },
              ] as const
            }
            value={locale}
            onChange={handleSelectLocale}
          />
        </div>

        <div
          className="relative inline-flex items-center"
          onMouseEnter={() => {
            if (isEmptySource || !isOnline) setHintOpen(true);
          }}
          onMouseLeave={() => setHintOpen(false)}
        >
          <button
            type="button"
            disabled={translating || !isOnline}
            data-translating={translating ? "true" : undefined}
            aria-describedby={
              hintOpen && tooltipMessage ? "ai-translate-hint" : undefined
            }
            onFocus={() => {
              if (isEmptySource || !isOnline) setHintOpen(true);
            }}
            onBlur={() => setHintOpen(false)}
            onClick={() => {
              if (isEmptySource) {
                setHintOpen((open) => !open);
                return;
              }
              void handleRequestAiTranslate();
            }}
            className={`group relative inline-flex h-9 items-center gap-2 overflow-hidden rounded-full px-4 text-xs font-semibold ${
              isEmptySource && !translating
                ? "border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-muted)] transition-colors duration-150 hover:border-[var(--border-strong)] cursor-pointer"
                : `ai-translate-pill border-0 ${translating ? "cursor-wait" : "cursor-pointer"}`
            } disabled:opacity-90`}
          >
            {/* Hover light sheen only while idle & ready (no shimmer while translating) */}
            {!isEmptySource && !translating && (
              <span
                aria-hidden
                className="pointer-events-none absolute inset-0 -translate-x-[120%] bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-500 ease-out group-hover:translate-x-[120%]"
              />
            )}

            <Sparkles
              size={15}
              strokeWidth={1.75}
              className={`relative z-10 transition-transform duration-200 ${
                translating
                  ? "ai-sparkle-pulse"
                  : !isEmptySource
                    ? "group-hover:rotate-12 group-hover:scale-110"
                    : ""
              }`}
            />
            <span className="relative z-10 tracking-[0.01em]">
              {translating
                ? t("editor.aiTranslating")
                : t("editor.aiTranslate")}
            </span>
            {isEmptySource && !translating && (
              <span
                aria-label={tooltipMessage ?? t("editor.aiTranslateEmpty")}
                className="relative z-10 ml-0.5 inline-flex items-center text-[var(--sem-warning-text)]"
              >
                <AlertCircle size={15} strokeWidth={2} />
              </span>
            )}
          </button>

          {hintOpen && tooltipMessage && !translating && (
            <div
              id="ai-translate-hint"
              role="tooltip"
              className="absolute left-0 top-full z-40 mt-2 w-64 max-w-[calc(100vw-3rem)] rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs leading-relaxed text-[var(--text-body)] shadow-[var(--shadow-popover)]"
            >
              <div className="flex items-start gap-2">
                <AlertCircle
                  size={14}
                  strokeWidth={1.75}
                  className="mt-0.5 shrink-0 text-[var(--sem-warning-text)]"
                />
                <span>{tooltipMessage}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}

import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Phone,
} from "lucide-react";
import {
  isSafeHttpUrl,
  type Contact,
  type Guide,
  type GuideStep,
  type LocaleCode,
} from "@shared/index";
import { GuideMediaImage } from "@/components/common/GuideMediaImage";
import { MarkdownView } from "@/utils/MarkdownView";
import { FallbackBadge } from "./CitizenGuideHelpers";

interface CitizenStepsSectionProps {
  sortedSteps: GuideStep[];
  curLoc: Guide["locales"][LocaleCode];
  enLoc: Guide["locales"]["en-LK"];
  locale: LocaleCode;
  collapsedSteps: Record<string, boolean>;
  onToggleStep: (stepId: string, expanded: boolean) => void;
  contactById: Map<string, Contact>;
  pickField: (
    cur?: string,
    en?: string,
  ) => { text: string; isFallback: boolean };
  stepsTitle: string;
  stepLabel: string;
  openOfficial: string;
  enFallback: string;
}

export function CitizenStepsSection({
  sortedSteps,
  curLoc,
  enLoc,
  locale,
  collapsedSteps,
  onToggleStep,
  contactById,
  pickField,
  stepsTitle,
  stepLabel,
  openOfficial,
  enFallback,
}: CitizenStepsSectionProps) {
  if (sortedSteps.length === 0) return null;

  return (
    <section className="space-y-2.5 pt-1">
      <h2 className="px-0.5 text-[16px] font-semibold text-[var(--cz-text-primary)]">
        {stepsTitle}
      </h2>
      <div className="space-y-3">
        {sortedSteps.map((step, idx) => {
          const curStep = curLoc.steps[step.id];
          const enStep = enLoc.steps[step.id];
          const sTitle = pickField(curStep?.title, enStep?.title);
          const sBody = pickField(curStep?.body, enStep?.body);
          const sWarnings =
            curStep?.warnings && curStep.warnings.length > 0
              ? curStep.warnings
              : (enStep?.warnings ?? []);
          const expanded = !collapsedSteps[step.id];

          return (
            <article
              key={step.id}
              className="rounded-[24px] border border-[var(--cz-border-subtle)] bg-[var(--cz-bg-surface)] p-4"
            >
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => onToggleStep(step.id, expanded)}
                className="flex min-h-[40px] w-full cursor-pointer items-center gap-3 text-left"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--cz-action-primary)] text-[12px] font-bold tabular-nums text-[var(--cz-on-primary)]">
                  {idx + 1}
                </span>
                <span className="min-w-0 flex-1 text-[15.5px] font-semibold leading-snug text-[var(--cz-text-primary)]">
                  {sTitle.text || `${stepLabel} ${idx + 1}`}
                  <FallbackBadge show={sTitle.isFallback} label={enFallback} />
                </span>
                {expanded ? (
                  <ChevronDown
                    size={18}
                    strokeWidth={1.9}
                    className="shrink-0 text-[var(--cz-text-muted)]"
                  />
                ) : (
                  <ChevronRight
                    size={18}
                    strokeWidth={1.9}
                    className="shrink-0 text-[var(--cz-text-muted)]"
                  />
                )}
              </button>

              {expanded && (
                <div className="mt-3 space-y-3 pl-10">
                  {sBody.text && (
                    <div className="text-[14px] leading-relaxed text-[var(--cz-text-body)]">
                      <MarkdownView markdown={sBody.text} />
                      {sBody.isFallback && (
                        <span className="mt-1 inline-block">
                          <FallbackBadge show={true} label={enFallback} />
                        </span>
                      )}
                    </div>
                  )}

                  {sWarnings.map((w, wIdx) => (
                    <div
                      key={wIdx}
                      className="flex items-start gap-2 rounded-[10px] border border-[var(--cz-danger-border)] bg-[var(--cz-danger-bg)] p-2.5 text-[12.5px] text-[var(--cz-danger)]"
                    >
                      <AlertTriangle
                        size={15}
                        strokeWidth={2}
                        className="mt-0.5 shrink-0"
                      />
                      <span>{w}</span>
                    </div>
                  ))}

                  {step.media.map((m, mIdx) => {
                    const alt =
                      m.alt?.[locale] ||
                      m.alt?.["en-LK"] ||
                      curLoc.media_alts?.[m.asset] ||
                      enLoc.media_alts?.[m.asset] ||
                      "";
                    return (
                      <GuideMediaImage
                        key={mIdx}
                        asset={m.asset}
                        loading="lazy"
                        decoding="async"
                        alt={
                          m.decorative
                            ? ""
                            : alt || `Step ${idx + 1} illustration`
                        }
                        className="max-h-48 w-full rounded-[12px] border border-[var(--cz-border-subtle)] bg-[var(--cz-bg-inset)] object-contain"
                      />
                    );
                  })}

                  <div className="flex flex-wrap gap-2">
                    {step.link && isSafeHttpUrl(step.link.url) && (
                      <a
                        href={step.link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--cz-action-primary)] px-4 py-1.5 text-[13px] font-semibold text-[var(--cz-on-primary)] hover:bg-[var(--cz-action-primary-hover)]"
                      >
                        <ExternalLink size={14} strokeWidth={2} />
                        <span>{openOfficial}</span>
                      </a>
                    )}

                    {step.contact_ids.map((ctId) => {
                      const ct = contactById.get(ctId);
                      if (!ct) return null;
                      const isTel =
                        ct.type === "phone" ||
                        ct.type === "hotline" ||
                        ct.type === "whatsapp";
                      if (!isTel) return null;
                      return (
                        <a
                          key={ctId}
                          href={`tel:${ct.value.replace(/\s+/g, "")}`}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--cz-bg-field)] px-4 py-1.5 text-[13px] font-semibold tabular-nums text-[var(--cz-text-link)]"
                        >
                          <Phone size={14} strokeWidth={2} />
                          <span>{ct.value}</span>
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

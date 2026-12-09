import { ShieldAlert } from "lucide-react";
import { CitizenPreviewPane } from "@/components/citizen/CitizenPreviewPane";
import { AiProcessingOverlay } from "@/components/ui/ai-processing-overlay";
import { useGuideEditor } from "@/hooks/useGuideEditor";

import { GuideToolbar } from "./GuideToolbar";
import { GuideLocaleControls } from "./GuideLocaleControls";
import { GuideDetails } from "./GuideDetails";
import { GuideBlocks } from "./GuideBlocks";
import { GuideEditorDialogs } from "./GuideEditorDialogs";

export function GuideEditorPage() {
  const model = useGuideEditor();
  const {
    guide,
    loading,
    t,
    permissions,
    editorPaneRef,
    locale,
    contacts,
    agencies,
    documents,
    sources,
    allGuides,
    workflowPending,
    translating,
  } = model;

  if (loading || !guide) {
    return (
      <div className="p-8 text-center text-sm text-[var(--text-muted)]">
        {t("states.loadingGuide")}
      </div>
    );
  }

  const editor = { ...model, guide };

  return (
    <div className="flex flex-col bg-[var(--bg-canvas-inner)] lg:h-full lg:overflow-hidden">
      <GuideToolbar {...editor} />

      {/* Main 2-Pane Split View */}
      <div
        aria-busy={translating}
        className="relative grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12"
      >
        {/* LEFT PANE: Language Card (stays crisp above overlay) + Form & Blocks (blurred when translating) */}
        <div
          ref={editorPaneRef}
          role="region"
          aria-label={t("actions.openEditor")}
          tabIndex={0}
          className={`relative min-h-0 min-w-0 space-y-5 border-[var(--border-subtle)] p-4 focus-visible:outline-offset-[-2px] sm:p-5 lg:col-span-7 lg:border-r ${
            translating
              ? "overflow-hidden"
              : "lg:overflow-y-auto lg:overscroll-y-contain"
          }`}
        >
          {/* Anti-self-approval hint */}
          {guide.lifecycle.status === "in_review" &&
            !permissions.canApprove && (
              <div className="flex items-start gap-2 rounded-[12px] border border-[var(--sem-purple-text)]/30 bg-[var(--sem-purple-bg)] p-3 text-xs text-[var(--sem-purple-text)]">
                <ShieldAlert
                  size={16}
                  strokeWidth={1.5}
                  className="mt-0.5 shrink-0"
                />
                <span>{t("editor.selfApprovalBanner")}</span>
              </div>
            )}

          {/* Crisp above the AI processing overlay (z-30) */}
          <GuideLocaleControls {...editor} />

          {/* Blurred & inert while AI Translate is running */}
          <div inert={workflowPending || translating} className="space-y-5">
            <GuideDetails {...editor} />
            <GuideBlocks {...editor} />
          </div>
        </div>

        {/* RIGHT PANE: Live Interactive Citizen Preview (blurred & inert when translating) */}
        <div
          inert={translating}
          className="min-h-0 min-w-0 border-t border-[var(--border-subtle)] lg:col-span-5 lg:border-t-0"
        >
          <CitizenPreviewPane
            guide={guide}
            locale={locale}
            contacts={contacts}
            agencies={agencies}
            documents={documents}
            sources={sources}
            relatedGuides={allGuides}
          />
        </div>

        {/* Minimal frosted-glass sweep overlay */}
        <AiProcessingOverlay active={translating} statusText="Translating" />
      </div>

      <GuideEditorDialogs {...editor} />
    </div>
  );
}

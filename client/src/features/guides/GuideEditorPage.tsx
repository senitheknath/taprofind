import { ShieldAlert } from "lucide-react";
import { CitizenPreviewPane } from "@/components/citizen/CitizenPreviewPane";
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
    handleSelectLocale,
    contacts,
    agencies,
    documents,
    sources,
    allGuides,
    workflowPending,
  } = model;

  if (loading || !guide) {
    return (
      <div className="p-8 text-center text-sm text-[var(--color-text-muted)]">
        {t("states.loadingGuide")}
      </div>
    );
  }

  const editor = { ...model, guide };

  return (
    <div className="flex flex-col bg-[var(--color-bg-canvas)] lg:h-full lg:overflow-hidden">
      <GuideToolbar {...editor} />

      {/* Main 2-Pane Split View */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
        {/* LEFT PANE: Form + Blocks */}
        <div
          ref={editorPaneRef}
          inert={workflowPending}
          role="region"
          aria-label={t("actions.openEditor")}
          tabIndex={0}
          className="relative min-h-0 min-w-0 space-y-5 border-[var(--color-border-subtle)] p-4 focus-visible:outline-offset-[-2px] sm:p-5 lg:col-span-7 lg:overflow-y-auto lg:overscroll-y-contain lg:border-r"
        >
          {/* Anti-self-approval hint */}
          {guide.lifecycle.status === "in_review" &&
            !permissions.canApprove && (
              <div className="flex items-start gap-2 rounded-[12px] border border-[var(--color-semantic-info-purple)]/40 bg-[var(--color-semantic-info-purple-soft)] p-3 text-xs text-[var(--color-semantic-info-purple)]">
                <ShieldAlert
                  size={16}
                  strokeWidth={1.75}
                  className="mt-0.5 shrink-0"
                />
                <span>{t("editor.selfApprovalBanner")}</span>
              </div>
            )}

          <GuideLocaleControls {...editor} />

          <GuideDetails {...editor} />

          <GuideBlocks {...editor} />
        </div>

        {/* RIGHT PANE: Live Interactive Citizen Preview */}
        <div className="min-h-0 min-w-0 border-t border-[var(--color-border-subtle)] lg:col-span-5 lg:border-t-0">
          <CitizenPreviewPane
            guide={guide}
            locale={locale}
            onLocaleChange={handleSelectLocale}
            contacts={contacts}
            agencies={agencies}
            documents={documents}
            sources={sources}
            relatedGuides={allGuides}
          />
        </div>
      </div>

      <GuideEditorDialogs {...editor} />
    </div>
  );
}

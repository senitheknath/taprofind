import { useState } from "react";
import { Monitor, Smartphone } from "lucide-react";
import type {
  Agency,
  Contact,
  Guide,
  GuideIndexItem,
  LocaleCode,
  RequiredDocument,
  SourceRef,
} from "@shared/index";
import { useApp } from "@/contexts/appContextStore";
import { CitizenGuideView } from "@/components/citizen/CitizenGuideView";

type DeviceViewport = "phone" | "desktop";

interface CitizenPreviewPaneProps {
  guide: Guide;
  locale: LocaleCode;
  onLocaleChange: (loc: LocaleCode) => void;
  contacts: Contact[];
  agencies: Agency[];
  documents: RequiredDocument[];
  sources: SourceRef[];
  relatedGuides: GuideIndexItem[];
}

export function CitizenPreviewPane({
  guide,
  locale,
  onLocaleChange,
  contacts,
  agencies,
  documents,
  sources,
  relatedGuides,
}: CitizenPreviewPaneProps) {
  const [viewport, setViewport] = useState<DeviceViewport>("phone");
  const { t } = useApp();

  const isPhone = viewport === "phone";

  return (
    <div className="flex min-h-0 flex-col bg-[var(--color-bg-canvas)] lg:h-full">
      {/* Top Preview Toolbar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-4 py-2.5">
        {/* Viewport Switcher */}
        <div
          className="inline-flex rounded-[10px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] p-0.5"
          role="group"
          aria-label={t("preview.viewport")}
        >
          {(
            [
              { id: "phone", label: t("preview.phone"), icon: Smartphone },
              { id: "desktop", label: t("preview.desktop"), icon: Monitor },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = viewport === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.label}
                onClick={() => setViewport(item.id)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1 rounded-[8px] px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--color-action-primary)] text-[var(--color-on-primary)]"
                    : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Language Switcher */}
        <div
          className="inline-flex rounded-[10px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] p-0.5"
          role="group"
          aria-label={t("preview.language")}
        >
          {(
            [
              { id: "en-LK", label: "EN" },
              { id: "si-LK", label: "සිංහල" },
              { id: "ta-LK", label: "தமிழ்" },
            ] as const
          ).map((lang) => {
            const active = locale === lang.id;
            return (
              <button
                key={lang.id}
                type="button"
                onClick={() => onLocaleChange(lang.id)}
                aria-pressed={active}
                className={`rounded-[8px] px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--color-action-primary)] text-[var(--color-on-primary)]"
                    : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                }`}
              >
                {lang.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Preview Canvas */}
      <div className="flex min-h-0 flex-1 justify-center p-4 sm:p-6">
        <div
          className={`flex min-h-0 w-full flex-col self-start overflow-hidden border bg-[var(--color-bg-canvas)] lg:max-h-full ${
            isPhone
              ? "max-w-[390px] rounded-[32px] border-[var(--color-border-control)] lg:aspect-[390/844]"
              : "rounded-[16px] border-[var(--color-border-subtle)]"
          }`}
        >
          <div
            role="region"
            aria-label={t("preview.guide")}
            tabIndex={0}
            className="min-h-0 flex-1 focus-visible:outline-offset-[-2px] lg:overflow-y-auto lg:overscroll-y-contain"
          >
            <CitizenGuideView
              guide={guide}
              locale={locale}
              contacts={contacts}
              agencies={agencies}
              documents={documents}
              sources={sources}
              relatedGuides={relatedGuides}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

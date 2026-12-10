import { useState } from "react";
import { Monitor, Moon, Smartphone, Sun } from "lucide-react";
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
type PreviewTheme = "light" | "dark";

interface CitizenPreviewPaneProps {
  guide: Guide;
  locale: LocaleCode;
  contacts: Contact[];
  agencies: Agency[];
  documents: RequiredDocument[];
  sources: SourceRef[];
  relatedGuides: GuideIndexItem[];
}

export function CitizenPreviewPane({
  guide,
  locale,
  contacts,
  agencies,
  documents,
  sources,
  relatedGuides,
}: CitizenPreviewPaneProps) {
  const { theme, t } = useApp();
  const [viewport, setViewport] = useState<DeviceViewport>("phone");
  const [themeOverride, setThemeOverride] = useState<PreviewTheme | null>(null);

  const previewTheme: PreviewTheme =
    themeOverride ?? (theme === "dark" ? "dark" : "light");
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

        {/* Light / Dark Citizen Preview Theme Switcher */}
        <div
          className="inline-flex rounded-[10px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] p-0.5"
          role="group"
          aria-label={t("preview.theme")}
        >
          {(
            [
              { id: "light", label: t("preview.light"), icon: Sun },
              { id: "dark", label: t("preview.dark"), icon: Moon },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = previewTheme === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.label}
                onClick={() => setThemeOverride(item.id)}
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
      </div>

      {/* Preview Canvas */}
      <div className="flex min-h-0 flex-1 justify-center p-4 sm:p-6">
        <div
          data-citizen-theme={previewTheme}
          className={`flex min-h-0 w-full flex-col self-start overflow-hidden border bg-[var(--cz-bg-canvas)] lg:max-h-full ${
            isPhone
              ? "max-w-[390px] rounded-[32px] border-[var(--color-border-control)] shadow-[var(--shadow-card)] lg:aspect-[390/844]"
              : "rounded-[20px] border-[var(--color-border-subtle)] shadow-[var(--shadow-card)]"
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
              viewport={viewport}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

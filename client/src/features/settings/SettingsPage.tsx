import { Moon, Palette, Sun, UserRound } from "lucide-react";
import { Badge, Card } from "@/components/common/UiPrimitives";
import { PageContainer } from "@/components/layout/PageContainer";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useSettings } from "@/hooks/useSettings";

const sectionGrid = "grid min-w-0 sm:grid-cols-[12rem_minmax(0,1fr)]";
const sectionHeading = "flex items-center gap-3 px-4 py-4 sm:px-5";
const sectionIcon =
  "grid size-9 shrink-0 place-items-center rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-subtle)] text-[var(--color-text-secondary)]";
const sectionContent =
  "min-w-0 border-t border-[var(--color-border-subtle)] sm:border-l sm:border-t-0";
const detailRow =
  "flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 sm:px-5";
const detailLabel = "text-sm text-[var(--color-text-secondary)]";

export function SettingsPage() {
  const { actor, theme, setTheme, t, THEME_OPTIONS } = useSettings();
  const themeItems = THEME_OPTIONS.map(({ value, label }) => {
    const Icon = value === "light" ? Sun : Moon;
    return {
      id: value,
      label: (
        <span className="inline-flex items-center gap-1.5">
          <Icon size={16} strokeWidth={1.75} aria-hidden />
          {label}
        </span>
      ),
    };
  });

  return (
    <PageContainer>
      <div className="mx-auto max-w-3xl space-y-5">
        <h1 className="text-balance text-2xl font-semibold">
          {t("nav.settings")}
        </h1>

        <section aria-labelledby="settings-account">
          <Card className={sectionGrid}>
            <div className={sectionHeading}>
              <span className={sectionIcon}>
                <UserRound size={18} strokeWidth={1.75} aria-hidden />
              </span>
              <div>
                <h2
                  id="settings-account"
                  className="text-balance text-sm font-semibold"
                >
                  {t("settings.accountTitle")}
                </h2>
                <span className="text-xs text-[var(--color-text-secondary)]">
                  {t("settings.readOnly")}
                </span>
              </div>
            </div>
            <dl className={sectionContent}>
              <div className={detailRow}>
                <dt className={detailLabel}>{t("fields.officerName")}</dt>
                <dd className="min-w-0 break-all text-sm font-medium">
                  {actor.name}
                </dd>
              </div>
              <div
                className={
                  detailRow + " border-t border-[var(--color-border-subtle)]"
                }
              >
                <dt className={detailLabel}>{t("fields.assignedRole")}</dt>
                <dd>
                  <Badge tone="primary" className="capitalize">
                    {actor.role.replaceAll("_", " ")}
                  </Badge>
                </dd>
              </div>
            </dl>
          </Card>
        </section>

        <section aria-labelledby="settings-appearance">
          <Card className={sectionGrid}>
            <div className={sectionHeading}>
              <span className={sectionIcon}>
                <Palette size={18} strokeWidth={1.75} aria-hidden />
              </span>
              <h2
                id="settings-appearance"
                className="text-balance text-sm font-semibold"
              >
                {t("fields.appearance")}
              </h2>
            </div>
            <div className={sectionContent + " " + detailRow}>
              <span className={detailLabel}>
                {t("settings.systemThemeTitle")}
              </span>
              <SegmentedControl
                label={t("settings.systemThemeTitle")}
                items={themeItems}
                value={theme}
                onChange={setTheme}
              />
            </div>
          </Card>
        </section>
      </div>
    </PageContainer>
  );
}

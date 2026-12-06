import { Menu } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useApp } from "@/contexts/appContextStore";
import type { TranslationKey } from "@/i18n/translations";
import { Button } from "@/components/ui/button";

const sectionNames: Record<string, TranslationKey> = {
  "/": "nav.dashboard",
  "/guides": "nav.guides",
  "/review-queue": "nav.reviewQueue",
  "/contacts": "nav.contacts",
  "/agencies": "nav.agencies",
  "/documents": "nav.documents",
  "/sources": "nav.sources",
  "/media": "nav.media",
  "/reports": "nav.reports",
  "/settings": "nav.settings",
};

export function TopHeader({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { pathname } = useLocation();
  const { t } = useApp();
  const section = sectionNames["/" + pathname.split("/")[1]] ?? "nav.dashboard";
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-3 sm:px-6">
      <div className="flex min-w-0 items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          className="size-11 p-0 lg:hidden"
          aria-label={t("app.openMenu")}
          onClick={onOpenMenu}
        >
          <Menu size={18} strokeWidth={1.75} />
        </Button>
        <span className="truncate text-sm font-medium">{t(section)}</span>
      </div>
    </header>
  );
}

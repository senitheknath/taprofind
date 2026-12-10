import { Menu, Search } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useApp } from "@/contexts/appContextStore";
import type { TranslationKey } from "@/i18n/translations";
import { SidebarBrandLink } from "./Sidebar";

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
  "/trash": "nav.trash",
  "/settings": "nav.settings",
};

/**
 * Compact mobile-only header (< lg). On desktop, pages render their airy
 * 28–32px PageHeader directly inside the rounded shell canvas.
 */
export function TopHeader({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { pathname } = useLocation();
  const { t, setSearchOpen } = useApp();
  const section = sectionNames["/" + pathname.split("/")[1]] ?? "nav.dashboard";

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 sm:px-5 lg:hidden">
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label={t("app.openMenu")}
          className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-[var(--text-icon)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-heading)]"
        >
          <Menu size={20} strokeWidth={1.5} />
        </button>
        <SidebarBrandLink collapsed={false} />
        <span className="hidden text-xs text-[var(--text-muted)] sm:inline">
          /
        </span>
        <span className="hidden truncate text-sm font-medium text-[var(--text-heading)] sm:inline">
          {t(section)}
        </span>
      </div>

      <button
        type="button"
        onClick={() => setSearchOpen(true)}
        aria-label={t("app.quickSearch")}
        className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-[var(--text-icon)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-heading)]"
      >
        <Search size={18} strokeWidth={1.5} />
      </button>
    </header>
  );
}

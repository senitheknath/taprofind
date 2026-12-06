import { NavLink } from "react-router-dom";
import {
  AlertTriangle,
  Building2,
  ClipboardCheck,
  FileCheck2,
  FileText,
  Home,
  Image,
  Link2,
  LogOut,
  Phone,
  Search,
  Settings,
  User,
} from "lucide-react";
import { useAuth } from "@/features/auth/authContextStore";
import { useApp } from "@/contexts/appContextStore";
import { BrandLogo } from "@/components/common/BrandLogo";
import { Button } from "@/components/ui/button";

const navigation = [
  [
    { to: "/", label: "nav.dashboard", icon: Home },
    { to: "/guides", label: "nav.guides", icon: FileText },
    { to: "/review-queue", label: "nav.reviewQueue", icon: ClipboardCheck },
  ],
  [
    { to: "/contacts", label: "nav.contacts", icon: Phone },
    { to: "/agencies", label: "nav.agencies", icon: Building2 },
    { to: "/documents", label: "nav.documents", icon: FileCheck2 },
    { to: "/sources", label: "nav.sources", icon: Link2 },
    { to: "/media", label: "nav.media", icon: Image },
  ],
  [
    { to: "/reports", label: "nav.reports", icon: AlertTriangle },
    { to: "/settings", label: "nav.settings", icon: Settings },
  ],
] as const;

export function SidebarBrandLink({ onClick }: { onClick?: () => void }) {
  const { t } = useApp();
  return (
    <NavLink
      to="/"
      className="flex min-w-0 items-center gap-2.5 text-[var(--color-logo)]"
      onClick={onClick}
      aria-label={t("nav.dashboard")}
    >
      <BrandLogo size={22} variant="main" />
      <BrandLogo size={17} variant="horizontal" decorative={false} />
    </NavLink>
  );
}

export function Sidebar({
  onNavigate,
  showBrand = true,
}: {
  onNavigate?: () => void;
  showBrand?: boolean;
}) {
  const { actor, t, setSearchOpen } = useApp();
  const { logout } = useAuth();
  const roleLabel = actor.role.replace(/_/g, " ");
  return (
    <div className="flex h-full min-h-0 flex-col">
      {showBrand && (
        <div className="flex h-14 shrink-0 items-center border-b border-[var(--color-border-subtle)] px-4">
          <SidebarBrandLink onClick={onNavigate} />
        </div>
      )}
      <nav
        aria-label={t("app.primaryNav")}
        className="min-h-0 flex-1 space-y-3 overflow-y-auto p-2"
      >
        <Button
          variant="secondary"
          size="sm"
          className="min-h-11 w-full justify-start gap-2.5 px-2.5 lg:min-h-9"
          onClick={() => {
            onNavigate?.();
            setSearchOpen(true);
          }}
          aria-keyshortcuts="Control+k Meta+k"
        >
          <Search size={16} strokeWidth={1.75} />
          <span className="flex-1 text-left">{t("app.quickSearch")}</span>
          <kbd
            aria-hidden
            className="rounded border border-[var(--color-border-subtle)] px-1.5 font-sans text-[11px] text-[var(--color-text-muted)]"
          >
            Ctrl+K
          </kbd>
        </Button>
        {navigation.map((section, index) => (
          <div
            key={section[0].to}
            className={
              index
                ? "space-y-0.5 border-t border-[var(--color-border-subtle)] pt-3"
                : "space-y-0.5"
            }
          >
            {section.map(({ to, label, icon: Icon }) => (
              <NavLink
                to={to}
                end={to === "/"}
                key={to}
                onClick={onNavigate}
                className={({ isActive }) =>
                  "flex min-h-11 items-center gap-2.5 rounded-md px-2.5 text-sm lg:min-h-9 " +
                  (isActive
                    ? "bg-[var(--color-bg-active-nav)] font-semibold text-[var(--color-action-text)]"
                    : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)]")
                }
              >
                <Icon size={16} strokeWidth={1.75} className="shrink-0" />
                <span>{t(label)}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="flex shrink-0 items-center gap-1 border-t border-[var(--color-border-subtle)] px-2 py-2">
        <NavLink
          to="/settings"
          onClick={onNavigate}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md p-2 hover:bg-[var(--color-bg-active-nav)]"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-md border border-[var(--color-border-subtle)]">
            <User size={16} strokeWidth={1.75} />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">
              {actor.name || t("fields.officerName")}
            </span>
            <span className="block truncate text-xs capitalize text-[var(--color-text-muted)]">
              {roleLabel}
            </span>
          </span>
        </NavLink>
        <Button
          variant="ghost"
          size="sm"
          className="size-10 p-0 lg:size-8"
          title={t("auth.signOut")}
          aria-label={t("auth.signOut")}
          onClick={() => {
            onNavigate?.();
            void logout();
          }}
        >
          <LogOut size={16} strokeWidth={1.75} />
        </Button>
      </div>
    </div>
  );
}

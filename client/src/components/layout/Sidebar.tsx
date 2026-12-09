import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import {
  BarChart3,
  Bell,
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
  Trash2,
} from "lucide-react";
import { useAuth } from "@/features/auth/authContextStore";
import { useApp } from "@/contexts/appContextStore";
import { roleCapabilities } from "@/services/guidePermissions";
import { BrandLogo } from "@/components/common/BrandLogo";
import type { TranslationKey } from "@/i18n/translations";

type NavItem = {
  to: string;
  label: TranslationKey;
  icon: typeof Home;
};

const coreNav: NavItem[] = [
  { to: "/", label: "nav.dashboard", icon: Home },
  { to: "/guides", label: "nav.guides", icon: FileText },
  { to: "/review-queue", label: "nav.reviewQueue", icon: ClipboardCheck },
];

const libraryNav: NavItem[] = [
  { to: "/contacts", label: "nav.contacts", icon: Phone },
  { to: "/agencies", label: "nav.agencies", icon: Building2 },
  { to: "/documents", label: "nav.documents", icon: FileCheck2 },
  { to: "/sources", label: "nav.sources", icon: Link2 },
  { to: "/media", label: "nav.media", icon: Image },
];

function getInitials(name?: string): string {
  if (!name?.trim()) return "TF";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function SidebarBrandLink({
  collapsed = false,
  onClick,
}: {
  collapsed?: boolean;
  onClick?: () => void;
}) {
  const { t } = useApp();
  return (
    <NavLink
      to="/"
      onClick={onClick}
      aria-label={t("nav.dashboard")}
      title={t("app.name")}
      className={
        collapsed
          ? "mx-auto flex size-10 items-center justify-center rounded-[12px] bg-[var(--logo-tile-bg)] shadow-[var(--shadow-control)] transition-transform duration-150 hover:scale-[1.03]"
          : "flex min-w-0 items-center gap-2.5 text-[var(--logo-color)]"
      }
    >
      {collapsed ? (
        <BrandLogo size={22} variant="main" surface="dark" />
      ) : (
        <>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--logo-tile-bg)] shadow-[var(--shadow-control)]">
            <BrandLogo size={18} variant="main" surface="dark" />
          </span>
          <BrandLogo size={18} variant="horizontal" decorative={false} />
        </>
      )}
    </NavLink>
  );
}

export function Sidebar({
  collapsed = false,
  onNavigate,
  showBrand = true,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
  showBrand?: boolean;
}) {
  const { actor, t, setSearchOpen } = useApp();
  const { logout } = useAuth();
  const capabilities = roleCapabilities(actor.role);
  const roleLabel = actor.role.replace(/_/g, " ");
  const initials = getInitials(actor.name);

  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!accountOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (
        accountRef.current &&
        !accountRef.current.contains(event.target as Node)
      ) {
        setAccountOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setAccountOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [accountOpen]);

  const systemNav: NavItem[] = capabilities.canDelete
    ? [
        { to: "/reports", label: "nav.reports", icon: BarChart3 },
        { to: "/trash", label: "nav.trash", icon: Trash2 },
      ]
    : [{ to: "/reports", label: "nav.reports", icon: BarChart3 }];

  const navSections = [coreNav, libraryNav, systemNav];

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--bg-surface)]">
      {showBrand && (
        <div
          className={
            collapsed
              ? "flex h-[72px] shrink-0 items-center justify-center px-2"
              : "flex h-[72px] shrink-0 items-center px-4"
          }
        >
          <SidebarBrandLink collapsed={collapsed} onClick={onNavigate} />
        </div>
      )}

      {/* Middle Primary Navigation */}
      <nav
        aria-label={t("app.primaryNav")}
        className={
          collapsed
            ? "min-h-0 flex-1 space-y-2 overflow-y-auto px-2 py-1"
            : "min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-1"
        }
      >
        {navSections.map((section, sectionIndex) => (
          <div
            key={section[0].to}
            className={
              sectionIndex > 0
                ? "space-y-1 border-t border-[var(--border-subtle)] pt-2.5"
                : "space-y-1"
            }
          >
            {section.map(({ to, label, icon: Icon }) => (
              <NavLink
                to={to}
                end={to === "/"}
                key={to}
                onClick={onNavigate}
                title={collapsed ? t(label) : undefined}
                aria-label={t(label)}
                className={({ isActive }) =>
                  (collapsed
                    ? "mx-auto flex size-10 items-center justify-center rounded-[12px] transition-colors duration-150 "
                    : "flex h-10 w-full items-center gap-3 rounded-[12px] px-3 text-sm transition-colors duration-150 ") +
                  (isActive
                    ? "bg-[var(--bg-active-nav)] font-medium text-[var(--text-icon-active)]"
                    : "text-[var(--text-icon)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-heading)]")
                }
              >
                <Icon size={20} strokeWidth={1.5} className="shrink-0" />
                {!collapsed && <span className="truncate">{t(label)}</span>}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      {/* Bottom Utility Rail (Search, Notifications/Reviews, Settings, User Avatar) */}
      <div
        className={
          collapsed
            ? "shrink-0 space-y-1.5 border-t border-[var(--border-subtle)] px-2 py-3"
            : "shrink-0 space-y-1 border-t border-[var(--border-subtle)] px-3 py-3"
        }
      >
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            setSearchOpen(true);
          }}
          title={collapsed ? `${t("app.quickSearch")} (Ctrl+K)` : undefined}
          aria-label={t("app.quickSearch")}
          aria-keyshortcuts="Control+k Meta+k"
          className={
            (collapsed
              ? "mx-auto flex size-10 items-center justify-center rounded-[12px] "
              : "flex h-10 w-full items-center gap-3 rounded-[12px] px-3 text-sm ") +
            "cursor-pointer text-[var(--text-icon)] transition-colors duration-150 hover:bg-[var(--bg-hover)] hover:text-[var(--text-heading)]"
          }
        >
          <Search size={20} strokeWidth={1.5} className="shrink-0" />
          {!collapsed && (
            <>
              <span className="flex-1 truncate text-left">
                {t("app.quickSearch")}
              </span>
              <kbd
                aria-hidden
                className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-1.5 py-0.5 font-sans text-[11px] text-[var(--text-muted)]"
              >
                Ctrl+K
              </kbd>
            </>
          )}
        </button>

        <NavLink
          to="/review-queue"
          onClick={onNavigate}
          title={collapsed ? t("nav.reviewQueue") : undefined}
          aria-label={t("nav.reviewQueue")}
          className={({ isActive }) =>
            (collapsed
              ? "mx-auto flex size-10 items-center justify-center rounded-[12px] transition-colors duration-150 "
              : "flex h-10 w-full items-center gap-3 rounded-[12px] px-3 text-sm transition-colors duration-150 ") +
            (isActive
              ? "bg-[var(--bg-active-nav)] font-medium text-[var(--text-icon-active)]"
              : "text-[var(--text-icon)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-heading)]")
          }
        >
          <Bell size={20} strokeWidth={1.5} className="shrink-0" />
          {!collapsed && (
            <span className="truncate">{t("nav.reviewQueue")}</span>
          )}
        </NavLink>

        <NavLink
          to="/settings"
          onClick={onNavigate}
          title={collapsed ? t("nav.settings") : undefined}
          aria-label={t("nav.settings")}
          className={({ isActive }) =>
            (collapsed
              ? "mx-auto flex size-10 items-center justify-center rounded-[12px] transition-colors duration-150 "
              : "flex h-10 w-full items-center gap-3 rounded-[12px] px-3 text-sm transition-colors duration-150 ") +
            (isActive
              ? "bg-[var(--bg-active-nav)] font-medium text-[var(--text-icon-active)]"
              : "text-[var(--text-icon)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-heading)]")
          }
        >
          <Settings size={20} strokeWidth={1.5} className="shrink-0" />
          {!collapsed && <span className="truncate">{t("nav.settings")}</span>}
        </NavLink>

        {/* User Avatar + Account Menu */}
        <div ref={accountRef} className="relative pt-1">
          {collapsed ? (
            <>
              <button
                type="button"
                onClick={() => setAccountOpen((prev) => !prev)}
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                aria-label={actor.name || t("fields.officerName")}
                title={`${actor.name || t("fields.officerName")} (${roleLabel})`}
                className="mx-auto flex size-9 cursor-pointer items-center justify-center rounded-full border border-[var(--brand-tint-border)] bg-[var(--brand-tint-bg)] text-xs font-semibold text-[var(--brand-tint-fg)] transition-colors duration-150 hover:bg-[var(--brand-tint-hover)]"
              >
                {initials}
              </button>

              {accountOpen && (
                <div
                  role="menu"
                  className="absolute bottom-0 left-[calc(100%+12px)] z-50 w-56 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 shadow-[var(--shadow-popover)]"
                >
                  <div className="border-b border-[var(--border-subtle)] px-2.5 py-2">
                    <div className="truncate text-sm font-semibold text-[var(--text-heading)]">
                      {actor.name || t("fields.officerName")}
                    </div>
                    <div className="truncate text-xs capitalize text-[var(--text-muted)]">
                      {roleLabel}
                    </div>
                  </div>
                  <div className="mt-1 space-y-0.5">
                    <NavLink
                      to="/settings"
                      role="menuitem"
                      onClick={() => {
                        setAccountOpen(false);
                        onNavigate?.();
                      }}
                      className="flex h-9 items-center gap-2.5 rounded-[8px] px-2.5 text-sm text-[var(--text-body)] transition-colors hover:bg-[var(--bg-hover)]"
                    >
                      <Settings
                        size={16}
                        strokeWidth={1.5}
                        className="text-[var(--text-icon)]"
                      />
                      <span>{t("nav.settings")}</span>
                    </NavLink>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountOpen(false);
                        onNavigate?.();
                        void logout();
                      }}
                      className="flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 text-sm text-[var(--sem-danger-text)] transition-colors hover:bg-[var(--sem-danger-bg)]"
                    >
                      <LogOut size={16} strokeWidth={1.5} />
                      <span>{t("auth.signOut")}</span>
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="flex items-center gap-2 rounded-[12px] p-1.5">
              <NavLink
                to="/settings"
                onClick={onNavigate}
                className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[10px] p-1 transition-colors hover:bg-[var(--bg-hover)]"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-[var(--brand-tint-border)] bg-[var(--brand-tint-bg)] text-xs font-semibold text-[var(--brand-tint-fg)]">
                  {initials}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-[var(--text-heading)]">
                    {actor.name || t("fields.officerName")}
                  </span>
                  <span className="block truncate text-xs capitalize text-[var(--text-muted)]">
                    {roleLabel}
                  </span>
                </span>
              </NavLink>
              <button
                type="button"
                title={t("auth.signOut")}
                aria-label={t("auth.signOut")}
                onClick={() => {
                  onNavigate?.();
                  void logout();
                }}
                className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-[var(--text-icon)] transition-colors hover:bg-[var(--sem-danger-bg)] hover:text-[var(--sem-danger-text)]"
              >
                <LogOut size={16} strokeWidth={1.5} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

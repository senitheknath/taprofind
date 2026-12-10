import { lazy, Suspense, useState, type ReactNode } from "react";
import { ChevronsLeft, ChevronsRight } from "lucide-react";
import { useApp } from "@/contexts/appContextStore";
import { Dialog } from "@/components/ui/dialog";
import { ToastViewport } from "@/components/common/UiPrimitives";
import { Sidebar, SidebarBrandLink } from "./Sidebar";
import { TopHeader } from "./TopHeader";

const SIDEBAR_STORAGE_KEY = "taprofind_sidebar_expanded_v1";

const GlobalSearchModal = lazy(() =>
  import("./GlobalSearchModal").then((module) => ({
    default: module.GlobalSearchModal,
  })),
);

function loadInitialExpanded(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function SidebarLayout({ children }: { children: ReactNode }) {
  const { t, isOnline, searchOpen } = useApp();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState<boolean>(
    loadInitialExpanded,
  );
  const closeMenu = () => setMobileNavOpen(false);

  const toggleSidebar = () => {
    setSidebarExpanded((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  return (
    <div className="relative flex h-dvh w-full overflow-hidden bg-[var(--bg-app)] lg:p-3">
      <a href="#main-content" className="skip-link">
        {t("app.skipToContent")}
      </a>

      {/* Outer Rounded App Shell */}
      <div className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden bg-[var(--bg-shell)] lg:rounded-[var(--radius-shell)] lg:border lg:border-[var(--border-subtle)] lg:shadow-[var(--shadow-shell)]">
        {/* Slim Collapsible Desktop Sidebar */}
        <aside
          className={
            "relative z-30 hidden shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-[width] duration-200 ease-out lg:block " +
            (sidebarExpanded
              ? "w-[var(--sidebar-expanded)]"
              : "w-[var(--sidebar-collapsed)]")
          }
        >
          <Sidebar collapsed={!sidebarExpanded} />

          {/* Floating Collapse / Expand Chevron on Sidebar Right Edge */}
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={sidebarExpanded ? "Collapse sidebar" : "Expand sidebar"}
            aria-expanded={sidebarExpanded}
            title={sidebarExpanded ? "Collapse sidebar" : "Expand sidebar"}
            className="absolute -right-3.5 top-[42%] z-40 flex size-7 cursor-pointer items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-icon)] shadow-[var(--shadow-control)] transition-colors duration-150 hover:border-[var(--brand-tint-border)] hover:bg-[var(--brand-tint-subtle)] hover:text-[var(--brand-tint-fg)]"
          >
            {sidebarExpanded ? (
              <ChevronsLeft size={14} strokeWidth={1.75} />
            ) : (
              <ChevronsRight size={14} strokeWidth={1.75} />
            )}
          </button>
        </aside>

        {/* Mobile Navigation Drawer */}
        <Dialog
          open={mobileNavOpen}
          onClose={closeMenu}
          title={t("app.primaryNav")}
          header={<SidebarBrandLink collapsed={false} onClick={closeMenu} />}
          placement="start"
          maxWidth="max-w-[17rem]"
        >
          <Sidebar collapsed={false} showBrand={false} onNavigate={closeMenu} />
        </Dialog>

        {/* Main Workspace Canvas */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-[var(--bg-canvas-inner)]">
          <TopHeader onOpenMenu={() => setMobileNavOpen(true)} />
          {!isOnline && (
            <div
              role="status"
              className="shrink-0 border-b border-[var(--border-subtle)] bg-[var(--sem-warning-bg)] px-6 py-2 text-xs font-medium text-[var(--sem-warning-text)]"
            >
              {t("app.offlineBanner")}
            </div>
          )}
          <main
            id="main-content"
            tabIndex={-1}
            className="relative min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain"
          >
            {children}
          </main>
        </div>
      </div>

      {searchOpen && (
        <Suspense fallback={null}>
          <GlobalSearchModal />
        </Suspense>
      )}
      <ToastViewport />
    </div>
  );
}

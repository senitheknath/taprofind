import { lazy, Suspense, useState, type ReactNode } from "react";
import { useApp } from "@/contexts/appContextStore";
import { Dialog } from "@/components/ui/dialog";
import { ToastViewport } from "@/components/common/UiPrimitives";
import { Sidebar, SidebarBrandLink } from "./Sidebar";
import { TopHeader } from "./TopHeader";

const GlobalSearchModal = lazy(() =>
  import("./GlobalSearchModal").then((module) => ({
    default: module.GlobalSearchModal,
  })),
);

export function SidebarLayout({ children }: { children: ReactNode }) {
  const { t, isOnline, searchOpen } = useApp();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const closeMenu = () => setMobileNavOpen(false);

  return (
    <div className="relative flex h-dvh w-full overflow-hidden">
      <a href="#main-content" className="skip-link">
        {t("app.skipToContent")}
      </a>
      <aside className="hidden w-56 shrink-0 border-r border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-subtle)] lg:block">
        <Sidebar />
      </aside>
      <Dialog
        open={mobileNavOpen}
        onClose={closeMenu}
        title={t("app.primaryNav")}
        header={<SidebarBrandLink onClick={closeMenu} />}
        placement="start"
        maxWidth="max-w-[17rem]"
      >
        <Sidebar showBrand={false} onNavigate={closeMenu} />
      </Dialog>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <TopHeader onOpenMenu={() => setMobileNavOpen(true)} />
        {!isOnline && (
          <div
            role="status"
            className="shrink-0 border-b border-[var(--color-border-subtle)] bg-[var(--color-semantic-warning-soft)] px-4 py-2 text-xs font-medium text-[var(--color-semantic-warning)]"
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
      {searchOpen && (
        <Suspense fallback={null}>
          <GlobalSearchModal />
        </Suspense>
      )}
      <ToastViewport />
    </div>
  );
}

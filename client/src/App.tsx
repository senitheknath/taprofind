import { type ComponentType, Suspense, lazy } from "react";
import { FileQuestion, Loader2 } from "lucide-react";
import {
  Link,
  Outlet,
  RouterProvider,
  createBrowserRouter,
} from "react-router-dom";
import { EmptyState } from "@/components/common/UiPrimitives";
import { SidebarLayout } from "@/components/layout/SidebarLayout";
import { PageContainer } from "@/components/layout/PageContainer";
import { AppProvider } from "@/contexts/AppContext";
import { useApp } from "@/contexts/appContextStore";
import { AuthProvider } from "@/features/auth/AuthContext";
import { AuthGate } from "@/features/auth/AuthGate";

function lazyNamed<K extends string, T extends Record<K, ComponentType>>(
  loader: () => Promise<T>,
  exportName: K,
) {
  return lazy(() => loader().then((mod) => ({ default: mod[exportName] })));
}

const AgenciesPage = lazyNamed(
  () => import("@/features/records/AgenciesPage"),
  "AgenciesPage",
);
const ContactsPage = lazyNamed(
  () => import("@/features/records/ContactsPage"),
  "ContactsPage",
);
const DashboardPage = lazyNamed(
  () => import("@/features/overview/DashboardPage"),
  "DashboardPage",
);
const DocumentsPage = lazyNamed(
  () => import("@/features/records/DocumentsPage"),
  "DocumentsPage",
);
const GuideEditorPage = lazyNamed(
  () => import("@/features/guides/GuideEditorPage"),
  "GuideEditorPage",
);
const GuidesListPage = lazyNamed(
  () => import("@/features/guides/GuidesListPage"),
  "GuidesListPage",
);
const MediaPage = lazyNamed(
  () => import("@/features/media/MediaPage"),
  "MediaPage",
);
const ReportsPage = lazyNamed(
  () => import("@/features/reports/ReportsPage"),
  "ReportsPage",
);
const ReviewQueuePage = lazyNamed(
  () => import("@/features/reviews/ReviewQueuePage"),
  "ReviewQueuePage",
);
const SettingsPage = lazyNamed(
  () => import("@/features/settings/SettingsPage"),
  "SettingsPage",
);
const SourcesPage = lazyNamed(
  () => import("@/features/records/SourcesPage"),
  "SourcesPage",
);
const TrashPage = lazyNamed(
  () => import("@/features/trash/TrashPage"),
  "TrashPage",
);

function PageFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex h-full min-h-[240px] items-center justify-center p-8"
    >
      <Loader2
        size={16}
        strokeWidth={1.75}
        className="animate-spin text-[var(--color-action-text)]"
      />
    </div>
  );
}

function RootShell() {
  return (
    <SidebarLayout>
      <Suspense fallback={<PageFallback />}>
        <Outlet />
      </Suspense>
    </SidebarLayout>
  );
}

function MissingPage() {
  const { t } = useApp();

  return (
    <PageContainer>
      <EmptyState
        icon={<FileQuestion size={16} strokeWidth={1.75} />}
        title={t("app.pageNotFound")}
        action={
          <Link
            to="/"
            className="inline-flex min-h-9 items-center rounded-md border border-[var(--color-border-control)] px-3 text-sm font-medium hover:bg-[var(--color-bg-surface-subtle)]"
          >
            {t("nav.dashboard")}
          </Link>
        }
      />
    </PageContainer>
  );
}

const router = createBrowserRouter([
  {
    path: "/",
    element: <RootShell />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: "guides", element: <GuidesListPage /> },
      { path: "guides/:slug", element: <GuideEditorPage /> },
      { path: "contacts", element: <ContactsPage /> },
      { path: "agencies", element: <AgenciesPage /> },
      { path: "documents", element: <DocumentsPage /> },
      { path: "sources", element: <SourcesPage /> },
      { path: "media", element: <MediaPage /> },
      { path: "review-queue", element: <ReviewQueuePage /> },
      { path: "reports", element: <ReportsPage /> },
      { path: "trash", element: <TrashPage /> },
      { path: "settings", element: <SettingsPage /> },
      { path: "*", element: <MissingPage /> },
    ],
  },
]);

export function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <AuthGate>
          <RouterProvider router={router} />
        </AuthGate>
      </AppProvider>
    </AuthProvider>
  );
}

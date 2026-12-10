import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/cache/queryClient';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { AskAiOverlay } from '@/components/features/AskAiOverlay';
import { DataState } from '@/components/ui/DataState';
import { TabBar, type TabKey } from '@/components/ui/TabBar';
import { WebViewportShell } from '@/components/ui/WebViewportShell';
import { useContentSync } from '@/hooks/useContentSync';
import { useProfileSync } from '@/hooks/useProfileSync';
import AccountPage from '@/pages/AccountPage';
import CategoriesPage from '@/pages/CategoriesPage';
import CategoryDetailPage from '@/pages/CategoryDetailPage';
import ContactsPage from '@/pages/ContactsPage';
import DepartmentDetailPage from '@/pages/DepartmentDetailPage';
import FeedbackPage from '@/pages/FeedbackPage';
import GuideDetailPage from '@/pages/GuideDetailPage';
import HomePage from '@/pages/HomePage';
import IntroPage from '@/pages/IntroPage';
import LanguagePage from '@/pages/LanguagePage';
import MorePage from '@/pages/MorePage';
import NewsBookmarksPage from '@/pages/NewsBookmarksPage';
import NewsPage from '@/pages/NewsPage';
import SearchPage from '@/pages/SearchPage';
import SearchResultsPage from '@/pages/SearchResultsPage';
import WelcomePage from '@/pages/WelcomePage';
import { AuthProvider, useAuth } from '@/services/auth/AuthProvider';
import { usePreferencesStore } from '@/store/preferences';

function resolveActiveTab(pathname: string): TabKey {
  if (pathname.startsWith('/categories')) return 'categories';
  if (pathname.startsWith('/news')) return 'news';
  if (pathname.startsWith('/contacts')) return 'contacts';
  if (pathname.startsWith('/more')) return 'more';
  if (pathname.startsWith('/search')) return 'search';
  return 'home';
}

function TabsLayout() {
  const location = useLocation();
  const activeTab = resolveActiveTab(location.pathname);

  return (
    <div className="flex min-h-screen flex-col">
      <div className="flex flex-1 flex-col">
        <Outlet />
      </div>
      <TabBar activeTab={activeTab} />
      <AskAiOverlay />
    </div>
  );
}

function AppShell() {
  const themeMode = usePreferencesStore((s) => s.themeMode);
  const hasHydrated = usePreferencesStore((s) => s.hasHydrated);
  const hasCompletedOnboarding = usePreferencesStore((s) => s.hasCompletedOnboarding);
  const { user, guest, loading } = useAuth();
  const contentSync = useContentSync();
  useProfileSync();

  useEffect(() => {
    const root = document.documentElement;
    if (themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [themeMode]);

  if (!hasHydrated || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <DataState loading />
      </div>
    );
  }

  const needsOnboarding = !hasCompletedOnboarding && !user && !guest;

  return (
    <WebViewportShell>
      {contentSync.error ? (
        <div className="mx-auto max-w-5xl px-4 pt-3">
          <DataState error={contentSync.error} onRetry={contentSync.retry} />
        </div>
      ) : null}

      <Routes>
        {/* Onboarding & Auth */}
        <Route path="/onboarding/language" element={<LanguagePage />} />
        <Route path="/onboarding/intro" element={<IntroPage />} />
        <Route path="/welcome" element={<WelcomePage />} />
        <Route path="/login" element={<Navigate to="/welcome" replace />} />

        {/* Main Citizen Tabs */}
        <Route
          element={
            needsOnboarding ? (
              <Navigate to="/onboarding/language" replace />
            ) : (
              <TabsLayout />
            )
          }
        >
          <Route path="/" element={<HomePage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/news" element={<NewsPage />} />
          <Route path="/contacts" element={<ContactsPage />} />
          <Route path="/more" element={<MorePage />} />
          <Route path="/search" element={<SearchPage />} />
        </Route>

        {/* Detail & Utility Routes */}
        <Route path="/guide/:id" element={<GuideDetailPage />} />
        <Route path="/category/:id" element={<CategoryDetailPage />} />
        <Route path="/department/:id" element={<DepartmentDetailPage />} />
        <Route path="/search-results" element={<SearchResultsPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/feedback" element={<FeedbackPage />} />
        <Route path="/news-bookmarks" element={<NewsBookmarksPage />} />
        <Route path="/saved" element={<Navigate to="/categories?tab=saved" replace />} />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </WebViewportShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <AppShell />
          </BrowserRouter>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

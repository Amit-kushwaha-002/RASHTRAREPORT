import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { MainLayout } from '@/components/layout/MainLayout';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';

const HomePage = lazy(() => import('@/pages/HomePage').then((m) => ({ default: m.HomePage })));
const ShortsPage = lazy(() => import('@/pages/ShortsPage').then((m) => ({ default: m.ShortsPage })));
const ArticlePage = lazy(() => import('@/pages/ArticlePage').then((m) => ({ default: m.ArticlePage })));
const CategoryPage = lazy(() => import('@/pages/CategoryPage').then((m) => ({ default: m.CategoryPage })));
const SearchPage = lazy(() => import('@/pages/SearchPage').then((m) => ({ default: m.SearchPage })));
const NewsMapPage = lazy(() => import('@/pages/NewsMapPage').then((m) => ({ default: m.NewsMapPage })));
const AskAiPage = lazy(() => import('@/pages/AskAiPage').then((m) => ({ default: m.AskAiPage })));
const LoginPage = lazy(() => import('@/pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('@/pages/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const ProfilePage = lazy(() => import('@/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const EditorialInfoPage = lazy(() =>
  import('@/pages/EditorialInfoPage').then((m) => ({ default: m.EditorialInfoPage }))
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function PageLoader() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-12 text-xs font-brand uppercase tracking-widest text-[var(--rr-text-muted)]">
      Loading RASHTRAREPORT...
    </div>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route
                  path="/shorts"
                  element={
                    <MainLayout hideFooter>
                      <ShortsPage />
                    </MainLayout>
                  }
                />
                <Route
                  path="/"
                  element={
                    <MainLayout>
                      <HomePage />
                    </MainLayout>
                  }
                />
                <Route
                  path="/category/:slug"
                  element={
                    <MainLayout>
                      <CategoryPage />
                    </MainLayout>
                  }
                />
                <Route
                  path="/article/:slug"
                  element={
                    <MainLayout>
                      <ArticlePage />
                    </MainLayout>
                  }
                />
                <Route
                  path="/search"
                  element={
                    <MainLayout>
                      <SearchPage />
                    </MainLayout>
                  }
                />
                <Route
                  path="/explore/map"
                  element={
                    <MainLayout>
                      <NewsMapPage />
                    </MainLayout>
                  }
                />
                <Route
                  path="/ask"
                  element={
                    <MainLayout>
                      <AskAiPage />
                    </MainLayout>
                  }
                />
                <Route
                  path="/login"
                  element={
                    <MainLayout>
                      <LoginPage />
                    </MainLayout>
                  }
                />
                <Route
                  path="/register"
                  element={
                    <MainLayout>
                      <RegisterPage />
                    </MainLayout>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <MainLayout>
                      <ProtectedRoute>
                        <ProfilePage />
                      </ProtectedRoute>
                    </MainLayout>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <MainLayout>
                      <ProtectedRoute roles={['author', 'editor', 'admin']}>
                        <AdminDashboardPage />
                      </ProtectedRoute>
                    </MainLayout>
                  }
                />
                <Route path="/about" element={<MainLayout><EditorialInfoPage page="about" /></MainLayout>} />
                <Route path="/contact" element={<MainLayout><EditorialInfoPage page="contact" /></MainLayout>} />
                <Route path="/editorial-policy" element={<MainLayout><EditorialInfoPage page="editorial" /></MainLayout>} />
                <Route path="/corrections-policy" element={<MainLayout><EditorialInfoPage page="corrections" /></MainLayout>} />
                <Route path="/privacy-policy" element={<MainLayout><EditorialInfoPage page="privacy" /></MainLayout>} />
                <Route path="/terms" element={<MainLayout><EditorialInfoPage page="terms" /></MainLayout>} />
                <Route
                  path="*"
                  element={
                    <MainLayout>
                      <EditorialInfoPage page="about" />
                    </MainLayout>
                  }
                />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;

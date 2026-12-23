import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { LandingPage } from '@/pages/LandingPage';
import { AuthPage } from '@/pages/AuthPage';
import { PublicPortfolioPage } from '@/pages/PublicPortfolioPage';
import { AveloraAiWidget } from '@/components/ai/AveloraAiWidget';

const DashboardPage = lazy(() =>
  import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const QuestionnairePage = lazy(() =>
  import('@/pages/QuestionnairePage').then((m) => ({ default: m.QuestionnairePage }))
);
const ResumeBuilderPage = lazy(() =>
  import('@/pages/ResumeBuilderPage').then((m) => ({ default: m.ResumeBuilderPage }))
);
const PortfolioBuilderPage = lazy(() =>
  import('@/pages/PortfolioBuilderPage').then((m) => ({ default: m.PortfolioBuilderPage }))
);
const CareerToolsPage = lazy(() =>
  import('@/pages/CareerToolsPage').then((m) => ({ default: m.CareerToolsPage }))
);
const SettingsPage = lazy(() =>
  import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

const PageLoader: React.FC = () => (
  <div className="flex min-h-screen items-center justify-center bg-ivory-50 text-sm text-charcoal-500 dark:bg-navy-950 dark:text-beige-300">
    Loading Avelora...
  </div>
);

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/auth?mode=login" replace />;
  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/p/:slug" element={<PublicPortfolioPage />} />

              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/questionnaire"
                element={
                  <ProtectedRoute>
                    <QuestionnairePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/resume-builder"
                element={
                  <ProtectedRoute>
                    <ResumeBuilderPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/portfolio-builder"
                element={
                  <ProtectedRoute>
                    <PortfolioBuilderPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/career-tools"
                element={
                  <ProtectedRoute>
                    <CareerToolsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <ProtectedRoute>
                    <SettingsPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
          <AveloraAiWidget />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;

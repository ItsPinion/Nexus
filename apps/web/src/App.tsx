import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { lazy, Suspense } from "react";
import { useAuth } from "./auth/AuthContext";
import { LoadingScreen } from "./components/ui";
import { AppShell } from "./layout/AppShell";
import { AuthPage } from "./pages/AuthPage";
import { OverviewPage } from "./pages/OverviewPage";
import { NotFoundPage } from "./pages/PlaceholderPages";
import { PlannerPage } from "./pages/PlannerPage";
const AnalyticsPage = lazy(() =>
  import("./pages/AnalyticsPage").then((module) => ({
    default: module.AnalyticsPage,
  })),
);
import { ProfilePage } from "./pages/ProfilePage";
import { ChatPage } from "./pages/ChatPage";
import { SocialAccountsPage } from "./pages/SocialAccountsPage";

function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === "loading") return <LoadingScreen />;
  if (status === "error") return <AuthProfileError />;
  if (status === "anonymous")
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

function GuestOnly() {
  const { status } = useAuth();
  if (status === "loading") return <LoadingScreen />;
  if (status === "error") return <AuthProfileError />;
  if (status === "authenticated") return <Navigate to="/" replace />;
  return <Outlet />;
}

function AuthProfileError() {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <p className="eyebrow">NEXUS IDENTITY</p>
        <h2>Could not load your workspace profile</h2>
        <p className="muted">
          Your Clerk session is valid, but the Nexus API could not load your
          account. Check the API configuration and try again.
        </p>
        <button
          className="button button-primary"
          onClick={() => window.location.reload()}
        >
          Retry
        </button>
      </section>
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<GuestOnly />}>
        <Route path="/login/*" element={<AuthPage mode="login" />} />
        <Route path="/register/*" element={<AuthPage mode="register" />} />
      </Route>
      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route index element={<OverviewPage />} />
          <Route
            path="/analytics"
            element={
              <Suspense
                fallback={<LoadingScreen message="Loading analytics" />}
              >
                <AnalyticsPage />
              </Suspense>
            }
          />
          <Route path="/planner" element={<PlannerPage />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/accounts" element={<SocialAccountsPage />} />
          <Route path="/settings/profile" element={<ProfilePage />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

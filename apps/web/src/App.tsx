import {
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useState } from "react";
import { TaskResetPassword, TaskSetupMFA } from "@clerk/react";
import { lazy, Suspense } from "react";
import { useAuth } from "./auth/AuthContext";
import { LoadingScreen } from "./components/ui";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./components/ui/card";
import { Button } from "./components/ui/button";
import { AppShell } from "./layout/AppShell";
import { OverviewPage } from "./pages/OverviewPage";
import { NotFoundPage } from "./pages/PlaceholderPages";
const AuthPage = lazy(() =>
  import("./pages/AuthPage").then((module) => ({
    default: module.AuthPage,
  })),
);
const AuthCallbackPage = lazy(() =>
  import("./pages/AuthPage").then((module) => ({
    default: module.AuthCallbackPage,
  })),
);
const PlannerPage = lazy(() =>
  import("./pages/PlannerPage").then((module) => ({
    default: module.PlannerPage,
  })),
);
const AnalyticsPage = lazy(() =>
  import("./pages/AnalyticsPage").then((module) => ({
    default: module.AnalyticsPage,
  })),
);
const ProfilePage = lazy(() =>
  import("./pages/ProfilePage").then((module) => ({
    default: module.ProfilePage,
  })),
);
const ChatPage = lazy(() =>
  import("./pages/ChatPage").then((module) => ({
    default: module.ChatPage,
  })),
);
const SocialAccountsPage = lazy(() =>
  import("./pages/SocialAccountsPage").then((module) => ({
    default: module.SocialAccountsPage,
  })),
);

function SessionTaskLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground">
      <div className="w-full max-w-lg space-y-4">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            Nexus identity
          </p>
          <h1 className="mt-2 text-xl font-semibold">
            One more step to your workspace
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Complete this security step to finish signing in.
          </p>
        </div>
        {children}
      </div>
    </main>
  );
}

function UnsupportedOrganizationTask() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  async function returnToSignIn() {
    setSigningOut(true);
    setError("");
    const signedOut = await logout();
    if (signedOut) {
      navigate("/login", { replace: true });
      return;
    }
    setError("Nexus could not end this session. Please retry.");
    setSigningOut(false);
  }

  return (
    <Card className="session-task-card">
      <CardHeader>
        <p className="text-xs font-semibold text-primary">Workspace access</p>
        <CardTitle as="h2" className="text-2xl">
          Organization access is not enabled
        </CardTitle>
        <CardDescription className="leading-relaxed">
          This sign-in requires an organization-selection step, but this Nexus
          instance is configured for personal workspaces. We cannot skip a
          required identity step or create an organization on your behalf.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <Button onClick={() => void returnToSignIn()} disabled={signingOut}>
          {signingOut ? "Signing out…" : "Sign out and return to sign in"}
        </Button>
        <p className="text-xs text-muted-foreground">
          If you expected organization access, ask the workspace administrator
          to configure the Clerk organization policy.
        </p>
      </CardContent>
    </Card>
  );
}

function RequireAuth() {
  const { status, errorMessage } = useAuth();
  const location = useLocation();
  if (status === "loading") return <LoadingScreen />;
  if (status === "error") return <AuthProfileError message={errorMessage} />;
  if (status === "anonymous")
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

function GuestOnly() {
  const { status, errorMessage } = useAuth();
  if (status === "loading") return <LoadingScreen />;
  if (status === "error") return <AuthProfileError message={errorMessage} />;
  if (status === "authenticated") return <Navigate to="/" replace />;
  return <Outlet />;
}

function AuthProfileError({ message }: { message: string | null }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground">
      <Card className="w-full max-w-lg border-border/80 bg-card shadow-2xl">
        <CardHeader>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            Nexus identity
          </p>
          <CardTitle as="h1" className="text-2xl">
            Could not load your workspace profile
          </CardTitle>
          <CardDescription className="leading-relaxed">
            Your Clerk session is valid, but Nexus could not load the account
            profile. {message ?? "Check the API connection and try again."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => window.location.reload()}>Retry</Button>
            <Button
              variant="outline"
              onClick={() => {
                window.location.assign("/login");
              }}
            >
              Return to sign in
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/sso-callback"
        element={
          <Suspense
            fallback={<LoadingScreen message="Completing secure sign-in" />}
          >
            <AuthCallbackPage />
          </Suspense>
        }
      />
      <Route
        path="/session-tasks/choose-organization"
        element={
          <SessionTaskLayout>
            <UnsupportedOrganizationTask />
          </SessionTaskLayout>
        }
      />
      <Route
        path="/session-tasks/reset-password"
        element={
          <SessionTaskLayout>
            <TaskResetPassword redirectUrlComplete="/" />
          </SessionTaskLayout>
        }
      />
      <Route
        path="/session-tasks/setup-mfa"
        element={
          <SessionTaskLayout>
            <TaskSetupMFA redirectUrlComplete="/" />
          </SessionTaskLayout>
        }
      />
      <Route element={<GuestOnly />}>
        <Route
          path="/login/*"
          element={
            <Suspense fallback={<LoadingScreen message="Loading sign in" />}>
              <AuthPage mode="login" />
            </Suspense>
          }
        />
        <Route
          path="/register/*"
          element={
            <Suspense
              fallback={<LoadingScreen message="Loading registration" />}
            >
              <AuthPage mode="register" />
            </Suspense>
          }
        />
        <Route
          path="/reset-password"
          element={
            <Suspense
              fallback={<LoadingScreen message="Loading password recovery" />}
            >
              <AuthPage mode="reset-password" />
            </Suspense>
          }
        />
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
          <Route
            path="/planner"
            element={
              <Suspense fallback={<LoadingScreen message="Loading planner" />}>
                <PlannerPage />
              </Suspense>
            }
          />
          <Route
            path="/chat"
            element={
              <Suspense
                fallback={<LoadingScreen message="Loading conversations" />}
              >
                <ChatPage />
              </Suspense>
            }
          />
          <Route
            path="/accounts"
            element={
              <Suspense
                fallback={<LoadingScreen message="Loading connections" />}
              >
                <SocialAccountsPage />
              </Suspense>
            }
          />
          <Route
            path="/settings/profile"
            element={
              <Suspense fallback={<LoadingScreen message="Loading profile" />}>
                <ProfilePage />
              </Suspense>
            }
          />
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

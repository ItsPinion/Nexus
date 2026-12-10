import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { ApiError } from "../api/client";
import { Alert, Button, TextField } from "../components/ui";

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const from = (location.state as { from?: string } | null)?.from || "/";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (mode === "register") {
        await register(displayName, email, password);
        navigate("/login", { replace: true, state: { registered: true } });
      } else {
        await login(email, password);
        navigate(from, { replace: true });
      }
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : "The request could not be completed.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const routeState = location.state as {
    registered?: boolean;
    logoutNotice?: string;
  } | null;
  const registered = routeState?.registered;

  return (
    <main className="auth-page">
      <header className="auth-topbar">
        <Link to="/" className="brand">
          <span className="brand-mark">N</span>
          <span>Nexus</span>
        </Link>
        <span className="auth-top-caption">A CONNECTED WORKSPACE</span>
      </header>
      <div className="auth-layout">
        <section className="auth-intro">
          <p className="eyebrow">ONE WORKSPACE · CONNECTED WORKFLOWS</p>
          <h1>
            Everything connected.
            <br />
            <span>Nothing scattered.</span>
          </h1>
          <p className="auth-lead">
            A focused workspace for social insights, content planning, and team
            conversations. Your account is the starting point.
          </p>
          <div className="auth-benefits">
            <div>
              <span>01</span>
              <p>One identity across the Nexus workspace</p>
            </div>
            <div>
              <span>02</span>
              <p>Protected profiles and session controls</p>
            </div>
            <div>
              <span>03</span>
              <p>Real-time services authenticated on the server</p>
            </div>
          </div>
        </section>
        <form className="auth-card" onSubmit={handleSubmit}>
          <div className="auth-card-heading">
            <div>
              <p className="eyebrow">NEXUS IDENTITY</p>
              <h2>
                {mode === "login" ? "Welcome back" : "Create your account"}
              </h2>
            </div>
            <span className="secure-indicator">
              <i />
              SECURE
            </span>
          </div>
          <p className="muted">
            {mode === "login"
              ? "Sign in to continue to your workspace."
              : "Set up your personal Nexus account."}
          </p>
          {registered && mode === "login" && (
            <Alert tone="success">
              Account created. Sign in with your new credentials.
            </Alert>
          )}
          {routeState?.logoutNotice && mode === "login" && (
            <Alert tone="info">{routeState.logoutNotice}</Alert>
          )}
          {mode === "register" && (
            <TextField
              label="Display name"
              name="displayName"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              minLength={2}
              maxLength={80}
              autoComplete="name"
              required
            />
          )}
          <TextField
            label="Email address"
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            maxLength={254}
            required
          />
          <TextField
            label="Password"
            name="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete={
              mode === "login" ? "current-password" : "new-password"
            }
            minLength={mode === "register" ? 12 : 1}
            maxLength={128}
            hint={
              mode === "register"
                ? "Use 12–128 characters. Spaces and passphrases are supported."
                : undefined
            }
            required
          />
          {error && <Alert>{error}</Alert>}
          {mode === "login" && (
            <p className="auth-forgot-link">
              <Link to="/forgot-password">Forgot password?</Link>
            </p>
          )}
          <Button
            variant="primary"
            className="auth-submit"
            type="submit"
            disabled={submitting}
          >
            {submitting
              ? "Please wait…"
              : mode === "login"
                ? "Continue to Nexus"
                : "Create account"}
          </Button>
          <p className="auth-switch">
            {mode === "login" ? "New to Nexus?" : "Already have an account?"}{" "}
            <Link to={mode === "login" ? "/register" : "/login"}>
              {mode === "login" ? "Create an account" : "Sign in"}
            </Link>
          </p>
        </form>
      </div>
      <footer className="auth-footer">
        <span>NEXUS</span>
        <span>Built in phases. Designed to scale.</span>
      </footer>
    </main>
  );
}

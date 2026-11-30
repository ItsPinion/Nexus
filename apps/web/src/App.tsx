import { useEffect, useState, type FormEvent } from "react";

type User = {
  id: string;
  email: string;
  displayName: string;
  role: "user" | "admin";
};

type SessionPayload = {
  user: User;
  accessToken: string;
  tokenType: "Bearer";
  expiresAt: string;
};

type ApiEnvelope<T> =
  | { data: T; meta?: { requestId: string } }
  | { error: { code: string; message: string; details?: unknown[] } };

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:3000"
).replace(/\/$/, "");
const AUTH_URL = "/api/v1/auth";
const USERS_URL = "/api/v1/users";

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  accessToken?: string,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });
  const payload = (await response.json()) as ApiEnvelope<T>;
  if (!response.ok || !("data" in payload)) {
    const message =
      "error" in payload ? payload.error.message : "The request failed.";
    throw new Error(message);
  }
  return payload.data;
}

export default function App() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [session, setSession] = useState<SessionPayload | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [profileName, setProfileName] = useState("");
  const [busy, setBusy] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest<SessionPayload>(`${AUTH_URL}/refresh`, { method: "POST" })
      .then((restored) => {
        if (!active) return;
        setSession(restored);
        setProfileName(restored.user.displayName);
      })
      .catch(() => {
        // A missing, expired, or revoked refresh cookie is the signed-out state.
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSubmitting(true);
    try {
      if (mode === "register") {
        await apiRequest<{ user: User }>(`${AUTH_URL}/register`, {
          method: "POST",
          body: JSON.stringify({ displayName, email, password }),
        });
        setMode("login");
        setPassword("");
        setNotice("Account created. Sign in with your new credentials.");
      } else {
        const result = await apiRequest<SessionPayload>(`${AUTH_URL}/login`, {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        setSession(result);
        setProfileName(result.user.displayName);
        setPassword("");
        setNotice("");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The request failed.");
    } finally {
      setSubmitting(false);
    }
  }

  async function updateProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) return;
    setError("");
    setNotice("");
    setSubmitting(true);
    try {
      const result = await apiRequest<{ user: User }>(
        `${USERS_URL}/me`,
        {
          method: "PATCH",
          body: JSON.stringify({ displayName: profileName }),
        },
        session.accessToken,
      );
      setSession({ ...session, user: result.user });
      setNotice("Profile updated.");
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : "The request failed.";
      if (message === "Authentication is required.") {
        try {
          const refreshed = await apiRequest<SessionPayload>(
            `${AUTH_URL}/refresh`,
            {
              method: "POST",
            },
          );
          const result = await apiRequest<{ user: User }>(
            `${USERS_URL}/me`,
            {
              method: "PATCH",
              body: JSON.stringify({ displayName: profileName }),
            },
            refreshed.accessToken,
          );
          setSession({ ...refreshed, user: result.user });
          setNotice("Profile updated.");
        } catch (retryCause) {
          setError(
            retryCause instanceof Error
              ? retryCause.message
              : "Your session expired.",
          );
          setSession(null);
        }
      } else {
        setError(message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function logout() {
    setSubmitting(true);
    setError("");
    let revoked = false;
    try {
      const result = await apiRequest<{ loggedOut: boolean }>(
        `${AUTH_URL}/logout`,
        { method: "POST" },
      );
      revoked = result.loggedOut;
    } catch {
      // Clear client-side credentials even when the server is unreachable.
    } finally {
      setSession(null);
      setPassword("");
      setSubmitting(false);
      setNotice(
        revoked
          ? "You have been signed out."
          : "Signed out locally; server-side session revocation could not be confirmed.",
      );
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Nexus home">
          <span className="brand-mark">N</span>
          <span>Nexus</span>
        </a>
        <span className="environment">PRIVATE WORKSPACE</span>
      </header>

      {busy ? (
        <section className="auth-panel loading-panel" aria-live="polite">
          <span className="eyebrow">NEXUS IDENTITY</span>
          <h1>Restoring your workspace</h1>
          <p className="muted">Checking your active session…</p>
        </section>
      ) : session ? (
        <section className="workspace">
          <div className="workspace-heading">
            <div>
              <span className="eyebrow">YOUR ACCOUNT</span>
              <h1>
                Welcome back, <span>{session.user.displayName}</span>.
              </h1>
              <p className="muted">
                Your Nexus identity is active. Profile changes are saved to your
                account.
              </p>
            </div>
            <button
              className="button button-quiet"
              type="button"
              onClick={logout}
              disabled={submitting}
            >
              Sign out
            </button>
          </div>

          <div className="profile-layout">
            <article className="profile-card">
              <div className="card-kicker">IDENTITY</div>
              <div className="avatar">
                {session.user.displayName.slice(0, 1).toUpperCase()}
              </div>
              <h2>{session.user.displayName}</h2>
              <p className="muted">{session.user.email}</p>
              <span className="role-pill">{session.user.role}</span>
            </article>

            <form className="form-card" onSubmit={updateProfile}>
              <div className="card-kicker">PROFILE SETTINGS</div>
              <h2>Personal details</h2>
              <label htmlFor="profile-name">Display name</label>
              <input
                id="profile-name"
                value={profileName}
                onChange={(event) => setProfileName(event.target.value)}
                minLength={2}
                maxLength={80}
                required
                autoComplete="name"
              />
              <label htmlFor="profile-email">Email address</label>
              <input
                id="profile-email"
                value={session.user.email}
                disabled
                readOnly
              />
              <button
                className="button button-primary"
                type="submit"
                disabled={submitting}
              >
                {submitting ? "Saving…" : "Save changes"}
              </button>
              <p className="field-note">
                Email and role are protected account fields and cannot be edited
                here.
              </p>
            </form>
          </div>

          <footer className="app-footer">
            <span>NEXUS</span>
            <span>
              Access tokens are held in memory. Refresh sessions use a secure
              cookie.
            </span>
          </footer>
        </section>
      ) : (
        <section className="auth-layout">
          <div className="intro-panel">
            <span className="eyebrow">ONE WORKSPACE · CONNECTED WORKFLOWS</span>
            <h1>
              Everything connected.
              <br />
              <span>Nothing scattered.</span>
            </h1>
            <p className="lead">
              A focused workspace for social insights, content planning, and
              team conversations. Your account is the starting point.
            </p>
            <div className="feature-list">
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
          </div>

          <form className="auth-panel" onSubmit={handleSubmit}>
            <div className="panel-topline">
              <span className="eyebrow">NEXUS IDENTITY</span>
              <span className="secure-indicator">
                <i /> ENCRYPTED SESSION
              </span>
            </div>
            <h2>{mode === "login" ? "Sign in" : "Create your account"}</h2>
            <p className="muted">
              {mode === "login"
                ? "Enter your credentials to continue to your workspace."
                : "Set up your personal Nexus account."}
            </p>

            {mode === "register" && (
              <>
                <label htmlFor="display-name">Display name</label>
                <input
                  id="display-name"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  minLength={2}
                  maxLength={80}
                  autoComplete="name"
                  required
                />
              </>
            )}

            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              maxLength={254}
              required
            />

            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              minLength={mode === "register" ? 12 : 1}
              maxLength={128}
              required
            />
            {mode === "register" && (
              <p className="field-note">
                Use 12–128 characters. Spaces and passphrases are supported.
              </p>
            )}

            {error && (
              <p className="message message-error" role="alert">
                {error}
              </p>
            )}
            {notice && (
              <p className="message message-success" role="status">
                {notice}
              </p>
            )}

            <button
              className="button button-primary auth-submit"
              type="submit"
              disabled={submitting}
            >
              {submitting
                ? "Please wait…"
                : mode === "login"
                  ? "Continue to Nexus"
                  : "Create account"}
            </button>

            <p className="switch-mode">
              {mode === "login" ? "New to Nexus?" : "Already have an account?"}
              <button
                type="button"
                onClick={() => {
                  setMode(mode === "login" ? "register" : "login");
                  setError("");
                  setNotice("");
                }}
              >
                {mode === "login" ? "Create an account" : "Sign in"}
              </button>
            </p>
          </form>
        </section>
      )}

      {!session && !busy && (
        <footer className="app-footer">
          <span>NEXUS</span>
          <span>Built in phases. Designed to scale.</span>
        </footer>
      )}
    </main>
  );
}

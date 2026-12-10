import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ApiError, authApi } from "../api/client";
import { Alert, Button, TextField } from "../components/ui";

function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <main className="auth-page">
      <header className="auth-topbar">
        <Link to="/" className="brand">
          <span className="brand-mark">N</span>
          <span>Nexus</span>
        </Link>
        <span className="auth-top-caption">ACCOUNT RECOVERY</span>
      </header>
      <div className="auth-recovery-layout">
        <section className="auth-card auth-recovery-card">{children}</section>
      </div>
      <footer className="auth-footer">
        <span>NEXUS</span>
        <span>Secure account recovery</span>
      </footer>
    </main>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await authApi.forgotPassword(email);
      setSent(true);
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

  return (
    <AuthFrame>
      <p className="eyebrow">PASSWORD RECOVERY</p>
      <h2 className="auth-recovery-title">Forgot your password?</h2>
      <p className="muted">
        Enter the email address associated with your Nexus account. If it
        exists, we will send a reset link.
      </p>
      {sent ? (
        <>
          <Alert tone="success">
            If an account exists for that email, a password reset link will be
            sent. Check your inbox and spam folder.
          </Alert>
          <p className="auth-switch">
            <Link to="/login">Back to sign in</Link>
          </p>
        </>
      ) : (
        <form onSubmit={submit}>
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
          {error && <Alert>{error}</Alert>}
          <Button
            variant="primary"
            className="auth-submit"
            type="submit"
            disabled={submitting}
          >
            {submitting ? "Sending…" : "Send reset link"}
          </Button>
          <p className="auth-switch">
            <Link to="/login">Back to sign in</Link>
          </p>
        </form>
      )}
    </AuthFrame>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [complete, setComplete] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      await authApi.resetPassword(token, password);
      setComplete(true);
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

  return (
    <AuthFrame>
      <p className="eyebrow">PASSWORD RECOVERY</p>
      <h2 className="auth-recovery-title">Set a new password</h2>
      <p className="muted">
        Choose a new password with at least 12 characters. Existing sessions
        will be signed out.
      </p>
      {complete ? (
        <>
          <Alert tone="success">
            Your password has been updated. Sign in with your new password.
          </Alert>
          <Button
            variant="primary"
            className="auth-submit"
            onClick={() => navigate("/login", { replace: true })}
          >
            Go to sign in
          </Button>
        </>
      ) : !token ? (
        <>
          <Alert>
            This reset link is missing its token. Request a new link to
            continue.
          </Alert>
          <p className="auth-switch">
            <Link to="/forgot-password">Request another reset link</Link>
          </p>
        </>
      ) : (
        <form onSubmit={submit}>
          <TextField
            label="New password"
            name="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
            required
          />
          <TextField
            label="Confirm new password"
            name="confirmPassword"
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
            required
          />
          {error && <Alert>{error}</Alert>}
          <Button
            variant="primary"
            className="auth-submit"
            type="submit"
            disabled={submitting}
          >
            {submitting ? "Updating…" : "Update password"}
          </Button>
        </form>
      )}
    </AuthFrame>
  );
}

import { SignIn, SignUp } from "@clerk/react";
import { Link } from "react-router-dom";

const appearance = {
  variables: {
    colorPrimary: "#7258e8",
    colorText: "#1d2030",
    colorTextSecondary: "#73778a",
    colorBackground: "#ffffff",
    borderRadius: "0.8rem",
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
  },
  elements: {
    rootBox: "nexus-clerk-root",
    card: "nexus-clerk-card",
    headerTitle: "nexus-clerk-title",
    headerSubtitle: "nexus-clerk-subtitle",
    formButtonPrimary: "nexus-clerk-primary",
    footerActionLink: "nexus-clerk-link",
    socialButtonsBlockButton: "nexus-clerk-social",
    formFieldInput: "nexus-clerk-input",
  },
};

export function AuthPage({ mode }: { mode: "login" | "register" }) {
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
            conversations. Your identity is secured by Clerk.
          </p>
          <div className="auth-benefits">
            <div>
              <span>01</span>
              <p>One identity across the Nexus workspace</p>
            </div>
            <div>
              <span>02</span>
              <p>Verified sign-in and account recovery</p>
            </div>
            <div>
              <span>03</span>
              <p>Clerk sessions verified by the Nexus API</p>
            </div>
          </div>
        </section>
        <section
          className="auth-card nexus-clerk-panel"
          aria-label={mode === "login" ? "Sign in" : "Create account"}
        >
          <div className="auth-card-heading">
            <div>
              <p className="eyebrow">NEXUS IDENTITY</p>
              <h2>
                {mode === "login" ? "Welcome back" : "Create your account"}
              </h2>
            </div>
            <span className="secure-indicator">
              <i />
              CLERK SECURED
            </span>
          </div>
          <p className="muted">
            {mode === "login"
              ? "Sign in to continue to your workspace."
              : "Set up your personal Nexus account."}
          </p>
          {mode === "login" ? (
            <SignIn
              routing="path"
              path="/login"
              signUpUrl="/register"
              fallbackRedirectUrl="/"
              signUpFallbackRedirectUrl="/"
              appearance={appearance}
            />
          ) : (
            <SignUp
              routing="path"
              path="/register"
              signInUrl="/login"
              fallbackRedirectUrl="/"
              signInFallbackRedirectUrl="/"
              appearance={appearance}
            />
          )}
        </section>
      </div>
      <footer className="auth-footer">
        <span>NEXUS</span>
        <span>Built in phases. Designed to scale.</span>
      </footer>
    </main>
  );
}

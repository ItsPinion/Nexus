import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ClerkProvider } from "@clerk/react";
import App from "./App";
import { TooltipProvider } from "./components/ui/tooltip";
import { AuthProvider } from "./auth/AuthContext";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./components/ui/card";
import "./styles.css";

function ClerkConfigurationRequired() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground">
      <Card className="w-full max-w-lg border-border/80 bg-card shadow-2xl">
        <CardHeader>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            Nexus configuration
          </p>
          <CardTitle as="h1" className="text-2xl">
            Clerk is not configured
          </CardTitle>
          <CardDescription className="leading-relaxed">
            Add VITE_CLERK_PUBLISHABLE_KEY to the web application's environment
            and restart or redeploy Nexus.
          </CardDescription>
        </CardHeader>
      </Card>
    </main>
  );
}

document.documentElement.classList.add("dark");

const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const root = ReactDOM.createRoot(document.getElementById("root")!);

if (!publishableKey) {
  root.render(<ClerkConfigurationRequired />);
} else {
  root.render(
    <React.StrictMode>
      <ClerkProvider
        publishableKey={publishableKey}
        signInUrl="/login"
        signUpUrl="/register"
        signInFallbackRedirectUrl="/"
        signUpFallbackRedirectUrl="/"
        taskUrls={{
          "choose-organization": "/session-tasks/choose-organization",
          "reset-password": "/session-tasks/reset-password",
          "setup-mfa": "/session-tasks/setup-mfa",
        }}
      >
        <TooltipProvider>
          <BrowserRouter>
            <AuthProvider>
              <App />
            </AuthProvider>
          </BrowserRouter>
        </TooltipProvider>
      </ClerkProvider>
    </React.StrictMode>,
  );
}

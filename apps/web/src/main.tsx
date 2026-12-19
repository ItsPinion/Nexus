import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ClerkProvider } from "@clerk/react";
import App from "./App";
import { TooltipProvider } from "./components/ui/tooltip";
import { AuthProvider } from "./auth/AuthContext";
import "./styles.css";

function ClerkConfigurationRequired() {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <p className="eyebrow">NEXUS CONFIGURATION</p>
        <h1>Clerk is not configured</h1>
        <p className="muted">
          Add VITE_CLERK_PUBLISHABLE_KEY to the web application's environment
          and restart or redeploy Nexus.
        </p>
      </section>
    </main>
  );
}

const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const root = ReactDOM.createRoot(document.getElementById("root")!);

if (!publishableKey) {
  root.render(<ClerkConfigurationRequired />);
} else {
  root.render(
    <React.StrictMode>
      <ClerkProvider publishableKey={publishableKey}>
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

import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { Badge, EmptyState, PageHeader, Panel } from "../components/ui";

export function OverviewPage() {
  const { user } = useAuth();
  const date = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());

  return (
    <>
      <PageHeader
        eyebrow={date.toUpperCase()}
        title={`Welcome back, ${user?.displayName.split(" ")[0] || "there"}.`}
        description="Your workspace is ready. Choose an area to continue building your workflow."
      />
      <section className="overview-grid" aria-label="Workspace areas">
        <Panel className="overview-card overview-featured">
          <div className="card-topline">
            <span className="card-icon">▥</span>
            <Badge>Coming in Phase 8</Badge>
          </div>
          <h2>Analytics</h2>
          <p>
            Bring your social performance into one place and turn activity into
            useful insights.
          </p>
          <Link className="text-link" to="/analytics">
            Open analytics <span aria-hidden="true">↗</span>
          </Link>
        </Panel>
        <Panel className="overview-card">
          <div className="card-topline">
            <span className="card-icon">▦</span>
            <Badge>Coming in Phase 9</Badge>
          </div>
          <h2>Content planner</h2>
          <p>
            Organize text-first ideas and prepare drafts before publishing
            workflows are added.
          </p>
          <Link className="text-link" to="/planner">
            Open planner <span aria-hidden="true">↗</span>
          </Link>
        </Panel>
        <Panel className="overview-card">
          <div className="card-topline">
            <span className="card-icon">◌</span>
            <Badge>Coming in Phase 5</Badge>
          </div>
          <h2>Team chat</h2>
          <p>
            A shared place for direct and group conversations, with persistence
            and realtime delivery.
          </p>
          <Link className="text-link" to="/chat">
            Open chat <span aria-hidden="true">↗</span>
          </Link>
        </Panel>
      </section>
      <Panel className="account-summary">
        <div>
          <p className="eyebrow">ACCOUNT STATUS</p>
          <h2>Your identity is active</h2>
          <p className="muted">
            Authentication and profile management are available. The product
            areas above are navigation placeholders until their implementation
            phases.
          </p>
        </div>
        <div className="summary-meta">
          <Badge tone="success">Authenticated</Badge>
          <Link to="/settings/profile" className="text-link">
            Manage profile <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </Panel>
      <div className="overview-note">
        <span className="note-mark">i</span>
        <p>
          Only implemented capabilities are marked active. No analytics, drafts,
          connected accounts, or conversations are being simulated.
        </p>
      </div>
    </>
  );
}

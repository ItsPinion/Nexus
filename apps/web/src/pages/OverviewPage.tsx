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
            <Badge>Mock metrics</Badge>
          </div>
          <h2>Analytics</h2>
          <p>
            Review audience and activity snapshots from connected demo accounts.
            Metrics are fixture data, not live social statistics.
          </p>
          <Link className="text-link" to="/analytics">
            Open analytics <span aria-hidden="true">↗</span>
          </Link>
        </Panel>
        <Panel className="overview-card">
          <div className="card-topline">
            <span className="card-icon">▦</span>
            <Badge>Draft planning</Badge>
          </div>
          <h2>Content planner</h2>
          <p>
            Create and organize drafts, preview text and optional image links,
            and plan dates without publishing.
          </p>
          <Link className="text-link" to="/planner">
            Open planner <span aria-hidden="true">↗</span>
          </Link>
        </Panel>
        <Panel className="overview-card">
          <div className="card-topline">
            <span className="card-icon">◌</span>
            <Badge>Realtime chat</Badge>
          </div>
          <h2>Team chat</h2>
          <p>
            Persistent direct and group conversations with realtime message
            delivery, presence and read receipts.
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
            Authentication, content planning, analytics and collaboration are
            available from this workspace. Social metrics use deterministic demo
            data; live provider operations remain disabled.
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
          Nexus-owned drafts and chat messages are persisted. Analytics uses
          deterministic mock snapshots; live social APIs and publishing remain
          disabled.
        </p>
      </div>
    </>
  );
}

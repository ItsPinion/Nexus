import { Link } from "react-router-dom";
import { Button, PageHeader, EmptyState, Panel } from "../components/ui";

export function AnalyticsPage() {
  return (
    <>
      <PageHeader
        eyebrow="PERFORMANCE"
        title="Analytics"
        description="A consolidated view of your social performance will live here."
      />
      <Panel>
        <EmptyState
          icon="▥"
          title="No analytics data yet"
          description="Social account connections and metric ingestion have not been implemented. This page will populate after the provider and analytics phases are complete."
        />
      </Panel>
    </>
  );
}

export function PlannerPage() {
  return (
    <>
      <PageHeader
        eyebrow="PUBLISHING WORKFLOW"
        title="Content planner"
        description="Plan text-first content and keep drafts organized in one workspace."
      />
      <Panel>
        <EmptyState
          icon="▦"
          title="Your planner is empty"
          description="Draft creation, editing, calendar views, and scheduling are planned for later phases. No draft data is available yet."
        />
      </Panel>
    </>
  );
}

export function ChatPage() {
  return (
    <>
      <PageHeader
        eyebrow="COLLABORATION"
        title="Team chat"
        description="Direct and group conversations will be available in this area."
      />
      <Panel>
        <EmptyState
          icon="◌"
          title="No conversations yet"
          description="Persistent messaging and realtime delivery are scheduled for Phase 5. This page is a navigation placeholder, not a working chat client."
        />
      </Panel>
    </>
  );
}

export function NotFoundPage() {
  return (
    <main className="not-found">
      <Link to="/" className="not-found-brand" aria-label="Nexus home">
        <span aria-hidden="true">N</span>
        Nexus
      </Link>
      <section className="not-found-card" aria-labelledby="not-found-title">
        <p className="not-found-code">404</p>
        <p className="not-found-eyebrow">Page not found</p>
        <h1 id="not-found-title">We couldn’t find that page.</h1>
        <p className="not-found-description">
          The link may be outdated, or the address may have been entered
          incorrectly. Return to your workspace and continue from there.
        </p>
        <div className="not-found-actions">
          <Button asChild>
            <Link to="/">Back to Nexus overview</Link>
          </Button>
          <Link to="/login" className="not-found-signin">
            Sign in
          </Link>
        </div>
      </section>
    </main>
  );
}

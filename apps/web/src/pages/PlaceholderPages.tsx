import { Link } from "react-router-dom";
import { PageHeader, EmptyState, Panel } from "../components/ui";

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
    <div className="not-found">
      <p className="eyebrow">404 · NOT FOUND</p>
      <h1>This page does not exist.</h1>
      <p className="page-description">
        The address may be incorrect or the page may have moved.
      </p>
      <Link className="text-link" to="/">
        Return to overview ↗
      </Link>
    </div>
  );
}

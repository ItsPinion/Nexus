import { useEffect, useState } from "react";
import {
  CalendarDays,
  ChartNoAxesCombined,
  Link2,
  MessageCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { Badge, Button } from "../components/ui";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { contentApi, publishingApi, socialApi } from "../api/client";

const workspaceAreas = [
  {
    to: "/planner",
    title: "Content planner",
    description: "Write drafts, add target profiles and assign planning dates.",
    label: "Open planner",
    icon: CalendarDays,
    className: "area-planner",
    status: "Drafts and plans",
  },
  {
    to: "/chat",
    title: "Team chat",
    description:
      "Start direct or group conversations and follow message delivery.",
    label: "Open conversations",
    icon: MessageCircle,
    className: "area-chat",
    status: "Realtime messaging",
  },
  {
    to: "/analytics",
    title: "Analytics",
    description:
      "Review clearly labelled sample metrics from connected demo profiles.",
    label: "View metrics",
    icon: ChartNoAxesCombined,
    className: "area-analytics",
    status: "Sample metrics",
  },
  {
    to: "/accounts",
    title: "Social accounts",
    description:
      "Connect mock profiles and inspect the capabilities available in this demo.",
    label: "Manage profiles",
    icon: Link2,
    className: "area-accounts",
    status: "Mock providers",
  },
];

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

type WorkspaceSummary = {
  drafts: number;
  planned: number;
  profiles: number;
  queued: number;
};

export function OverviewPage() {
  const { user, accessToken, refreshAccessToken } = useAuth();
  const [summary, setSummary] = useState<WorkspaceSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const firstName = user?.displayName.split(" ")[0] || "there";
  const date = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());

  useEffect(() => {
    let active = true;

    void (async () => {
      try {
        const token = accessToken || (await refreshAccessToken());
        if (!token) {
          if (active) setSummaryLoading(false);
          return;
        }
        const [content, accounts, jobs] = await Promise.all([
          contentApi.list(token),
          socialApi.accounts(token),
          publishingApi.list(token),
        ]);
        if (!active) return;
        setSummary({
          drafts: content.posts.filter((post) => post.status === "draft")
            .length,
          planned: content.posts.filter((post) => post.plannedAt !== null)
            .length,
          profiles: accounts.accounts.length,
          queued: jobs.jobs.filter((job) => job.status === "queued").length,
        });
      } catch {
        if (active) setSummary(null);
      } finally {
        if (active) setSummaryLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [accessToken, refreshAccessToken]);

  const summaryItems = [
    {
      label: "Saved drafts",
      value: summaryLoading ? "…" : summary ? String(summary.drafts) : "—",
      note: "Text saved in Nexus",
    },
    {
      label: "Planned posts",
      value: summaryLoading ? "…" : summary ? String(summary.planned) : "—",
      note: "Posts with a planning date",
    },
    {
      label: "Demo profiles",
      value: summaryLoading ? "…" : summary ? String(summary.profiles) : "—",
      note: "Mock provider connections",
    },
    {
      label: "Queued jobs",
      value: summaryLoading ? "…" : summary ? String(summary.queued) : "—",
      note: "Publishing simulator",
    },
  ];

  return (
    <div className="overview-page">
      <header className="overview-heading">
        <div>
          <p className="eyebrow">
            Workspace <span className="eyebrow-divider">·</span> {date}
          </p>
          <h1>
            {getGreeting()}, <span>{firstName}.</span>
          </h1>
          <p>
            Here is the current state of your drafts, plans and team workspace.
          </p>
        </div>
        <Button asChild className="overview-heading-action">
          <Link to="/planner">Create a draft</Link>
        </Button>
      </header>

      <section
        className="overview-summary-grid"
        aria-label="Workspace activity"
      >
        {summaryItems.map((item) => (
          <Card className="overview-summary-card" key={item.label}>
            <CardContent>
              <span>{item.label}</span>
              <strong>{item.value}</strong>
              <small>{item.note}</small>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="overview-section">
        <div className="overview-section-heading">
          <div>
            <p className="eyebrow">Workspace tools</p>
            <h2>Continue your work</h2>
            <p>Open the area that matches what you need to do next.</p>
          </div>
        </div>

        <div className="overview-grid">
          {workspaceAreas.map((area) => {
            const Icon = area.icon;
            return (
              <Card className={"overview-card " + area.className} key={area.to}>
                <CardHeader className="overview-card-header">
                  <div className="overview-card-icon">
                    <Icon />
                  </div>
                  <Badge variant="outline">{area.status}</Badge>
                </CardHeader>
                <CardContent className="overview-card-content">
                  <CardTitle as="h3">{area.title}</CardTitle>
                  <CardDescription>{area.description}</CardDescription>
                  <Link to={area.to} className="overview-card-link">
                    {area.label}
                    <span aria-hidden="true">→</span>
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="overview-bottom-grid">
        <Card className="overview-note-card">
          <CardContent>
            <div className="overview-note-icon" aria-hidden="true">
              <span>N</span>
            </div>
            <div>
              <p className="eyebrow">Data and integrations</p>
              <h3>Demo providers are clearly labelled.</h3>
              <p>
                Drafts and chat messages are persisted in Nexus. Social profiles
                and analytics use mock providers; live OAuth and publishing
                remain disabled in this release.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="overview-profile-card">
          <CardContent>
            <div className="overview-profile-topline">
              <span>Account status</span>
              <Badge tone="success">Active</Badge>
            </div>
            <h3>{user?.displayName}</h3>
            <p>{user?.email}</p>
            <Link to="/settings/profile">
              Manage profile <span aria-hidden="true">→</span>
            </Link>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

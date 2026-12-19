import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesCombined,
  Link2,
  MessageCircle,
  MousePointer2,
  Sparkles,
  WandSparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { Badge } from "../components/ui";
import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";

const workspaceAreas = [
  {
    to: "/analytics",
    title: "Analytics",
    description:
      "Understand audience snapshots and compare activity across your demo profiles.",
    label: "Explore insights",
    icon: ChartNoAxesCombined,
    className: "area-analytics",
    number: "01",
    status: "Demo metrics",
  },
  {
    to: "/planner",
    title: "Content planner",
    description:
      "Turn rough ideas into drafts, add target accounts and organise your calendar.",
    label: "Plan content",
    icon: CalendarDays,
    className: "area-planner",
    number: "02",
    status: "Draft workspace",
  },
  {
    to: "/chat",
    title: "Team chat",
    description:
      "Keep conversations moving with live messages, presence and read receipts.",
    label: "Open conversations",
    icon: MessageCircle,
    className: "area-chat",
    number: "03",
    status: "Real-time",
  },
  {
    to: "/accounts",
    title: "Social accounts",
    description:
      "Manage connected demo profiles and inspect the capabilities available to Nexus.",
    label: "Manage accounts",
    icon: Link2,
    className: "area-accounts",
    number: "04",
    status: "Mock providers",
  },
];

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function OverviewPage() {
  const { user } = useAuth();
  const firstName = user?.displayName.split(" ")[0] || "there";
  const date = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());

  return (
    <div className="overview-page">
      <header className="overview-heading">
        <div>
          <p className="eyebrow">
            <span className="eyebrow-live-dot" />
            YOUR WORKSPACE
            <span className="eyebrow-divider">/</span>
            {date.toUpperCase()}
          </p>
          <h1>
            {getGreeting()}, <span>{firstName}.</span>
          </h1>
          <p>
            Your ideas, content and conversations — all moving in one direction.
          </p>
        </div>
        <Button asChild className="overview-heading-action">
          <Link to="/planner">
            <WandSparkles />
            Create a draft
          </Link>
        </Button>
      </header>

      <Card className="overview-hero">
        <div className="overview-hero-grid" aria-hidden="true">
          <span className="hero-orbit hero-orbit-one" />
          <span className="hero-orbit hero-orbit-two" />
          <span className="hero-orbit hero-orbit-three" />
          <span className="hero-glow" />
          <span className="hero-orbit-core">
            <Sparkles />
          </span>
          <span className="hero-orbit-node hero-node-one" />
          <span className="hero-orbit-node hero-node-two" />
          <span className="hero-orbit-node hero-node-three" />
        </div>
        <CardContent className="overview-hero-content">
          <Badge variant="outline" className="overview-hero-badge">
            <Sparkles />A clearer way to create
          </Badge>
          <h2>
            One space.
            <br />
            <span>More momentum.</span>
          </h2>
          <p>
            Bring your planning, performance snapshots and team conversations
            together. Pick up where you left off and keep the work flowing.
          </p>
          <div className="overview-hero-actions">
            <Button asChild size="lg">
              <Link to="/planner">
                Open content planner <ArrowRight />
              </Link>
            </Button>
            <Button asChild variant="ghost" size="lg">
              <Link to="/analytics">
                Explore analytics <ArrowUpRight />
              </Link>
            </Button>
          </div>
        </CardContent>
        <div className="overview-hero-index" aria-hidden="true">
          NEXUS / 01
        </div>
      </Card>

      <section className="overview-section">
        <div className="overview-section-heading">
          <div>
            <p className="eyebrow">THE WORKSPACE</p>
            <h2>Choose what to work on</h2>
            <p>
              Everything is one click away. No clutter, no context switching.
            </p>
          </div>
          <span className="overview-section-count">04 AREAS</span>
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
                  <span className="overview-card-number">{area.number}</span>
                </CardHeader>
                <CardContent className="overview-card-content">
                  <Badge variant="outline" className="overview-card-badge">
                    {area.status}
                  </Badge>
                  <CardTitle as="h3">{area.title}</CardTitle>
                  <CardDescription>{area.description}</CardDescription>
                  <Link to={area.to} className="overview-card-link">
                    {area.label}
                    <ArrowUpRight />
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
            <div className="overview-note-icon">
              <MousePointer2 />
            </div>
            <div>
              <p className="eyebrow">A NOTE ON YOUR DATA</p>
              <h3>Demo providers. Real workspace workflows.</h3>
              <p>
                Social analytics currently uses deterministic mock snapshots.
                Drafts and chat messages are persisted, while live provider
                OAuth and publishing remain disabled.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="overview-profile-card">
          <CardContent>
            <div className="overview-profile-topline">
              <span>ACCOUNT STATUS</span>
              <Badge tone="success">Active</Badge>
            </div>
            <h3>{user?.displayName}</h3>
            <p>{user?.email}</p>
            <Link to="/settings/profile">
              Manage profile <ArrowUpRight />
            </Link>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

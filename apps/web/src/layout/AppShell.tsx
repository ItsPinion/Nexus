import {
  Activity,
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronDown,
  LayoutDashboard,
  Link2,
  LogOut,
  MessageCircle,
  PanelLeft,
  Settings2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { Avatar, AvatarFallback } from "../components/ui/avatar";
import { Badge } from "../components/ui";
import { Button } from "../components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../components/ui/dropdown-menu";

const navigation = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/analytics", label: "Analytics", icon: ChartNoAxesCombined },
  { to: "/planner", label: "Content planner", icon: CalendarDays },
  { to: "/chat", label: "Team chat", icon: MessageCircle },
  { to: "/accounts", label: "Social accounts", icon: Link2 },
];

const titles: Record<string, string> = {
  "/": "Overview",
  "/analytics": "Analytics",
  "/planner": "Content planner",
  "/chat": "Team chat",
  "/accounts": "Social accounts",
  "/settings/profile": "Profile settings",
};

function LinkBrand() {
  return (
    <Link to="/" className="brand">
      <span className="brand-mark">
        <Sparkles aria-hidden="true" />
      </span>
      <span className="brand-copy">
        <strong>Nexus</strong>
        <small>CREATOR WORKSPACE</small>
      </span>
    </Link>
  );
}

function NavigationLinks({
  onNavigate,
  compact = false,
}: {
  onNavigate?: () => void;
  compact?: boolean;
}) {
  return (
    <nav
      className={
        compact ? "app-navigation mobile-app-navigation" : "app-navigation"
      }
      aria-label="Primary navigation"
    >
      {navigation.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              "navigation-link" + (isActive ? " active" : "")
            }
          >
            <span className="navigation-icon" aria-hidden="true">
              <Icon />
            </span>
            <span>{item.label}</span>
            {item.to === "/chat" ? (
              <span className="navigation-link-indicator" aria-hidden="true" />
            ) : null}
          </NavLink>
        );
      })}
    </nav>
  );
}

export function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const title = titles[location.pathname] || "Workspace";
  const initials = (user?.displayName || "N")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  async function handleLogout() {
    const revoked = await logout();
    navigate("/login", {
      replace: true,
      state: {
        logoutNotice: revoked
          ? "You have signed out of Nexus."
          : "Nexus could not complete sign-out. Please try again.",
      },
    });
  }

  return (
    <div className="app-frame">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <aside className="sidebar">
        <LinkBrand />

        <div className="sidebar-workspace">
          <div className="workspace-avatar">N</div>
          <div className="workspace-copy">
            <strong>Personal workspace</strong>
            <span>Free workspace</span>
          </div>
          <ChevronDown className="workspace-chevron" aria-hidden="true" />
        </div>

        <div className="sidebar-section-heading">
          <span>Workspace</span>
          <span className="sidebar-section-line" />
        </div>
        <NavigationLinks />

        <div className="sidebar-bottom">
          <div className="sidebar-callout">
            <div className="sidebar-callout-icon">
              <Sparkles />
            </div>
            <div>
              <strong>Keep ideas moving</strong>
              <p>Plan, connect and collaborate from one place.</p>
            </div>
            <ArrowUpRight className="sidebar-callout-arrow" />
          </div>

          <div className="sidebar-bottom-rule" />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" className="sidebar-user-trigger">
                <Avatar className="sidebar-avatar">
                  <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
                <span className="sidebar-user-copy">
                  <strong>{user?.displayName}</strong>
                  <small>{user?.email}</small>
                </span>
                <ChevronDown className="sidebar-user-chevron" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" side="top" className="w-60">
              <DropdownMenuLabel>
                <span className="block text-sm">{user?.displayName}</span>
                <span className="mt-1 block text-xs font-normal text-muted-foreground">
                  {user?.email}
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => navigate("/settings/profile")}>
                <Settings2 /> Profile settings
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void handleLogout()}>
                <LogOut /> Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      <div className="main-column">
        <header className="app-topbar">
          <div className="topbar-leading">
            <span className="topbar-mobile-mark">N</span>
            <PanelLeft className="topbar-panel-icon" aria-hidden="true" />
            <div className="topbar-context">
              <span>Workspace</span>
              <span className="topbar-slash">/</span>
              <strong>{title}</strong>
            </div>
          </div>

          <div className="topbar-actions">
            <Badge tone="success" className="topbar-session-badge">
              <ShieldCheck />
              Secure session
            </Badge>
            <div className="topbar-divider" />
            <Link
              to="/settings/profile"
              className="topbar-profile"
              aria-label="Open profile settings"
            >
              <Avatar className="topbar-avatar">
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
            </Link>
            <Button
              variant="ghost"
              size="icon"
              className="topbar-signout"
              onClick={() => void handleLogout()}
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut />
            </Button>
          </div>
        </header>

        <div className="mobile-navigation">
          <NavigationLinks compact />
        </div>

        <main className="page-content" id="main-content">
          <Outlet />
        </main>

        <footer className="workspace-footer">
          <span className="workspace-footer-brand">
            <span className="footer-mark">N</span>
            NEXUS WORKSPACE
          </span>
          <span>
            <Activity aria-hidden="true" />
            Identity and sessions managed by Clerk
          </span>
        </footer>
      </div>
    </div>
  );
}

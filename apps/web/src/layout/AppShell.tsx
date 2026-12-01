import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { Badge, Button } from "../components/ui";

const navigation = [
  { to: "/", label: "Overview", icon: "⌂", end: true },
  { to: "/analytics", label: "Analytics", icon: "▥" },
  { to: "/planner", label: "Content planner", icon: "▦" },
  { to: "/chat", label: "Chat", icon: "◌" },
  { to: "/accounts", label: "Social accounts", icon: "◎" },
];
const titles: Record<string, string> = {
  "/": "Overview",
  "/analytics": "Analytics",
  "/planner": "Content planner",
  "/chat": "Chat",
  "/accounts": "Social accounts",
  "/settings/profile": "Profile settings",
};

function LinkBrand() {
  return (
    <Link to="/" className="brand" aria-label="Nexus overview">
      <span className="brand-mark">N</span>
      <span>Nexus</span>
    </Link>
  );
}
function NavigationLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="app-navigation" aria-label="Primary navigation">
      {navigation.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) =>
            `navigation-link ${isActive ? "active" : ""}`
          }
        >
          <span className="navigation-icon" aria-hidden="true">
            {item.icon}
          </span>
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

export function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const title = titles[location.pathname] || "Workspace";

  async function handleLogout() {
    const revoked = await logout();
    navigate("/login", {
      replace: true,
      state: {
        logoutNotice: revoked
          ? "Your server session has been revoked."
          : "Signed out locally. The API was unavailable, so server-side revocation could not be confirmed.",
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
        <div className="sidebar-label">WORKSPACE</div>
        <NavigationLinks />
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <span className="status-dot" />
            Your workspace is private
          </div>
          <div className="sidebar-user">
            <div className="avatar avatar-small">
              {user?.displayName.slice(0, 1).toUpperCase()}
            </div>
            <div className="sidebar-user-copy">
              <strong>{user?.displayName}</strong>
              <span>{user?.email}</span>
            </div>
          </div>
        </div>
      </aside>

      <div className="main-column">
        <header className="app-topbar">
          <div className="mobile-brand">
            <LinkBrand />
          </div>
          <div className="topbar-context">
            <span className="context-dot" />
            NEXUS <span>/</span> {title}
          </div>
          <div className="topbar-actions">
            <Badge tone="success">Secure session</Badge>
            <NavLink
              to="/settings/profile"
              className="topbar-profile"
              aria-label="Open profile settings"
            >
              <span className="avatar avatar-top">
                {user?.displayName.slice(0, 1).toUpperCase()}
              </span>
            </NavLink>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              Sign out
            </Button>
          </div>
        </header>
        <div className="mobile-navigation">
          <NavigationLinks />
        </div>
        <main className="page-content" id="main-content">
          <Outlet />
        </main>
        <footer className="workspace-footer">
          <span>NEXUS WORKSPACE</span>
          <span>
            Access tokens stay in memory · Refresh session in a secure cookie
          </span>
        </footer>
      </div>
    </div>
  );
}

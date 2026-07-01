import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import ThemeToggle from "./ThemeToggle";

const navItems = [
  { label: "Dashboard", path: "/dashboard" },
  { label: "Play", path: "/lobby" },
  { label: "Play vs Bot", path: "/play-bot" },
  { label: "Leaderboard", path: "/leaderboard" },
  { label: "Profile", path: "/profile" },
  { label: "Settings", path: "/settings" },
];

export default function DashboardSidebar() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  function handleNav(path) {
    navigate(path);
    setSidebarOpen(false);
  }

  return (
    <>
      <button
        className={`sidebar-toggle ${sidebarOpen ? "open" : ""}`}
        onClick={() => setSidebarOpen(!sidebarOpen)}
        aria-label="Toggle sidebar"
      >
        <span />
        <span />
        <span />
      </button>

      <div
        className={`sidebar-overlay ${sidebarOpen ? "active" : ""}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`dashboard-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="dashboard-sidebar-header">
          <div className="sidebar-logo">W</div>
          <h2>Whotopia</h2>
        </div>
        <nav className="dashboard-nav">
          {navItems.map((item) => (
            <button
              key={item.path}
              className={`nav-link${location.pathname === item.path ? " active" : ""}`}
              onClick={() => handleNav(item.path)}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="dashboard-sidebar-footer">
          <ThemeToggle />
          <p>&copy; 2026 Whotopia</p>
        </div>
      </aside>
    </>
  );
}

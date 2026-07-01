import { useState } from "react";
import { useNavigate } from "react-router-dom";
import ThemeToggle from "./ThemeToggle";
import Home from "../pages/Home";
import About from "../pages/About";
import Features from "../pages/Features";
import HowToPlay from "../pages/HowToPlay";
import Community from "../pages/Community";
import Contact from "../pages/Contact";

const pages = [
  { key: "home", label: "Home", component: Home },
  { key: "about", label: "About", component: About },
  { key: "features", label: "Features", component: Features },
  { key: "how-to-play", label: "How to Play", component: HowToPlay },
  { key: "community", label: "Community", component: Community },
  { key: "contact", label: "Contact", component: Contact },
];

export default function LandingLayout() {
  const [activePage, setActivePage] = useState("home");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const PageComponent = pages.find((p) => p.key === activePage).component;

  return (
    <div className="app">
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

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">W</div>
          <h2>Whotopia</h2>
        </div>
        <nav className="sidebar-nav">
          {pages.map((page) => (
            <button
              key={page.key}
              className={`nav-link${activePage === page.key ? " active" : ""}`}
              onClick={() => {
                setActivePage(page.key);
                setSidebarOpen(false);
              }}
            >
              {page.label}
            </button>
          ))}
          <button
            className="nav-link"
            onClick={() => {
              setSidebarOpen(false);
              navigate("/login");
            }}
          >
            Sign In
          </button>
        </nav>
        <div className="sidebar-footer">
          <ThemeToggle />
          <p>&copy; 2026 Whotopia</p>
        </div>
      </aside>

      <main className="main-content">
        <PageComponent />
        <footer className="footer">
          <div className="container">
            <div className="footer-content">
              <div className="footer-brand">
                <div className="sidebar-logo footer-logo">W</div>
                <h3>Whotopia</h3>
                <p>The ultimate destination for Whot card game enthusiasts.</p>
              </div>
              <div className="footer-links">
                <h4>Quick Links</h4>
                {pages.map((page) => (
                  <button
                    key={page.key}
                    className="footer-link-btn"
                    onClick={() => setActivePage(page.key)}
                  >
                    {page.label}
                  </button>
                ))}
              </div>
              <div className="footer-links">
                <h4>Legal</h4>
                <a href="#">Privacy Policy</a>
                <a href="#">Terms of Service</a>
                <a href="#">Cookie Policy</a>
              </div>
            </div>
            <div className="footer-bottom">
              <p>&copy; {new Date().getFullYear()} Whotopia. All rights reserved.</p>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}

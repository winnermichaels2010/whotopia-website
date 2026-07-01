import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { getUserDocument } from "../lib/firestore";
import { useTheme } from "../hooks/useTheme";
import DashboardSidebar from "../components/DashboardSidebar";

export default function Settings() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [userData, setUserData] = useState(null);

  useEffect(() => {
    if (user) {
      getUserDocument(user.uid).then(setUserData).catch(console.error);
    }
  }, [user]);

  if (!user) {
    return (
      <div className="loading-screen">
        <p>Please sign in to access settings.</p>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <DashboardSidebar />
      <main className="dashboard-main">
        <header className="dashboard-header">
          <div className="dashboard-header-left">
            <h1>Settings</h1>
            <p className="dashboard-subtitle">Customize your experience</p>
          </div>
          <div className="dashboard-header-right">
            <button className="btn btn-secondary" onClick={() => { logout(); navigate("/"); }}>
              Sign Out
            </button>
          </div>
        </header>

        <div className="settings-content">
          <section className="settings-section">
            <h2>Appearance</h2>
            <div className="settings-card">
              <div className="settings-row">
                <div className="settings-row-info">
                  <span className="settings-row-label">Theme</span>
                  <span className="settings-row-desc">Switch between dark and light mode</span>
                </div>
                <button className="btn btn-secondary" onClick={toggleTheme}>
                  {theme === "dark" ? "☀️ Light Mode" : "🌙 Dark Mode"}
                </button>
              </div>
            </div>
          </section>

          <section className="settings-section">
            <h2>Profile</h2>
            <div className="settings-card">
              <div className="settings-row">
                <div className="settings-row-info">
                  <span className="settings-row-label">Username</span>
                  <span className="settings-row-desc">{userData?.username || user.displayName || "Player"}</span>
                </div>
              </div>
              <div className="settings-row">
                <div className="settings-row-info">
                  <span className="settings-row-label">Email</span>
                  <span className="settings-row-desc">{user.email}</span>
                </div>
              </div>
              <div className="settings-row">
                <div className="settings-row-info">
                  <span className="settings-row-label">Rank</span>
                  <span className="settings-row-desc">{userData?.rank || "Bronze"}</span>
                </div>
              </div>
            </div>
          </section>

          <section className="settings-section">
            <h2>Game Preferences</h2>
            <div className="settings-card">
              <div className="settings-row">
                <div className="settings-row-info">
                  <span className="settings-row-label">Default Cards Per Player</span>
                  <span className="settings-row-desc">Number of cards dealt at game start</span>
                </div>
                <span className="settings-value">7</span>
              </div>
              <div className="settings-row">
                <div className="settings-row-info">
                  <span className="settings-row-label">Points to Win</span>
                  <span className="settings-row-desc">Target score to win a match</span>
                </div>
                <span className="settings-value">500</span>
              </div>
            </div>
          </section>

          <section className="settings-section">
            <h2>Account</h2>
            <div className="settings-card">
              <div className="settings-row">
                <div className="settings-row-info">
                  <span className="settings-row-label">Sign Out</span>
                  <span className="settings-row-desc">Sign out of your account</span>
                </div>
                <button
                  className="btn btn-secondary"
                  onClick={() => { logout(); navigate("/"); }}
                >
                  Sign Out
                </button>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

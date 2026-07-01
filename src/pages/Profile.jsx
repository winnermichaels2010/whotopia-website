import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { getUserDocument } from "../lib/firestore";
import DashboardSidebar from "../components/DashboardSidebar";

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [userData, setUserData] = useState(null);

  useEffect(() => {
    if (user) {
      getUserDocument(user.uid).then(setUserData).catch(console.error);
    }
  }, [user]);

  if (!user) {
    return (
      <div className="loading-screen">
        <p>Please sign in to view your profile.</p>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <DashboardSidebar />
      <main className="dashboard-main">
        <header className="dashboard-header">
          <div className="dashboard-header-left">
            <h1>Profile</h1>
            <p className="dashboard-subtitle">Your player info</p>
          </div>
          <div className="dashboard-header-right">
            <button className="btn btn-secondary" onClick={() => { logout(); navigate("/"); }}>
              Sign Out
            </button>
          </div>
        </header>

        <div className="profile-content">
          <div className="profile-card">
            <div className="profile-avatar-large">
              {userData?.avatar
                ? <img src={userData.avatar} alt={userData?.username} />
                : (userData?.username?.charAt(0) || user.displayName?.charAt(0) || "P").toUpperCase()
              }
            </div>
            <h2 className="profile-name">{userData?.username || user.displayName || "Player"}</h2>
            <span className="profile-rank">{userData?.rank || "Bronze"}</span>
          </div>

          <div className="dashboard-stats-grid">
            <div className="dashboard-stat-card">
              <div className="stat-icon">🏆</div>
              <div className="stat-info">
                <span className="stat-value">{userData?.wins || 0}</span>
                <span className="stat-label">Wins</span>
              </div>
            </div>
            <div className="dashboard-stat-card">
              <div className="stat-icon">💔</div>
              <div className="stat-info">
                <span className="stat-value">{userData?.losses || 0}</span>
                <span className="stat-label">Losses</span>
              </div>
            </div>
            <div className="dashboard-stat-card">
              <div className="stat-icon">🎮</div>
              <div className="stat-info">
                <span className="stat-value">{userData?.gamesPlayed || 0}</span>
                <span className="stat-label">Games Played</span>
              </div>
            </div>
            <div className="dashboard-stat-card">
              <div className="stat-icon">📊</div>
              <div className="stat-info">
                <span className="stat-value">
                  {userData?.gamesPlayed > 0
                    ? Math.round(((userData?.wins || 0) / userData.gamesPlayed) * 100)
                    : 0
                  }%
                </span>
                <span className="stat-label">Win Rate</span>
              </div>
            </div>
          </div>

          <div className="profile-details">
            <div className="settings-card">
              <div className="settings-row">
                <div className="settings-row-info">
                  <span className="settings-row-label">Email</span>
                  <span className="settings-row-desc">{user.email}</span>
                </div>
              </div>
              <div className="settings-row">
                <div className="settings-row-info">
                  <span className="settings-row-label">Member Since</span>
                  <span className="settings-row-desc">
                    {user.metadata?.creationTime
                      ? new Date(user.metadata.creationTime).toLocaleDateString()
                      : "N/A"
                    }
                  </span>
                </div>
              </div>
              <div className="settings-row">
                <div className="settings-row-info">
                  <span className="settings-row-label">Coins</span>
                  <span className="settings-row-desc">{userData?.coins || 0}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

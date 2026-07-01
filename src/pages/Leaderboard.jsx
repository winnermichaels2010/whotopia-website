import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { getUserDocument } from "../lib/firestore";
import DashboardSidebar from "../components/DashboardSidebar";

export default function Leaderboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [userData, setUserData] = useState(null);

  useEffect(() => {
    if (user) {
      getUserDocument(user.uid).then(setUserData).catch(console.error);
    }
  }, [user]);

  const topPlayers = [
    { rank: 1, name: "WhotKing", wins: 342, gamesPlayed: 512, badge: "🥇" },
    { rank: 2, name: "CardMaster", wins: 289, gamesPlayed: 430, badge: "🥈" },
    { rank: 3, name: "GameChanger", wins: 256, gamesPlayed: 390, badge: "🥉" },
    { rank: 4, name: "AcePlayer", wins: 210, gamesPlayed: 350, badge: "4️⃣" },
    { rank: 5, name: "WhotPro", wins: 198, gamesPlayed: 310, badge: "5️⃣" },
  ];

  return (
    <div className="dashboard">
      <DashboardSidebar />
      <main className="dashboard-main">
        <header className="dashboard-header">
          <div className="dashboard-header-left">
            <h1>Leaderboard</h1>
            <p className="dashboard-subtitle">Top Whot players</p>
          </div>
          <div className="dashboard-header-right">
            {user && (
              <div className="dashboard-user-badge">
                <div className="dashboard-avatar">
                  {userData?.avatar
                    ? <img src={userData.avatar} alt={userData?.username} />
                    : userData?.username?.charAt(0).toUpperCase() || "P"
                  }
                </div>
                <span className="dashboard-rank">{userData?.rank || "Bronze"}</span>
              </div>
            )}
            <button className="btn btn-secondary" onClick={() => { logout(); navigate("/"); }}>
              Sign Out
            </button>
          </div>
        </header>

        <div className="leaderboard-content">
          <div className="leaderboard-list">
            {topPlayers.map((p) => (
              <div key={p.rank} className={`leaderboard-row ${p.rank <= 3 ? "leaderboard-top" : ""}`}>
                <span className="leaderboard-rank">{p.badge}</span>
                <div className="leaderboard-avatar">
                  {p.name.charAt(0)}
                </div>
                <span className="leaderboard-name">{p.name}</span>
                <div className="leaderboard-stats">
                  <span className="leaderboard-wins">{p.wins} wins</span>
                  <span className="leaderboard-games">{p.gamesPlayed} games</span>
                </div>
                <span className="leaderboard-winrate">
                  {Math.round((p.wins / p.gamesPlayed) * 100)}%
                </span>
              </div>
            ))}
          </div>

          {user && (
            <div className="leaderboard-your-rank">
              <h3>Your Stats</h3>
              <div className="leaderboard-row">
                <span className="leaderboard-rank">--</span>
                <div className="leaderboard-avatar">
                  {userData?.username?.charAt(0).toUpperCase() || "P"}
                </div>
                <span className="leaderboard-name">{userData?.username || user.displayName || "You"}</span>
                <div className="leaderboard-stats">
                  <span className="leaderboard-wins">{userData?.wins || 0} wins</span>
                  <span className="leaderboard-games">{userData?.gamesPlayed || 0} games</span>
                </div>
                <span className="leaderboard-winrate">
                  {userData?.gamesPlayed > 0
                    ? Math.round(((userData?.wins || 0) / userData.gamesPlayed) * 100) + "%"
                    : "0%"
                  }
                </span>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

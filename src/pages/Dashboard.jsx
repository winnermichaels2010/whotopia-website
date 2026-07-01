import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { getUserDocument } from "../lib/firestore";
import { createRoom } from "../lib/rooms";
import DashboardSidebar from "../components/DashboardSidebar";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [userData, setUserData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) {
      getUserDocument(user.uid)
        .then((data) => {
          if (!data) {
            setError("User profile not found");
          } else {
            setUserData(data);
          }
        })
        .catch((err) => {
          console.error("Failed to load user data:", err);
          setError(err.message || "Failed to load user data");
        });
    }
  }, [user]);

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  async function handleCreateRoom() {
    try {
      const { roomCode } = await createRoom(
        { uid: user.uid, username: userData?.username, displayName: user.displayName, avatar: userData?.avatar },
        { name: `${userData?.username || "Player"}'s Room`, isPrivate: false, maxPlayers: 4 },
      );
      navigate(`/room/${roomCode}`);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleQuickPlay() {
    navigate("/lobby");
  }

  if (error) {
    return (
      <div className="loading-screen">
        <p className="auth-error">{error}</p>
        <button className="btn btn-primary" onClick={() => window.location.reload()}>
          Retry
        </button>
      </div>
    );
  }

  if (!userData) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <div className="dashboard">
      <DashboardSidebar />

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div className="dashboard-header-left">
            <h1>Welcome, {userData.username || user.displayName}</h1>
            <p className="dashboard-subtitle">Ready for a game?</p>
          </div>
          <div className="dashboard-header-right">
            <div className="dashboard-user-badge">
              <div className="dashboard-avatar">
                {userData.avatar
                  ? <img src={userData.avatar} alt={userData.username} />
                  : userData.username?.charAt(0).toUpperCase()
                }
              </div>
              <span className="dashboard-rank">{userData.rank}</span>
            </div>
            <button className="btn btn-secondary" onClick={handleLogout}>
              Sign Out
            </button>
          </div>
        </header>

        <div className="dashboard-stats-grid">
          <div className="dashboard-stat-card">
            <div className="stat-icon">🏆</div>
            <div className="stat-info">
              <span className="stat-value">{userData.wins}</span>
              <span className="stat-label">Wins</span>
            </div>
          </div>
          <div className="dashboard-stat-card">
            <div className="stat-icon">💔</div>
            <div className="stat-info">
              <span className="stat-value">{userData.losses}</span>
              <span className="stat-label">Losses</span>
            </div>
          </div>
          <div className="dashboard-stat-card">
            <div className="stat-icon">🎮</div>
            <div className="stat-info">
              <span className="stat-value">{userData.gamesPlayed}</span>
              <span className="stat-label">Games Played</span>
            </div>
          </div>
          <div className="dashboard-stat-card">
            <div className="stat-icon">🪙</div>
            <div className="stat-info">
              <span className="stat-value">{userData.coins}</span>
              <span className="stat-label">Coins</span>
            </div>
          </div>
        </div>

        <div className="dashboard-content">
          <div className="dashboard-card clickable" onClick={() => navigate("/play-bot")}>
            <h3>🤖 Play vs Bot</h3>
            <p>Practice against AI. No waiting, no login needed!</p>
            <button className="btn btn-primary">Play Now</button>
          </div>
          <div className="dashboard-card clickable" onClick={handleQuickPlay}>
            <h3>Quick Play</h3>
            <p>Jump into a game with random opponents.</p>
            <button className="btn btn-primary">Find Game</button>
          </div>
          <div className="dashboard-card clickable" onClick={handleCreateRoom}>
            <h3>Create Room</h3>
            <p>Start a private room and invite friends.</p>
            <button className="btn btn-primary">Create Room</button>
          </div>
          <div className="dashboard-card clickable" onClick={() => navigate("/lobby")}>
            <h3>Game Lobby</h3>
            <p>Browse public rooms or join with a code.</p>
            <button className="btn btn-primary">Browse Rooms</button>
          </div>
        </div>
      </main>
    </div>
  );
}

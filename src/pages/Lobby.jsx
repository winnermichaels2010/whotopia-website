/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { getUserDocument } from "../lib/firestore";
import { createRoom, joinRoom, subscribeToPublicRooms } from "../lib/rooms";
import DashboardSidebar from "../components/DashboardSidebar";

function PlayerAvatars({ players }) {
  const max = 4;
  const visible = players.slice(0, max);
  const extra = players.length - max;

  return (
    <div className="player-avatars">
      {visible.map((p, i) => (
        <div key={p.uid} className="player-avatar-sm" style={{ zIndex: max - i }}>
          {p.avatar ? <img src={p.avatar} alt={p.username} /> : p.username.charAt(0).toUpperCase()}
        </div>
      ))}
      {extra > 0 && <span className="player-extra">+{extra}</span>}
    </div>
  );
}

export default function Lobby() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [userData, setUserData] = useState(null);
  const [publicRooms, setPublicRooms] = useState([]);
  const [joinCode, setJoinCode] = useState("");
  const [joinError, setJoinError] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [roomName, setRoomName] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [createLoading, setCreateLoading] = useState(false);
  const [joinLoading, setJoinLoading] = useState(false);
  const [userDataError, setUserDataError] = useState("");

  useEffect(() => {
    if (user) {
      getUserDocument(user.uid)
        .then((data) => {
          if (!data) {
            setUserDataError("User profile not found");
          } else {
            setUserData(data);
          }
        })
        .catch((err) => {
          console.error("Failed to load user data:", err);
          setUserDataError(err.message || "Failed to load user data");
        });
    }
  }, [user]);

  useEffect(() => {
    const unsub = subscribeToPublicRooms(setPublicRooms);
    return unsub;
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setCreateLoading(true);
    try {
      const { roomCode } = await createRoom(
        { uid: user.uid, username: userData?.username, displayName: user.displayName, avatar: userData?.avatar },
        { name: roomName || `${userData?.username || "Player"}'s Room`, isPrivate, maxPlayers },
      );
      navigate(`/room/${roomCode}`);
    } catch (err) {
      setJoinError(err.message);
    } finally {
      setCreateLoading(false);
    }
  }

  async function handleJoinCode(e) {
    e.preventDefault();
    setJoinError("");
    setJoinLoading(true);
    try {
      const room = await joinRoom(
        joinCode.toUpperCase(),
        { uid: user.uid, username: userData?.username, displayName: user.displayName, avatar: userData?.avatar },
      );
      navigate(`/room/${room.roomCode}`);
    } catch (err) {
      setJoinError(err.message);
    } finally {
      setJoinLoading(false);
    }
  }

  async function handleJoinRoom(room) {
    setJoinError("");
    try {
      await joinRoom(
        room.roomCode,
        { uid: user.uid, username: userData?.username, displayName: user.displayName, avatar: userData?.avatar },
      );
      navigate(`/room/${room.roomCode}`);
    } catch (err) {
      setJoinError(err.message);
    }
  }

  async function handleLogout() {
    await logout();
    navigate("/");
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

      <main className="dashboard-main lobby-main">
        <header className="dashboard-header">
          <div className="dashboard-header-left">
            <h1>Play</h1>
            <p className="dashboard-subtitle">Create or join a room</p>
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
            <button className="btn btn-secondary" onClick={handleLogout}>Sign Out</button>
          </div>
        </header>

        <div className="lobby-actions">
          <button className="btn btn-primary lobby-action-btn" onClick={() => setCreateOpen(true)}>
            Create Room
          </button>

          <form className="join-form" onSubmit={handleJoinCode}>
            <input
              className="form-input join-input"
              type="text"
              placeholder="Enter room code"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              maxLength={6}
            />
            <button className="btn btn-primary" type="submit" disabled={joinLoading || joinCode.length < 6}>
              {joinLoading ? "Joining..." : "Join"}
            </button>
          </form>
        </div>

        {joinError && <p className="auth-error">{joinError}</p>}

        <section className="public-rooms-section">
          <h2>Public Rooms</h2>
          {publicRooms.length === 0 ? (
            <div className="empty-state">
              <p>No public rooms available. Create one!</p>
            </div>
          ) : (
            <div className="room-list">
              {publicRooms.map((room) => (
                <div key={room.id} className="room-card">
                  <div className="room-card-info">
                    <h3>{room.name}</h3>
                    <div className="room-meta">
                      <span className="room-host">Host: {room.players?.[0]?.username || "Unknown"}</span>
                      <span className="room-players">{room.players?.length || 0}/{room.maxPlayers || 4} players</span>
                    </div>
                  </div>
                  <PlayerAvatars players={room.players || []} />
                  <button
                    className="btn btn-primary room-join-btn"
                    onClick={() => handleJoinRoom(room)}
                    disabled={room.players?.length >= room.maxPlayers}
                  >
                    {room.players?.length >= room.maxPlayers ? "Full" : "Join"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {createOpen && (
        <div className="modal-overlay" onClick={() => setCreateOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Create Room</h2>
            <form onSubmit={handleCreate} className="auth-form">
              <input
                className="form-input"
                type="text"
                placeholder="Room name"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
              />
              <div className="form-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={isPrivate}
                    onChange={(e) => setIsPrivate(e.target.checked)}
                  />
                  Private room
                </label>
              </div>
              <div className="form-group">
                <label className="select-label">
                  Max players
                  <select
                    className="form-input"
                    value={maxPlayers}
                    onChange={(e) => setMaxPlayers(Number(e.target.value))}
                  >
                    <option value={2}>2 Players</option>
                    <option value={3}>3 Players</option>
                    <option value={4}>4 Players</option>
                  </select>
                </label>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={createLoading}>
                  {createLoading ? "Creating..." : "Create Room"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

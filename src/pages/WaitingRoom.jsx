/* eslint-disable react/prop-types */
import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useRoom } from "../hooks/useRoom";
import { getUserDocument } from "../lib/firestore";
import {
  leaveRoom,
  toggleReady,
  kickPlayer,
  startGame,
  getRoomByCode,
} from "../lib/rooms";
import DashboardSidebar from "../components/DashboardSidebar";

function PlayerSlot({ player, isCurrent, isHostUser, onKick }) {
  return (
    <div className={`player-slot ${isCurrent ? "current" : ""} ${player.isReady ? "ready" : "not-ready"}`}>
      <div className="player-slot-avatar">
        {player.avatar
          ? <img src={player.avatar} alt={player.username} />
          : player.username.charAt(0).toUpperCase()
        }
        {player.isHost && <span className="host-badge">H</span>}
      </div>
      <div className="player-slot-info">
        <span className="player-slot-name">
          {player.username}
          {isCurrent && <span className="you-badge">You</span>}
        </span>
        <span className="player-slot-status">
          {player.isReady ? "Ready" : "Not Ready"}
        </span>
      </div>
      <div className="player-slot-actions">
        {isHostUser && !player.isHost && (
          <button
            className="btn-kick"
            onClick={() => onKick(player.uid)}
            title="Kick player"
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
}

function EmptySlot() {
  return (
    <div className="player-slot empty">
      <div className="player-slot-avatar empty-avatar">?</div>
      <div className="player-slot-info">
        <span className="player-slot-name">Waiting for player...</span>
      </div>
    </div>
  );
}

export default function WaitingRoom() {
  const { roomCode } = useParams();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [userData, setUserData] = useState(null);
  const [error, setError] = useState("");
  const [roomId, setRoomId] = useState(null);

  const handleDelete = useCallback(() => {
    navigate("/lobby", { replace: true });
  }, [navigate]);

  useEffect(() => {
    if (user) getUserDocument(user.uid).then(setUserData);
  }, [user]);

  useEffect(() => {
    if (!roomCode) return;
    getRoomByCode(roomCode).then((room) => {
      if (room) {
        setRoomId(room.id);
      } else {
        navigate("/lobby", { replace: true });
      }
    });
  }, [roomCode, navigate]);

  const { room: liveRoom, loading: roomLoading } = useRoom(roomId, handleDelete);

  useEffect(() => {
    if (liveRoom && liveRoom.status === "playing") {
      navigate(`/game/${liveRoom.roomCode}`, { replace: true });
    }
  }, [liveRoom, navigate]);

  async function handleLeave() {
    if (roomId) await leaveRoom(roomId, user.uid);
    navigate("/lobby");
  }

  async function handleReady() {
    if (roomId) await toggleReady(roomId, user.uid);
  }

  async function handleStart() {
    if (!roomId) return;
    try {
      await startGame(roomId, user.uid);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleKick(targetUid) {
    if (!roomId) return;
    try {
      await kickPlayer(roomId, user.uid, targetUid);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  if (!userData || roomLoading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
      </div>
    );
  }

  if (!liveRoom) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
      </div>
    );
  }

  const isHostUser = liveRoom.hostId === user.uid;
  const currentPlayer = liveRoom.players?.find((p) => p.uid === user.uid);
  const allReady = liveRoom.players?.every((p) => p.isReady);
  const maxSlots = liveRoom.maxPlayers || 4;
  const emptySlots = maxSlots - (liveRoom.players?.length || 0);

  return (
    <div className="dashboard">
      <DashboardSidebar />

      <main className="dashboard-main waitingroom-main">
        <header className="dashboard-header">
          <div className="dashboard-header-left">
            <h1>{liveRoom.name}</h1>
            <p className="dashboard-subtitle">
              Room code: <strong className="room-code-display">{liveRoom.roomCode}</strong>
              {" "}&mdash; Share this code with friends!
            </p>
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

        {error && <p className="auth-error">{error}</p>}

        <div className="waitingroom-content">
          <div className="players-section">
            <h2>Players ({liveRoom.players?.length || 0}/{maxSlots})</h2>
            <div className="players-grid">
              {liveRoom.players?.map((player) => (
                <PlayerSlot
                  key={player.uid}
                  player={player}
                  isCurrent={player.uid === user.uid}
                  isHostUser={isHostUser}
                  onKick={handleKick}
                />
              ))}
              {Array.from({ length: emptySlots }).map((_, i) => (
                <EmptySlot key={`empty-${i}`} />
              ))}
            </div>
          </div>

          <div className="waitingroom-actions">
            <button
              className={`btn ${currentPlayer?.isReady ? "btn-secondary" : "btn-primary"} ready-btn`}
              onClick={handleReady}
            >
              {currentPlayer?.isReady ? "Not Ready" : "Ready"}
            </button>

            {isHostUser && (
              <button
                className="btn btn-primary start-btn"
                onClick={handleStart}
                disabled={liveRoom.players?.length < 2}
              >
                {liveRoom.players?.length < 2
                  ? "Waiting for players..."
                  : allReady
                    ? "Start Game"
                    : "Start Anyway"
                }
              </button>
            )}

            <button className="btn btn-secondary leave-btn" onClick={handleLeave}>
              Leave Room
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

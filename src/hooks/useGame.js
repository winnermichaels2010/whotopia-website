import { useEffect, useState, useCallback } from "react";
import { subscribeToGame } from "../lib/gameService";

export function useGame(roomCode) {
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!roomCode) return;
    setLoading(true);
    setError(null);

    const unsub = subscribeToGame(roomCode, (data) => {
      if (!data) {
        setError("Room not found");
        setLoading(false);
        return;
      }
      setRoom(data);
      setLoading(false);
    }, (err) => {
      console.error("Game subscription error:", err);
      setError(err.message || "Game connection lost");
      setLoading(false);
    });

    return unsub;
  }, [roomCode]);

  const gameState = room?.gameState || null;

  const currentPlayerId = gameState?.playerOrder?.[gameState?.currentPlayerIndex] || null;

  const myHand = useCallback(
    (uid) => {
      if (!gameState?.handMap) return [];
      return gameState.handMap[uid] || [];
    },
    [gameState],
  );

  const isMyTurn = useCallback(
    (uid) => currentPlayerId === uid,
    [currentPlayerId],
  );

  const players = room?.players || [];

  return {
    room,
    gameState,
    currentPlayerId,
    myHand,
    isMyTurn,
    players,
    loading,
    error,
  };
}

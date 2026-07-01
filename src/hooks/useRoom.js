import { useEffect, useState, useCallback } from "react";
import { subscribeToRoom } from "../lib/rooms";

export function useRoom(roomId, onDelete) {
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!roomId) return;

    setLoading(true);
    setError(null);

    const unsub = subscribeToRoom(roomId, (data) => {
      if (!data) {
        if (onDelete) onDelete();
        setLoading(false);
        setRoom(null);
        return;
      }
      setRoom(data);
      setLoading(false);
    }, (err) => {
      console.error("Room subscription error:", err);
      setError(err.message || "Room connection lost");
      setLoading(false);
    });

    return unsub;
  }, [roomId, onDelete]);

  const currentPlayer = useCallback(
    (uid) => room?.players?.find((p) => p.uid === uid) || null,
    [room],
  );

  const isHost = useCallback((uid) => room?.hostId === uid, [room]);

  return { room, loading, error, currentPlayer, isHost };
}

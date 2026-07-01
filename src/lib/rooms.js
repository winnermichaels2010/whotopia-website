import {
  doc, getDoc, updateDoc, deleteDoc, arrayUnion, arrayRemove,
  collection, query, where, onSnapshot, serverTimestamp, addDoc,
  getDocs,
} from "firebase/firestore";
import { db } from "../firebase";
import { startGameInFirestore } from "./gameService";

export async function getRoomByCode(roomCode) {
  const snap = await getDocs(query(collection(db, "rooms"), where("roomCode", "==", roomCode)));
  if (snap.empty) return null;
  return { id: snap.docs[0].id, ...snap.docs[0].data() };
}

function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export async function createRoom(host, { name, isPrivate, maxPlayers }) {
  const roomCode = generateRoomCode();

  const existing = await getDocs(query(collection(db, "rooms"), where("roomCode", "==", roomCode)));
  if (!existing.empty) {
    return createRoom(host, { name, isPrivate, maxPlayers });
  }

  const player = {
    uid: host.uid,
    username: host.username || host.displayName || "Player",
    avatar: host.avatar || "",
    isReady: false,
    isHost: true,
    joinedAt: serverTimestamp(),
  };

  const roomRef = await addDoc(collection(db, "rooms"), {
    roomCode,
    hostId: host.uid,
    name,
    isPrivate,
    maxPlayers: maxPlayers || 4,
    players: [player],
    status: "waiting",
    createdAt: serverTimestamp(),
    gameSettings: {
      pointsToWin: 500,
      cardsPerPlayer: 7,
      timerEnabled: true,
      timerSeconds: 30,
    },
  });

  return { id: roomRef.id, roomCode };
}

export async function joinRoom(roomCode, user) {
  const snap = await getDocs(query(collection(db, "rooms"), where("roomCode", "==", roomCode)));
  if (snap.empty) throw new Error("Room not found");

  const roomDoc = snap.docs[0];
  const room = { id: roomDoc.id, ...roomDoc.data() };

  if (room.status !== "waiting") throw new Error("Game already started");
  if (room.players.length >= room.maxPlayers) throw new Error("Room is full");
  if (room.players.some((p) => p.uid === user.uid)) return room;

  const player = {
    uid: user.uid,
    username: user.username || user.displayName || "Player",
    avatar: user.avatar || "",
    isReady: false,
    isHost: false,
    joinedAt: serverTimestamp(),
  };

  await updateDoc(doc(db, "rooms", room.id), {
    players: arrayUnion(player),
  });

  return { id: room.id, roomCode: room.roomCode };
}

export async function leaveRoom(roomId, uid) {
  const roomRef = doc(db, "rooms", roomId);
  const snap = await getDoc(roomRef);
  if (!snap.exists()) return;

  const room = snap.data();

  if (room.hostId === uid) {
    await deleteDoc(roomRef);
    return;
  }

  const player = room.players.find((p) => p.uid === uid);
  if (player) {
    await updateDoc(roomRef, {
      players: arrayRemove(player),
    });
  }
}

export async function toggleReady(roomId, uid) {
  const roomRef = doc(db, "rooms", roomId);
  const snap = await getDoc(roomRef);
  if (!snap.exists()) return;

  const room = snap.data();
  const player = room.players.find((p) => p.uid === uid);
  if (!player) return;

  const idx = room.players.indexOf(player);
  const updated = [...room.players];
  updated[idx] = { ...player, isReady: !player.isReady };

  await updateDoc(roomRef, { players: updated });
}

export async function kickPlayer(roomId, hostId, targetUid) {
  const roomRef = doc(db, "rooms", roomId);
  const snap = await getDoc(roomRef);
  if (!snap.exists()) throw new Error("Room not found");

  const room = snap.data();
  if (room.hostId !== hostId) throw new Error("Only host can kick players");
  if (targetUid === hostId) throw new Error("Host cannot kick themselves");

  const player = room.players.find((p) => p.uid === targetUid);
  if (!player) throw new Error("Player not found");

  await updateDoc(roomRef, {
    players: arrayRemove(player),
  });
}

export async function updateGameSettings(roomId, hostId, settings) {
  const roomRef = doc(db, "rooms", roomId);
  const snap = await getDoc(roomRef);
  if (!snap.exists()) throw new Error("Room not found");

  const room = snap.data();
  if (room.hostId !== hostId) throw new Error("Only host can change settings");

  await updateDoc(roomRef, { gameSettings: settings });
}

export async function startGame(roomId, hostId) {
  const roomRef = doc(db, "rooms", roomId);
  const snap = await getDoc(roomRef);
  if (!snap.exists()) throw new Error("Room not found");

  const room = snap.data();
  if (room.hostId !== hostId) throw new Error("Only host can start the game");
  if (room.players.length < 2) throw new Error("Need at least 2 players to start");

  await startGameInFirestore(roomId, hostId);
}

export function subscribeToRoom(roomId, callback, onError) {
  const roomRef = doc(db, "rooms", roomId);
  return onSnapshot(roomRef, (snap) => {
    if (snap.exists()) {
      callback({ id: snap.id, ...snap.data() });
    } else {
      callback(null);
    }
  }, (error) => {
    console.error("Room subscription error:", error);
    if (onError) onError(error);
  });
}

export function subscribeToPublicRooms(callback, onError) {
  const q = query(
    collection(db, "rooms"),
    where("status", "==", "waiting"),
    where("isPrivate", "==", false),
  );
  return onSnapshot(q, (snap) => {
    const rooms = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    callback(rooms);
  }, (error) => {
    console.error("Public rooms subscription error:", error);
    if (onError) onError(error);
  });
}

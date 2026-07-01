import { doc, getDoc, setDoc, collection, query, where, getDocs, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";

export async function createUserDocument(uid, username, email) {
  const userRef = doc(db, "users", uid);
  const snap = await getDoc(userRef);
  if (!snap.exists()) {
    await setDoc(userRef, {
      uid,
      username,
      email,
      avatar: "",
      wins: 0,
      losses: 0,
      gamesPlayed: 0,
      rank: "Unranked",
      coins: 100,
      createdAt: serverTimestamp(),
    });
  }
  return userRef;
}

export async function getUserDocument(uid) {
  const userRef = doc(db, "users", uid);
  const snap = await getDoc(userRef);
  if (snap.exists()) {
    return { id: snap.id, ...snap.data() };
  }
  return null;
}

export async function usernameExists(username) {
  const usersRef = collection(db, "users");
  const q = query(usersRef, where("username", "==", username));
  const snap = await getDocs(q);
  return !snap.empty;
}

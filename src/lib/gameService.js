import {
  doc, updateDoc, getDoc, runTransaction, collection,
  query, where, getDocs, serverTimestamp, onSnapshot,
} from "firebase/firestore";
import { db } from "../firebase";
import {
  createInitialGameState, canPlay, applyCardEffect,
  resolvePendingDraws, advanceTurn, checkWinner,
  calculateScores, reshuffleDiscardPile,
  getNextPlayerIndex, createDeck, shuffle,
} from "./gameEngine";

export async function startGameInFirestore(roomId, hostId) {
  const roomRef = doc(db, "rooms", roomId);

  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(roomRef);
    if (!snap.exists()) throw new Error("Room not found");

    const room = snap.data();
    if (room.hostId !== hostId) throw new Error("Only host can start game");
    if (room.players.length < 2) throw new Error("Need at least 2 players");

    const gameState = createInitialGameState(room.players, room.gameSettings || {});

    const gameData = {
      ...gameState,
      totalScores: {},
      roundNumber: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    Object.keys(gameData.handMap).forEach((uid) => {
      gameData.handMap[uid] = gameData.handMap[uid];
    });

    transaction.update(roomRef, {
      status: "playing",
      gameState: gameData,
    });
  });
}

async function getGameState(roomCode) {
  const snap = await getDocs(
    query(collection(db, "rooms"), where("roomCode", "==", roomCode)),
  );
  if (snap.empty) return null;
  const doc_ = snap.docs[0];
  return { id: doc_.id, ...doc_.data() };
}

export async function playCard(roomCode, playerId, cardIndex) {
  const snap = await getDocs(
    query(collection(db, "rooms"), where("roomCode", "==", roomCode)),
  );
  if (snap.empty) throw new Error("Room not found");
  const roomRef = doc(db, "rooms", snap.docs[0].id);

  await runTransaction(db, async (transaction) => {
    const roomSnap = await transaction.get(roomRef);
    if (!roomSnap.exists()) throw new Error("Room not found");

    const room = roomSnap.data();
    const gs = JSON.parse(JSON.stringify(room.gameState));

    if (gs.gameOver) throw new Error("Game is already over");
    if (gs.playerOrder[gs.currentPlayerIndex] !== playerId) {
      throw new Error("Not your turn");
    }
    if (gs.turnPhase === 'declare') throw new Error("Must declare a shape first");

    const hand = gs.handMap[playerId];
    if (!hand || cardIndex < 0 || cardIndex >= hand.length) {
      throw new Error("Invalid card index");
    }

    const card = hand[cardIndex];
    if (!canPlay(card, gs.topCard, gs.declaredShape, gs.pendingDraws)) {
      throw new Error("Card cannot be played");
    }

    hand.splice(cardIndex, 1);
    gs.discardPile.push(card);
    gs.topCard = card;
    gs.declaredShape = null;
    gs.pendingDraws = 0;

    if (card.special === 'general-market') {
      const giverShape = gs.topCard.shape;
      for (const uid of gs.playerOrder) {
        if (uid === playerId) continue;
        const otherHand = gs.handMap[uid];
        const idx = otherHand.findIndex((c) => c.shape === giverShape);
        if (idx !== -1) {
          const given = otherHand.splice(idx, 1)[0];
          hand.push(given);
        } else {
          if (gs.drawPile.length === 0) reshuffleDiscardPile(gs);
          if (gs.drawPile.length > 0) otherHand.push(gs.drawPile.shift());
        }
      }
      advanceTurn(gs);
      gs.lastAction = { type: 'general-market', player: playerId, shape: giverShape };
    } else {
      const stateAfterEffect = applyCardEffect(card, gs);
      Object.assign(gs, stateAfterEffect);
    }

    const winnerId = checkWinner(gs.handMap);
    if (winnerId) {
      gs.gameOver = true;
      gs.winnerId = winnerId;
      const roundScores = calculateScores(gs.handMap, winnerId);
      for (const [uid, score] of Object.entries(roundScores)) {
        gs.totalScores[uid] = (gs.totalScores[uid] || 0) + score;
      }
      const targetScore = gs.settings.pointsToWin;
      let gameWinner = null;
      for (const uid of gs.playerOrder) {
        if ((gs.totalScores[uid] || 0) >= targetScore) {
          gameWinner = uid;
          break;
        }
      }
      if (!gameWinner) {
        gs.gameOver = false;
      }
      gs.scores = roundScores;
      gs.lastAction = {
        type: 'win',
        player: winnerId,
        roundScores: roundScores,
      };
    }

    transaction.update(roomRef, {
      gameState: gs,
      updatedAt: serverTimestamp(),
    });
  });
}

export async function drawCardFromDeck(roomCode, playerId) {
  const snap = await getDocs(
    query(collection(db, "rooms"), where("roomCode", "==", roomCode)),
  );
  if (snap.empty) throw new Error("Room not found");
  const roomRef = doc(db, "rooms", snap.docs[0].id);

  await runTransaction(db, async (transaction) => {
    const roomSnap = await transaction.get(roomRef);
    if (!roomSnap.exists()) throw new Error("Room not found");

    const room = roomSnap.data();
    const gs = JSON.parse(JSON.stringify(room.gameState));

    if (gs.gameOver) throw new Error("Game is over");
    if (gs.playerOrder[gs.currentPlayerIndex] !== playerId) {
      throw new Error("Not your turn");
    }
    if (gs.turnPhase === 'declare') throw new Error("Must declare a shape first");

    if (gs.drawPile.length === 0) {
      Object.assign(gs, reshuffleDiscardPile(gs));
    }

    const drawnCard = gs.drawPile.shift();
    if (!drawnCard) throw new Error("No cards to draw");
    gs.handMap[playerId].push(drawnCard);
    gs.turnPhase = 'drawn';
    gs.pendingDraws = 0;
    gs.lastAction = { type: 'draw', player: playerId };

    transaction.update(roomRef, {
      gameState: gs,
      updatedAt: serverTimestamp(),
    });
  });
}

export async function passTurnAfterDraw(roomCode, playerId) {
  const snap = await getDocs(
    query(collection(db, "rooms"), where("roomCode", "==", roomCode)),
  );
  if (snap.empty) throw new Error("Room not found");
  const roomRef = doc(db, "rooms", snap.docs[0].id);

  await runTransaction(db, async (transaction) => {
    const roomSnap = await transaction.get(roomRef);
    if (!roomSnap.exists()) throw new Error("Room not found");

    const room = roomSnap.data();
    const gs = JSON.parse(JSON.stringify(room.gameState));

    if (gs.playerOrder[gs.currentPlayerIndex] !== playerId) {
      throw new Error("Not your turn");
    }
    if (gs.turnPhase !== 'drawn') throw new Error("Can only pass after drawing");

    advanceTurn(gs);
    gs.lastAction = { type: 'pass', player: playerId };

    transaction.update(roomRef, {
      gameState: gs,
      updatedAt: serverTimestamp(),
    });
  });
}

export async function declareShape(roomCode, playerId, shape) {
  const snap = await getDocs(
    query(collection(db, "rooms"), where("roomCode", "==", roomCode)),
  );
  if (snap.empty) throw new Error("Room not found");
  const roomRef = doc(db, "rooms", snap.docs[0].id);

  await runTransaction(db, async (transaction) => {
    const roomSnap = await transaction.get(roomRef);
    if (!roomSnap.exists()) throw new Error("Room not found");

    const room = roomSnap.data();
    const gs = JSON.parse(JSON.stringify(room.gameState));

    if (gs.playerOrder[gs.currentPlayerIndex] !== playerId) {
      throw new Error("Not your turn");
    }
    if (gs.turnPhase !== 'declare') throw new Error("No whot to declare for");
    if (!['circle', 'square', 'triangle', 'cross', 'star'].includes(shape)) {
      throw new Error("Invalid shape");
    }

    gs.declaredShape = shape;
    advanceTurn(gs);
    gs.lastAction = { type: 'declare', player: playerId, shape };

    transaction.update(roomRef, {
      gameState: gs,
      updatedAt: serverTimestamp(),
    });
  });
}

export async function resolveDrawPenalty(roomCode, cardIndex) {
  const snap = await getDocs(
    query(collection(db, "rooms"), where("roomCode", "==", roomCode)),
  );
  if (snap.empty) throw new Error("Room not found");
  const roomRef = doc(db, "rooms", snap.docs[0].id);

  await runTransaction(db, async (transaction) => {
    const roomSnap = await transaction.get(roomRef);
    if (!roomSnap.exists()) throw new Error("Room not found");

    const room = roomSnap.data();
    const gs = JSON.parse(JSON.stringify(room.gameState));
    const playerId = gs.playerOrder[gs.currentPlayerIndex];

    if (gs.pendingDraws <= 0) throw new Error("No draw penalty pending");

    if (cardIndex !== undefined && cardIndex >= 0) {
      const hand = gs.handMap[playerId];
      const card = hand[cardIndex];
      if (card && (card.special === 'pick-two' || card.special === 'pick-three')) {
        if (!canPlay(card, gs.topCard, gs.declaredShape, gs.pendingDraws)) {
          throw new Error("Cannot play this card");
        }
        hand.splice(cardIndex, 1);
        gs.discardPile.push(card);
        gs.topCard = card;

        const effectState = applyCardEffect(card, gs);
        Object.assign(gs, effectState);

        transaction.update(roomRef, {
          gameState: gs,
          updatedAt: serverTimestamp(),
        });
        return;
      }
    }

    const hand = gs.handMap[playerId];
    const stateAfter = resolvePendingDraws(gs, hand);
    Object.assign(gs, stateAfter);

    advanceTurn(gs);
    gs.lastAction = {
      type: 'drew-penalty',
      player: playerId,
      count: gs.lastAction?.count || 0,
    };

    transaction.update(roomRef, {
      gameState: gs,
      updatedAt: serverTimestamp(),
    });
  });
}

export function subscribeToGame(roomCode, callback, onError) {
  const q = query(collection(db, "rooms"), where("roomCode", "==", roomCode));
  return onSnapshot(q, (snap) => {
    if (snap.empty) {
      callback(null);
      return;
    }
    const doc_ = snap.docs[0];
    callback({ id: doc_.id, ...doc_.data() });
  }, (error) => {
    console.error("Game subscription error:", error);
    if (onError) onError(error);
  });
}

export async function playDrawnCard(roomCode, playerId, cardIndex) {
  const snap = await getDocs(
    query(collection(db, "rooms"), where("roomCode", "==", roomCode)),
  );
  if (snap.empty) throw new Error("Room not found");
  const roomRef = doc(db, "rooms", snap.docs[0].id);

  await runTransaction(db, async (transaction) => {
    const roomSnap = await transaction.get(roomRef);
    if (!roomSnap.exists()) throw new Error("Room not found");

    const room = roomSnap.data();
    const gs = JSON.parse(JSON.stringify(room.gameState));

    if (gs.playerOrder[gs.currentPlayerIndex] !== playerId) {
      throw new Error("Not your turn");
    }
    if (gs.turnPhase !== 'drawn') throw new Error("Can only play drawn card right after drawing");

    const hand = gs.handMap[playerId];
    const card = hand[cardIndex];
    const lastDrawnIdx = hand.length - 1;

    if (cardIndex !== lastDrawnIdx) throw new Error("Can only play the card you just drew");

    if (!canPlay(card, gs.topCard, gs.declaredShape, 0)) {
      throw new Error("Card cannot be played");
    }

    hand.splice(cardIndex, 1);
    gs.discardPile.push(card);
    gs.topCard = card;
    gs.declaredShape = null;

    if (card.special === 'general-market') {
      const giverShape = gs.topCard.shape;
      for (const uid of gs.playerOrder) {
        if (uid === playerId) continue;
        const otherHand = gs.handMap[uid];
        const idx = otherHand.findIndex((c) => c.shape === giverShape);
        if (idx !== -1) {
          const given = otherHand.splice(idx, 1)[0];
          hand.push(given);
        } else {
          if (gs.drawPile.length === 0) reshuffleDiscardPile(gs);
          if (gs.drawPile.length > 0) otherHand.push(gs.drawPile.shift());
        }
      }
      advanceTurn(gs);
      gs.lastAction = { type: 'general-market', player: playerId, shape: giverShape };
    } else {
      const stateAfter = applyCardEffect(card, gs);
      Object.assign(gs, stateAfter);
    }

    const winnerId = checkWinner(gs.handMap);
    if (winnerId) {
      gs.gameOver = true;
      gs.winnerId = winnerId;
      const roundScores = calculateScores(gs.handMap, winnerId);
      for (const [uid, score] of Object.entries(roundScores)) {
        gs.totalScores[uid] = (gs.totalScores[uid] || 0) + score;
        gs.scores = roundScores;
      }
      const targetScore = gs.settings.pointsToWin;
      let gameWinner = null;
      for (const uid of gs.playerOrder) {
        if ((gs.totalScores[uid] || 0) >= targetScore) {
          gameWinner = uid;
          break;
        }
      }
      if (!gameWinner) {
        gs.gameOver = false;
      }
      gs.lastAction = { type: 'win', player: winnerId, roundScores };
    }

    transaction.update(roomRef, {
      gameState: gs,
      updatedAt: serverTimestamp(),
    });
  });
}

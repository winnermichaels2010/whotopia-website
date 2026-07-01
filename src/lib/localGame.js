import {
  canPlay, applyCardEffect, advanceTurn, checkWinner,
  calculateScores, reshuffleDiscardPile, createInitialGameState,
  SHAPES,
} from "./gameEngine";

export function createLocalGame(players, settings) {
  return createInitialGameState(players, settings);
}

export function localPlayCard(gameState, playerId, cardIndex) {
  const gs = JSON.parse(JSON.stringify(gameState));
  if (gs.gameOver) throw new Error("Game is over");
  if (gs.playerOrder[gs.currentPlayerIndex] !== playerId) throw new Error("Not your turn");
  if (gs.turnPhase === "declare") throw new Error("Must declare a shape first");

  const hand = gs.handMap[playerId];
  if (!hand || cardIndex < 0 || cardIndex >= hand.length) throw new Error("Invalid card");

  const card = hand[cardIndex];
  if (!canPlay(card, gs.topCard, gs.declaredShape, gs.pendingDraws)) {
    throw new Error("Card cannot be played");
  }

  hand.splice(cardIndex, 1);
  gs.discardPile.push(card);
  gs.topCard = card;
  gs.declaredShape = null;
  gs.pendingDraws = 0;

  if (card.special === "general-market") {
    const giverShape = gs.topCard.shape;
    for (const uid of gs.playerOrder) {
      if (uid === playerId) continue;
      const otherHand = gs.handMap[uid];
      const idx = otherHand.findIndex((c) => c.shape === giverShape);
      if (idx !== -1) {
        hand.push(...otherHand.splice(idx, 1));
      } else {
        if (gs.drawPile.length === 0) reshuffleDiscardPile(gs);
        if (gs.drawPile.length > 0) otherHand.push(gs.drawPile.shift());
      }
    }
    advanceTurn(gs);
    gs.lastAction = { type: "general-market", player: playerId, shape: giverShape };
  } else {
    const stateAfter = applyCardEffect(card, gs);
    Object.assign(gs, stateAfter);
  }

  return finalizeTurn(gs);
}

export function localDrawCard(gameState, playerId) {
  const gs = JSON.parse(JSON.stringify(gameState));
  if (gs.gameOver) throw new Error("Game is over");
  if (gs.playerOrder[gs.currentPlayerIndex] !== playerId) throw new Error("Not your turn");
  if (gs.turnPhase === "declare") throw new Error("Must declare shape first");

  if (gs.drawPile.length === 0) reshuffleDiscardPile(gs);
  const drawnCard = gs.drawPile.shift();
  if (!drawnCard) throw new Error("No cards to draw");
  gs.handMap[playerId].push(drawnCard);
  gs.turnPhase = "drawn";
  gs.pendingDraws = 0;
  gs.lastAction = { type: "draw", player: playerId };

  return gs;
}

export function localPassTurn(gameState, playerId) {
  const gs = JSON.parse(JSON.stringify(gameState));
  if (gs.playerOrder[gs.currentPlayerIndex] !== playerId) throw new Error("Not your turn");
  if (gs.turnPhase !== "drawn") throw new Error("Can only pass after drawing");

  advanceTurn(gs);
  gs.lastAction = { type: "pass", player: playerId };
  return gs;
}

export function localDeclareShape(gameState, playerId, shape) {
  const gs = JSON.parse(JSON.stringify(gameState));
  if (gs.playerOrder[gs.currentPlayerIndex] !== playerId) throw new Error("Not your turn");
  if (gs.turnPhase !== "declare") throw new Error("No whot to declare for");
  if (!SHAPES.includes(shape)) throw new Error("Invalid shape");

  gs.declaredShape = shape;
  advanceTurn(gs);
  gs.lastAction = { type: "declare", player: playerId, shape };
  return gs;
}

export function localPlayDrawnCard(gameState, playerId, cardIndex) {
  const gs = JSON.parse(JSON.stringify(gameState));
  if (gs.playerOrder[gs.currentPlayerIndex] !== playerId) throw new Error("Not your turn");
  if (gs.turnPhase !== "drawn") throw new Error("Can only play drawn card after drawing");

  const hand = gs.handMap[playerId];
  const lastIdx = hand.length - 1;
  if (cardIndex !== lastIdx) throw new Error("Can only play the card you just drew");

  const card = hand[cardIndex];
  if (!canPlay(card, gs.topCard, gs.declaredShape, 0)) {
    throw new Error("Card cannot be played");
  }

  hand.splice(cardIndex, 1);
  gs.discardPile.push(card);
  gs.topCard = card;
  gs.declaredShape = null;

  if (card.special === "general-market") {
    const giverShape = gs.topCard.shape;
    for (const uid of gs.playerOrder) {
      if (uid === playerId) continue;
      const otherHand = gs.handMap[uid];
      const idx = otherHand.findIndex((c) => c.shape === giverShape);
      if (idx !== -1) {
        hand.push(...otherHand.splice(idx, 1));
      } else {
        if (gs.drawPile.length === 0) reshuffleDiscardPile(gs);
        if (gs.drawPile.length > 0) otherHand.push(gs.drawPile.shift());
      }
    }
    advanceTurn(gs);
    gs.lastAction = { type: "general-market", player: playerId, shape: giverShape };
  } else if (card.special === "whot") {
    gs.turnPhase = "declare";
    gs.lastAction = { type: "whot-played", player: playerId };
  } else {
    const stateAfter = applyCardEffect(card, gs);
    Object.assign(gs, stateAfter);
  }

  return finalizeTurn(gs);
}

export function localResolvePenalty(gameState, cardIndex) {
  const gs = JSON.parse(JSON.stringify(gameState));
  const playerId = gs.playerOrder[gs.currentPlayerIndex];

  if (gs.pendingDraws <= 0) throw new Error("No draw penalty pending");

  if (cardIndex !== undefined && cardIndex >= 0) {
    const hand = gs.handMap[playerId];
    const card = hand[cardIndex];
    if (card && (card.special === "pick-two" || card.special === "pick-three")) {
      if (!canPlay(card, gs.topCard, gs.declaredShape, gs.pendingDraws)) {
        throw new Error("Cannot play this card");
      }
      hand.splice(cardIndex, 1);
      gs.discardPile.push(card);
      gs.topCard = card;
      const effectState = applyCardEffect(card, gs);
      Object.assign(gs, effectState);
      return gs;
    }
  }

  const hand = gs.handMap[playerId];
  const draws = gs.pendingDraws;
  for (let i = 0; i < draws; i++) {
    if (gs.drawPile.length === 0) reshuffleDiscardPile(gs);
    if (gs.drawPile.length > 0) hand.push(gs.drawPile.shift());
  }
  gs.pendingDraws = 0;
  gs.lastAction = { type: "drew-penalty", player: playerId, count: draws };
  advanceTurn(gs);
  return gs;
}

function finalizeTurn(gs) {
  const winnerId = checkWinner(gs.handMap);
  if (winnerId) {
    gs.gameOver = true;
    gs.winnerId = winnerId;
    const roundScores = calculateScores(gs.handMap, winnerId);
    for (const [uid, score] of Object.entries(roundScores)) {
      gs.totalScores[uid] = (gs.totalScores[uid] || 0) + score;
    }
    const target = gs.settings.pointsToWin;
    let gameWinner = null;
    for (const uid of gs.playerOrder) {
      if ((gs.totalScores[uid] || 0) >= target) {
        gameWinner = uid;
        break;
      }
    }
    if (!gameWinner) gs.gameOver = false;
    gs.scores = roundScores;
    gs.lastAction = { type: "win", player: winnerId, roundScores };
  }
  return gs;
}

export const SHAPES = ['circle', 'square', 'triangle', 'cross', 'star'];

export const SHAPE_LABELS = {
  circle: 'Circle',
  square: 'Square',
  triangle: 'Triangle',
  cross: 'Cross',
  star: 'Star',
  whot: 'Whot',
};

export const SHAPE_ICONS = {
  circle: '\u25CF',
  square: '\u25A0',
  triangle: '\u25B2',
  cross: '\u2716',
  star: '\u2605',
  whot: '\u26A1',
};

export const SHAPE_COLORS = {
  circle: '#ef4444',
  square: '#3b82f6',
  triangle: '#22c55e',
  cross: '#a855f7',
  star: '#f59e0b',
  whot: '#ec4899',
};

export const NUMBERS = [1, 2, 3, 4, 5, 7, 8, 10, 11, 12, 13, 14];

export const SPECIAL_CARDS = {
  1: 'hold-on',
  2: 'pick-two',
  5: 'pick-three',
  8: 'suspension',
};

export const SPECIAL_LABELS = {
  'hold-on': 'HOLD ON',
  'pick-two': 'PICK 2',
  'pick-three': 'PICK 3',
  'suspension': 'SUSPENSION',
  'general-market': 'GENERAL MARKET',
  'whot': 'WHOT',
};

export function createCard(shape, value) {
  const isWhot = shape === 'whot';
  const special = isWhot ? 'whot' : (SPECIAL_CARDS[value] || null);
  const isGeneralMarket = shape === 'star' && value === 14;
  return {
    shape,
    value,
    special: isGeneralMarket ? 'general-market' : special,
    id: `${shape}-${value}`,
  };
}

export function createDeck() {
  const deck = [];
  for (const shape of SHAPES) {
    for (const num of NUMBERS) {
      deck.push(createCard(shape, num));
    }
  }
  for (let i = 1; i <= 5; i++) {
    deck.push(createCard('whot', i));
  }
  return deck;
}

export function shuffle(deck) {
  const d = [...deck];
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

export function deal(deck, numPlayers, cardsPerPlayer) {
  const hands = [];
  let idx = 0;
  for (let p = 0; p < numPlayers; p++) {
    hands.push(deck.slice(idx, idx + cardsPerPlayer));
    idx += cardsPerPlayer;
  }
  const remaining = deck.slice(idx);
  const topCard = remaining.shift();
  return { hands, drawPile: remaining, topCard };
}

export function canPlay(card, topCard, declaredShape, pendingDraws) {
  if (pendingDraws > 0) {
    return card.special === 'pick-two' || card.special === 'pick-three';
  }
  if (card.special === 'whot') return true;
  if (declaredShape && card.shape === declaredShape) return true;
  if (!topCard) return true;
  if (card.shape === topCard.shape) return true;
  if (card.value === topCard.value) return true;
  return false;
}

export function getNextPlayerIndex(currentIndex, playerOrder, direction) {
  const total = playerOrder.length;
  let next = (currentIndex + direction + total) % total;
  return next;
}

export function applyCardEffect(card, gameState) {
  const state = { ...gameState };
  const { playerOrder, currentPlayerIndex, turnDirection } = state;

  switch (card.special) {
    case 'hold-on':
    case 'suspension': {
      const skipIndex = getNextPlayerIndex(currentPlayerIndex, playerOrder, turnDirection);
      const newIndex = getNextPlayerIndex(skipIndex, playerOrder, turnDirection);
      state.currentPlayerIndex = newIndex;
      state.lastAction = {
        type: 'skip',
        skippedPlayer: playerOrder[skipIndex],
      };
      break;
    }
    case 'pick-two': {
      state.pendingDraws += 2;
      break;
    }
    case 'pick-three': {
      state.pendingDraws += 3;
      break;
    }
    case 'general-market': {
      state.turnPhase = 'market';
      state.lastAction = { type: 'general-market' };
      break;
    }
    case 'whot': {
      state.turnPhase = 'declare';
      state.lastAction = { type: 'whot-played' };
      break;
    }
    default: {
      advanceTurn(state);
      break;
    }
  }

  return state;
}

export function advanceTurn(gameState) {
  const state = { ...gameState };
  state.currentPlayerIndex = getNextPlayerIndex(
    state.currentPlayerIndex,
    state.playerOrder,
    state.turnDirection,
  );
  state.turnPhase = 'play';
  return state;
}

export function resolvePendingDraws(gameState, playerHand) {
  const state = { ...gameState };
  const draws = state.pendingDraws;
  if (draws <= 0) return state;

  const drawn = [];
  for (let i = 0; i < draws; i++) {
    if (state.drawPile.length === 0) {
      reshuffleDiscardPile(state);
    }
    if (state.drawPile.length > 0) {
      drawn.push(state.drawPile.shift());
    }
  }
  playerHand.push(...drawn);

  state.pendingDraws = 0;
  state.lastAction = {
    type: 'draw-cards',
    count: draws,
    player: state.playerOrder[state.currentPlayerIndex],
  };

  return state;
}

export function reshuffleDiscardPile(gameState) {
  const state = { ...gameState };
  if (state.discardPile.length <= 1) return state;
  const top = state.discardPile.pop();
  state.drawPile = shuffle(state.discardPile);
  state.discardPile = [top];
  return state;
}

export function checkWinner(hands) {
  for (const [uid, hand] of Object.entries(hands)) {
    if (hand.length === 0) return uid;
  }
  return null;
}

export function calculateHandScore(hand) {
  let score = 0;
  for (const card of hand) {
    if (card.special === 'whot') {
      score += 50;
    } else if (card.special === 'general-market') {
      score += 30;
    } else if (card.special === 'pick-two' || card.special === 'pick-three') {
      score += 20;
    } else if (card.special === 'hold-on' || card.special === 'suspension') {
      score += 15;
    } else {
      score += card.value;
    }
  }
  return score;
}

export function calculateScores(hands, winnerUid) {
  const scores = {};
  for (const [uid, hand] of Object.entries(hands)) {
    scores[uid] = calculateHandScore(hand);
  }
  if (winnerUid) {
    const winnerGain = Object.entries(scores)
      .filter(([uid]) => uid !== winnerUid)
      .reduce((sum, [, s]) => sum + s, 0);
    scores[winnerUid] = -winnerGain;
  }
  return scores;
}

export function createInitialGameState(players, settings) {
  const cardsPerPlayer = settings.cardsPerPlayer || 7;
  const deck = shuffle(createDeck());
  const playerOrder = players.map((p) => p.uid);
  const { hands, drawPile, topCard } = deal(deck, players.length, cardsPerPlayer);

  const handMap = {};
  playerOrder.forEach((uid, i) => {
    handMap[uid] = hands[i];
  });

  return {
    playerOrder,
    turnDirection: 1,
    currentPlayerIndex: 0,
    handMap,
    drawPile,
    discardPile: [topCard],
    topCard,
    declaredShape: null,
    pendingDraws: 0,
    turnPhase: 'play',
    gameOver: false,
    winnerId: null,
    scores: {},
    lastAction: null,
    settings: {
      pointsToWin: settings.pointsToWin || 500,
      cardsPerPlayer,
    },
    totalScores: {},
    players,
  };
}

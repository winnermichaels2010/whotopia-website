/* eslint-disable react/prop-types */
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  SHAPE_ICONS, SHAPE_COLORS, SHAPE_LABELS,
  SPECIAL_LABELS, canPlay,
} from "../lib/gameEngine";
import {
  createLocalGame, localPlayCard, localDrawCard,
  localPassTurn, localDeclareShape, localPlayDrawnCard,
  localResolvePenalty,
} from "../lib/localGame";

const BOT_UID = "bot-1";

function WhotCard({ card, onClick, disabled, small, selected, style }) {
  const color = SHAPE_COLORS[card.shape] || "#888";
  const icon = SHAPE_ICONS[card.shape] || "?";
  const isWhot = card.shape === "whot";
  const label = card.special ? SPECIAL_LABELS[card.special] : null;
  const displayValue = isWhot ? "W" : card.value;

  return (
    <button
      className={`whot-card ${small ? "whot-card-small" : ""} ${selected ? "whot-card-selected" : ""} ${disabled ? "whot-card-disabled" : "whot-card-enabled"}`}
      onClick={onClick}
      disabled={disabled}
      style={{ "--card-color": color, ...style }}
    >
      <div className="whot-card-corner whot-card-corner-top">
        <span className="whot-card-value">{displayValue}</span>
        <span className="whot-card-icon">{icon}</span>
      </div>
      <div className="whot-card-center">
        <span className="whot-card-center-icon">{icon}</span>
      </div>
      {label && <div className="whot-card-label">{label}</div>}
      <div className="whot-card-corner whot-card-corner-bottom">
        <span className="whot-card-icon">{icon}</span>
        <span className="whot-card-value">{displayValue}</span>
      </div>
    </button>
  );
}

function OpponentPanel({ player, cardCount, isCurrentTurn }) {
  return (
    <div className={`opponent-panel ${isCurrentTurn ? "opponent-turn" : ""}`}>
      <div className="opponent-avatar">
        {player.avatar
          ? <img src={player.avatar} alt={player.username} />
          : player.username?.charAt(0).toUpperCase()
        }
      </div>
      <div className="opponent-info">
        <span className="opponent-name">{player.username}</span>
        <span className="opponent-cards">{cardCount} cards</span>
      </div>
      {isCurrentTurn && <div className="turn-indicator-dot" />}
    </div>
  );
}

function ShapePicker({ onSelect, onCancel }) {
  const shapes = ["circle", "square", "triangle", "cross", "star"];
  return (
    <div className="shape-picker-overlay">
      <div className="shape-picker">
        <h3>Declare Shape</h3>
        <p>Choose the next shape to play:</p>
        <div className="shape-picker-grid">
          {shapes.map((shape) => (
            <button
              key={shape}
              className="shape-picker-btn"
              style={{ "--shape-color": SHAPE_COLORS[shape] }}
              onClick={() => onSelect(shape)}
            >
              <span className="shape-picker-icon">{SHAPE_ICONS[shape]}</span>
              <span className="shape-picker-label">{SHAPE_LABELS[shape]}</span>
            </button>
          ))}
        </div>
        <button className="btn btn-secondary shape-picker-cancel" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}

function WinnerScreen({ gameState, players, onPlayAgain, onLeave }) {
  const winnerId = gameState.winnerId;
  const winner = players.find((p) => p.uid === winnerId);
  const scores = gameState.totalScores || {};
  const roundScores = gameState.scores || {};
  const sorted = [...players].sort((a, b) => (scores[b.uid] || 0) - (scores[a.uid] || 0));

  return (
    <div className="winner-overlay">
      <div className="winner-modal">
        <div className="winner-trophy">🏆</div>
        <h2 className="winner-title">{winner?.username || "Player"} Wins!</h2>
        <p className="winner-subtitle">Round Scores</p>
        <div className="winner-scores">
          {sorted.map((p, i) => (
            <div key={p.uid} className={`winner-score-row ${p.uid === winnerId ? "winner-highlight" : ""}`}>
              <span className="winner-rank">#{i + 1}</span>
              <span className="winner-name">{p.username}</span>
              <span className="winner-round-score">{roundScores[p.uid] || 0} pts</span>
              <span className="winner-total-score">Total: {scores[p.uid] || 0}</span>
            </div>
          ))}
        </div>
        <div className="winner-actions">
          <button className="btn btn-primary" onClick={onPlayAgain}>Play Again</button>
          <button className="btn btn-secondary" onClick={onLeave}>Leave</button>
        </div>
      </div>
    </div>
  );
}

function DrawPile({ count, onClick, disabled }) {
  return (
    <button
      className={`draw-pile ${disabled ? "draw-pile-disabled" : ""}`}
      onClick={onClick}
      disabled={disabled}
      title="Draw a card"
    >
      <div className="draw-pile-stack">
        {count > 0 ? (
          <>
            <div className="draw-pile-card draw-pile-card-3" />
            <div className="draw-pile-card draw-pile-card-2" />
            <div className="draw-pile-card draw-pile-card-1" />
          </>
        ) : (
          <div className="draw-pile-empty">Empty</div>
        )}
      </div>
      <span className="draw-pile-count">{count} cards</span>
    </button>
  );
}

function DiscardPile({ card }) {
  if (!card) {
    return <div className="discard-pile discard-pile-empty">No cards played</div>;
  }
  const color = SHAPE_COLORS[card.shape] || "#888";
  const icon = SHAPE_ICONS[card.shape] || "?";
  const isWhot = card.shape === "whot";
  const displayValue = isWhot ? "W" : card.value;
  const label = card.special ? SPECIAL_LABELS[card.special] : null;

  return (
    <div className="discard-pile" style={{ "--card-color": color }}>
      <div className="discard-card">
        <div className="whot-card-corner whot-card-corner-top">
          <span className="whot-card-value">{displayValue}</span>
          <span className="whot-card-icon">{icon}</span>
        </div>
        <div className="whot-card-center">
          <span className="whot-card-center-icon">{icon}</span>
        </div>
        {label && <div className="whot-card-label">{label}</div>}
        <div className="whot-card-corner whot-card-corner-bottom">
          <span className="whot-card-icon">{icon}</span>
          <span className="whot-card-value">{displayValue}</span>
        </div>
      </div>
    </div>
  );
}

function GameLog({ actions }) {
  const recent = (actions || []).slice(-5);
  return (
    <div className="game-log">
      <h4>Game Log</h4>
      <div className="game-log-entries">
        {recent.length === 0 && <span className="game-log-empty">Game started</span>}
        {recent.map((action, i) => (
          <div key={i} className={`game-log-entry ${action.type ? `game-log-${action.type}` : ""}`}>
            {formatAction(action)}
          </div>
        ))}
      </div>
    </div>
  );
}

function formatAction(action) {
  switch (action.type) {
    case "skip": return "Turn skipped";
    case "draw-cards": return `Drew ${action.count} card(s)`;
    case "draw": return "Drew a card";
    case "pass": return "Passed";
    case "declare": return `Declared ${SHAPE_LABELS[action.shape]}`;
    case "whot-played": return "Played WHOT!";
    case "general-market": return "GENERAL MARKET!";
    case "drew-penalty": return `Drew ${action.count} penalty card(s)`;
    case "win": return `${action.player === BOT_UID ? "Bot" : "You"} won!`;
    default: return `Action`;
  }
}

function getBotMove(gameState) {
  const hand = gameState.handMap[BOT_UID];
  const topCard = gameState.topCard;
  const declaredShape = gameState.declaredShape;
  const pendingDraws = gameState.pendingDraws;

  const playable = hand
    .map((card, index) => ({ card, index }))
    .filter(({ card }) => canPlay(card, topCard, declaredShape, pendingDraws));

  if (playable.length > 0) {
    playable.sort((a, b) => {
      const prio = (s) => {
        if (s === "whot") return 100;
        if (s === "pick-three") return 90;
        if (s === "pick-two") return 80;
        if (s === "suspension") return 70;
        if (s === "hold-on") return 60;
        if (s === "general-market") return 50;
        return 0;
      };
      return (prio(b.card.special) || b.card.value) - (prio(a.card.special) || a.card.value);
    });
    return { action: "play", cardIndex: playable[0].index };
  }

  return { action: "draw" };
}

function getBotShape(gameState) {
  const hand = gameState.handMap[BOT_UID];
  const counts = {};
  for (const card of hand) {
    if (card.shape !== "whot") {
      counts[card.shape] = (counts[card.shape] || 0) + 1;
    }
  }
  let best = "circle", bestCount = 0;
  for (const [shape, count] of Object.entries(counts)) {
    if (count > bestCount) { best = shape; bestCount = count; }
  }
  return best;
}

export default function PlayBot() {
  const navigate = useNavigate();
  const [gameState, setGameState] = useState(null);
  const [players, setPlayers] = useState(null);
  const [selectedCardIndex, setSelectedCardIndex] = useState(null);
  const [showShapePicker, setShowShapePicker] = useState(false);
  const [actionMsg, setActionMsg] = useState("");
  const [gameLog, setGameLog] = useState([]);
  const playerUid = useRef(`player-${Date.now()}`);

  useEffect(() => {
    const uid = playerUid.current;
    const gamePlayers = [
      { uid, username: "You", avatar: "" },
      { uid: BOT_UID, username: "Bot", avatar: "" },
    ];
    setPlayers(gamePlayers);
    const gs = createLocalGame(gamePlayers, { pointsToWin: 500, cardsPerPlayer: 7 });
    setGameState(gs);
    setGameLog([{ type: "start", text: "Game started! Your turn." }]);
  }, []);

  const humanUid = playerUid.current;
  const currentPlayerId = gameState?.playerOrder?.[gameState?.currentPlayerIndex] || null;
  const isHumanTurn = currentPlayerId === humanUid;
  const isBotTurn = currentPlayerId === BOT_UID;
  const myHand = gameState?.handMap?.[humanUid] || [];
  const isGameOver = gameState?.gameOver;
  const botCardCount = gameState?.handMap?.[BOT_UID]?.length || 0;

  const botTimerRef = useRef(null);

  useEffect(() => {
    if (!gameState || gameState.gameOver || !isBotTurn) return;
    const delay = gameState.turnPhase === "declare" ? 600 : 1000;
    botTimerRef.current = setTimeout(() => executeBotTurn(), delay);
    return () => {
      if (botTimerRef.current) {
        clearTimeout(botTimerRef.current);
        botTimerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameState, isBotTurn]);

  function addLog(action) {
    setGameLog((prev) => [...prev, action].slice(-20));
  }

  function botPlayCard() {
    const move = getBotMove(gameState);
    if (move.action === "play") {
      const card = gameState.handMap[BOT_UID][move.cardIndex];
      if (card.special === "whot") {
        const gsAfter = localPlayCard(gameState, BOT_UID, move.cardIndex);
        setGameState(gsAfter);
        addLog({ type: "whot-played" });
        setActionMsg("Bot played WHOT!");
      } else if (card.special === "general-market") {
        const gsAfter = localPlayCard(gameState, BOT_UID, move.cardIndex);
        setGameState(gsAfter);
        addLog({ type: "general-market" });
        setActionMsg("Bot played GENERAL MARKET!");
      } else {
        const gsAfter = localPlayCard(gameState, BOT_UID, move.cardIndex);
        setGameState(gsAfter);
        addLog({ type: "play" });
        setActionMsg("Bot played a card");
      }
      return true;
    }
    return false;
  }

  function botPlayDrawnCard() {
    const hand = gameState.handMap[BOT_UID];
    const lastIdx = hand.length - 1;
    const card = hand[lastIdx];
    if (canPlay(card, gameState.topCard, gameState.declaredShape, 0)) {
      if (card.special === "whot") {
        const gsAfter = localPlayDrawnCard(gameState, BOT_UID, lastIdx);
        setGameState(gsAfter);
        addLog({ type: "whot-played" });
        setActionMsg("Bot played WHOT!");
      } else {
        const gsAfter = localPlayDrawnCard(gameState, BOT_UID, lastIdx);
        setGameState(gsAfter);
        addLog({ type: "play" });
        setActionMsg("Bot played a card");
      }
      return true;
    }
    return false;
  }

  function executeBotTurn() {
    if (!gameState) return;
    try {
      if (gameState.turnPhase === "declare") {
        const shape = getBotShape(gameState);
        const next = localDeclareShape(gameState, BOT_UID, shape);
        setGameState(next);
        addLog({ type: "declare", shape });
        setActionMsg(`Bot declared ${SHAPE_LABELS[shape]}`);
        return;
      }

      if (gameState.pendingDraws > 0) {
        const playable = gameState.handMap[BOT_UID]
          .map((c, i) => ({ card: c, index: i }))
          .filter(({ card }) => canPlay(card, gameState.topCard, gameState.declaredShape, gameState.pendingDraws));
        const penaltyCard = playable.find(({ card }) => card.special === "pick-two" || card.special === "pick-three");
        const next = localResolvePenalty(gameState, penaltyCard ? penaltyCard.index : undefined);
        setGameState(next);
        addLog({ type: "drew-penalty", count: gameState.pendingDraws });
        return;
      }

      if (gameState.turnPhase === "drawn") {
        if (!botPlayDrawnCard()) {
          const gsAfter = localPassTurn(gameState, BOT_UID);
          setGameState(gsAfter);
          addLog({ type: "pass" });
          setActionMsg("Bot passed");
        }
        return;
      }

      if (!botPlayCard()) {
        const gsAfter = localDrawCard(gameState, BOT_UID);
        setGameState(gsAfter);
        addLog({ type: "draw" });
        setActionMsg("Bot drew a card");
      }
    } catch (err) {
      console.error("Bot error:", err);
      try {
        const gsAfter = localPassTurn(gameState, BOT_UID);
        setGameState(gsAfter);
        addLog({ type: "pass" });
      } catch (e2) {
        console.error("Bot pass failed:", e2);
      }
    }
  }

  function tryPlayDrawn() {
    if (!isHumanTurn || gameState?.turnPhase !== "drawn") return;
    const lastIdx = myHand.length - 1;
    const card = myHand[lastIdx];
    if (!card) return;
    try {
      if (card.special === "whot") {
        const next = localPlayDrawnCard(gameState, humanUid, lastIdx);
        setGameState(next);
        if (!next.gameOver) setShowShapePicker(true);
        setSelectedCardIndex(null);
        setActionMsg("");
        addLog({ type: "whot-played" });
        return;
      }
      const next = localPlayDrawnCard(gameState, humanUid, lastIdx);
      setGameState(next);
      setSelectedCardIndex(null);
      setActionMsg("");
    } catch (err) {
      setActionMsg(err.message);
    }
  }

  function handleCardSelect(index) {
    if (!isHumanTurn || gameState?.turnPhase === "drawn") return;
    setSelectedCardIndex((prev) => (prev === index ? null : index));
  }

  function handlePlayCard() {
    if (selectedCardIndex === null || !isHumanTurn || gameState?.turnPhase !== "play") return;
    const card = myHand[selectedCardIndex];
    if (!card) return;
    try {
      if (card.special === "general-market") {
        const next = localPlayCard(gameState, humanUid, selectedCardIndex);
        setGameState(next);
        setSelectedCardIndex(null);
        setActionMsg("");
        addLog({ type: "general-market" });
        return;
      }
      if (card.special === "whot") {
        const next = localPlayCard(gameState, humanUid, selectedCardIndex);
        setGameState(next);
        if (!next.gameOver) setShowShapePicker(true);
        setSelectedCardIndex(null);
        setActionMsg("");
        addLog({ type: "whot-played" });
        return;
      }
      const next = localPlayCard(gameState, humanUid, selectedCardIndex);
      setGameState(next);
      setSelectedCardIndex(null);
      setActionMsg("");
    } catch (err) {
      setActionMsg(err.message);
    }
  }

  function handleDrawCard() {
    if (!isHumanTurn) return;
    try {
      if (gameState?.pendingDraws > 0) {
        const next = localResolvePenalty(gameState, undefined);
        setGameState(next);
        addLog({ type: "drew-penalty", count: gameState.pendingDraws });
      } else if (gameState?.turnPhase === "play") {
        const next = localDrawCard(gameState, humanUid);
        setGameState(next);
        addLog({ type: "draw" });
      }
      setSelectedCardIndex(null);
      setActionMsg("");
    } catch (err) {
      setActionMsg(err.message);
    }
  }

  function handlePass() {
    if (!isHumanTurn || gameState?.turnPhase !== "drawn") return;
    try {
      const next = localPassTurn(gameState, humanUid);
      setGameState(next);
      setSelectedCardIndex(null);
      setActionMsg("");
      addLog({ type: "pass" });
    } catch (err) {
      setActionMsg(err.message);
    }
  }

  function handleDeclareShape(shape) {
    setShowShapePicker(false);
    try {
      const next = localDeclareShape(gameState, humanUid, shape);
      setGameState(next);
      setActionMsg("");
      addLog({ type: "declare", shape });
    } catch (err) {
      setActionMsg(err.message);
    }
  }

  function handlePlayAgain() {
    const uid = playerUid.current;
    const gamePlayers = [
      { uid, username: "You", avatar: "" },
      { uid: BOT_UID, username: "Bot", avatar: "" },
    ];
    setPlayers(gamePlayers);
    const gs = createLocalGame(gamePlayers, { pointsToWin: 500, cardsPerPlayer: 7 });
    setGameState(gs);
    setGameLog([{ type: "start", text: "Game started! Your turn." }]);
    setSelectedCardIndex(null);
    setShowShapePicker(false);
    setActionMsg("");
    if (botTimerRef.current) {
      clearTimeout(botTimerRef.current);
      botTimerRef.current = null;
    }
  }

  const canPlaySelected = selectedCardIndex !== null
    && isHumanTurn
    && gameState?.turnPhase === "play"
    && canPlay(myHand[selectedCardIndex], gameState?.topCard, gameState?.declaredShape, gameState?.pendingDraws);

  const canDraw = (gameState?.turnPhase === "play" || gameState?.pendingDraws > 0) && isHumanTurn;
  const canPass = gameState?.turnPhase === "drawn" && isHumanTurn;

  if (!gameState || !players) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
      </div>
    );
  }

  const opponents = gameState.playerOrder
    .filter((uid) => uid !== humanUid)
    .map((uid) => ({
      player: players.find((p) => p.uid === uid),
      cardCount: gameState.handMap[uid]?.length || 0,
      uid,
    }));

  return (
    <div className="game-page">
      <div className="game-header">
        <div className="game-header-left">
          <button className="btn btn-secondary game-back-btn" onClick={() => navigate("/dashboard")}>
            &larr; Leave
          </button>
          <h2 className="game-room-name">Play vs Bot</h2>
        </div>
        <div className="game-header-center">
          <div className="game-turn-info">
            {isGameOver ? (
              <span className="game-turn-text game-over-text">Game Over!</span>
            ) : isHumanTurn ? (
              <span className="game-turn-text your-turn">Your Turn</span>
            ) : (
              <span className="game-turn-text opponent-turn-text">Bot is thinking...</span>
            )}
            {gameState.declaredShape && (
              <span className="game-shape-declared">
                Shape: {SHAPE_ICONS[gameState.declaredShape]} {SHAPE_LABELS[gameState.declaredShape]}
              </span>
            )}
            {gameState.pendingDraws > 0 && isHumanTurn && (
              <span className="game-pending-draws">
                Draw {gameState.pendingDraws} penalty card(s)!
              </span>
            )}
          </div>
        </div>
        <div className="game-header-right">
          <GameLog actions={gameLog} />
        </div>
      </div>

      <div className="game-board">
        <div className="opponents-row">
          {opponents.map((opp) => (
            <OpponentPanel
              key={opp.uid}
              player={opp.player || { username: "Bot", uid: opp.uid }}
              cardCount={opp.cardCount}
              isCurrentTurn={currentPlayerId === opp.uid}
            />
          ))}
        </div>

        <div className="game-center">
          <DiscardPile card={gameState.topCard} />
          <DrawPile
            count={gameState.drawPile?.length || 0}
            onClick={handleDrawCard}
            disabled={!canDraw}
          />
        </div>

        <div className="player-hand-section">
          <div className="player-hand-info">
            <span className="player-hand-label">Your hand ({myHand.length} cards)</span>
            <div className="player-hand-actions">
              {canDraw && (
                <button className="btn btn-secondary game-action-btn" onClick={handleDrawCard}>
                  {gameState.pendingDraws > 0 ? `Draw ${gameState.pendingDraws}` : "Draw Card"}
                </button>
              )}
              {canPass && (
                <button className="btn btn-secondary game-action-btn" onClick={handlePass}>
                  Pass
                </button>
              )}
              {canPass && (
                <button className="btn btn-primary game-action-btn" onClick={tryPlayDrawn}>
                  Play Drawn Card
                </button>
              )}
              {isHumanTurn && selectedCardIndex !== null && gameState?.turnPhase === "play" && (
                <button
                  className={`btn ${canPlaySelected ? "btn-primary" : "btn-secondary"} game-action-btn`}
                  onClick={handlePlayCard}
                  disabled={!canPlaySelected}
                >
                  Play Card
                </button>
              )}
            </div>
          </div>
          <div className="player-hand">
            {myHand.length === 0 && !isGameOver ? (
              <div className="empty-hand">No cards. Click the deck to draw.</div>
            ) : myHand.length === 0 && isGameOver ? (
              <div className="empty-hand">You won this round!</div>
            ) : (
              myHand.map((card, index) => (
                <WhotCard
                  key={`${card.id}-${index}`}
                  card={card}
                  selected={selectedCardIndex === index}
                  onClick={() => handleCardSelect(index)}
                  disabled={!isHumanTurn || gameState?.turnPhase !== "play"}
                />
              ))
            )}
          </div>
        </div>
      </div>

      {actionMsg && <div className="game-action-msg">{actionMsg}</div>}

      {showShapePicker && (
        <ShapePicker
          onSelect={handleDeclareShape}
          onCancel={() => setShowShapePicker(false)}
        />
      )}

      {isGameOver && gameState?.winnerId && (
        <WinnerScreen
          gameState={gameState}
          players={players}
          onPlayAgain={handlePlayAgain}
          onLeave={() => navigate("/dashboard")}
        />
      )}
    </div>
  );
}

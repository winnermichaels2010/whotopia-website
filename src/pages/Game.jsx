/* eslint-disable react/prop-types */
import { useState, useCallback, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useGame } from "../hooks/useGame";
import {
  playCard, drawCardFromDeck, passTurnAfterDraw,
  declareShape, resolveDrawPenalty, playDrawnCard,
} from "../lib/gameService";
import {
  SHAPE_ICONS, SHAPE_COLORS, SHAPE_LABELS,
  SPECIAL_LABELS, canPlay,
} from "../lib/gameEngine";

function WhotCard({ card, onClick, disabled, small, selected, style }) {
  const color = SHAPE_COLORS[card.shape] || '#888';
  const icon = SHAPE_ICONS[card.shape] || '?';
  const isWhot = card.shape === 'whot';
  const label = card.special ? SPECIAL_LABELS[card.special] : null;
  const displayValue = isWhot ? 'W' : card.value;

  return (
    <button
      className={`whot-card ${small ? 'whot-card-small' : ''} ${selected ? 'whot-card-selected' : ''} ${disabled ? 'whot-card-disabled' : 'whot-card-enabled'}`}
      onClick={onClick}
      disabled={disabled}
      style={{
        '--card-color': color,
        ...style,
      }}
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

function OpponentPanel({ player, cardCount, isCurrentTurn, isActive }) {
  return (
    <div className={`opponent-panel ${isCurrentTurn ? 'opponent-turn' : ''}`}>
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
  const shapes = ['circle', 'square', 'triangle', 'cross', 'star'];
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
              style={{ '--shape-color': SHAPE_COLORS[shape] }}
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
        <div className="winner-trophy">&#127942;</div>
        <h2 className="winner-title">{winner?.username || 'Player'} Wins!</h2>
        <p className="winner-subtitle">Round Scores</p>
        <div className="winner-scores">
          {sorted.map((p, i) => (
            <div key={p.uid} className={`winner-score-row ${p.uid === winnerId ? 'winner-highlight' : ''}`}>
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
      className={`draw-pile ${disabled ? 'draw-pile-disabled' : ''}`}
      onClick={onClick}
      disabled={disabled}
      title="Draw a card"
    >
      <div className="draw-pile-stack">
        {count > 0 && (
          <>
            <div className="draw-pile-card draw-pile-card-3" />
            <div className="draw-pile-card draw-pile-card-2" />
            <div className="draw-pile-card draw-pile-card-1" />
          </>
        )}
        {count === 0 && <div className="draw-pile-empty">Empty</div>}
      </div>
      <span className="draw-pile-count">{count} cards</span>
    </button>
  );
}

function DiscardPile({ card }) {
  if (!card) {
    return <div className="discard-pile discard-pile-empty">No cards played</div>;
  }
  const color = SHAPE_COLORS[card.shape] || '#888';
  const icon = SHAPE_ICONS[card.shape] || '?';
  const isWhot = card.shape === 'whot';
  const displayValue = isWhot ? 'W' : card.value;
  const label = card.special ? SPECIAL_LABELS[card.special] : null;

  return (
    <div className="discard-pile" style={{ '--card-color': color }}>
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
          <div key={i} className={`game-log-entry game-log-${action.type}`}>
            {formatAction(action)}
          </div>
        ))}
      </div>
    </div>
  );
}

function formatAction(action) {
  switch (action.type) {
    case 'skip':
      return `Turn skipped`;
    case 'draw-cards':
      return `Drew ${action.count} card(s)`;
    case 'draw':
      return `Drew a card`;
    case 'pass':
      return `Passed`;
    case 'declare':
      return `Declared ${SHAPE_LABELS[action.shape]}`;
    case 'whot-played':
      return `Played WHOT!`;
    case 'general-market':
      return `GENERAL MARKET! Everyone gives ${SHAPE_LABELS[action.shape]}`;
    case 'drew-penalty':
      return `Drew ${action.count} penalty card(s)`;
    default:
      return `Action: ${action.type}`;
  }
}

export default function Game() {
  const { roomCode } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { room, gameState, currentPlayerId, myHand, isMyTurn, players, loading, error } = useGame(roomCode);

  const [selectedCardIndex, setSelectedCardIndex] = useState(null);
  const [showShapePicker, setShowShapePicker] = useState(false);
  const [actionMsg, setActionMsg] = useState('');
  const [playedCardAnimation, setPlayedCardAnimation] = useState(null);
  const [gameLog, setGameLog] = useState([]);

  const hand = useMemo(() => myHand(user?.uid), [myHand, user]);
  const isCurrentPlayerTurn = isMyTurn(user?.uid);
  const isGameOver = gameState?.gameOver;

  useEffect(() => {
    if (gameState?.lastAction) {
      setGameLog((prev) => [...prev, gameState.lastAction].slice(-20));
    }
  }, [gameState?.lastAction]);

  useEffect(() => {
    if (room && room.status !== 'playing' && room.status !== 'finished') {
      navigate(`/room/${roomCode}`, { replace: true });
    }
  }, [room, roomCode, navigate]);

  useEffect(() => {
    if (error) {
      navigate('/lobby', { replace: true });
    }
  }, [error, navigate]);

  useEffect(() => {
    if (isGameOver && gameState?.winnerId) {
      setActionMsg('');
    }
  }, [isGameOver, gameState?.winnerId]);

  const handleCardSelect = useCallback((index) => {
    if (!isCurrentPlayerTurn || gameState?.turnPhase === 'drawn') return;
    setSelectedCardIndex((prev) => (prev === index ? null : index));
  }, [isCurrentPlayerTurn, gameState?.turnPhase]);

  const handlePlayCard = useCallback(async () => {
    if (selectedCardIndex === null || !isCurrentPlayerTurn || gameState?.turnPhase !== 'play') return;
    const card = hand[selectedCardIndex];
    if (!card) return;

    try {
      if (card.special === 'general-market') {
        await playCard(roomCode, user.uid, selectedCardIndex);
        setPlayedCardAnimation(card);
        setSelectedCardIndex(null);
        return;
      }

      if (card.special === 'whot') {
        await playCard(roomCode, user.uid, selectedCardIndex);
        setShowShapePicker(true);
        setSelectedCardIndex(null);
        return;
      }

      await playCard(roomCode, user.uid, selectedCardIndex);
      setPlayedCardAnimation(card);
      setSelectedCardIndex(null);
      setActionMsg('');
    } catch (err) {
      setActionMsg(err.message);
    }
  }, [selectedCardIndex, isCurrentPlayerTurn, gameState?.turnPhase, hand, roomCode, user]);

  const handleDrawCard = useCallback(async () => {
    if (!isCurrentPlayerTurn) return;
    try {
      if (gameState?.pendingDraws > 0) {
        await resolveDrawPenalty(roomCode, undefined);
      } else if (gameState?.turnPhase === 'play') {
        await drawCardFromDeck(roomCode, user.uid);
      }
      setSelectedCardIndex(null);
      setActionMsg('');
    } catch (err) {
      setActionMsg(err.message);
    }
  }, [isCurrentPlayerTurn, gameState?.pendingDraws, gameState?.turnPhase, roomCode, user]);

  const handlePass = useCallback(async () => {
    if (!isCurrentPlayerTurn || gameState?.turnPhase !== 'drawn') return;
    try {
      await passTurnAfterDraw(roomCode, user.uid);
      setSelectedCardIndex(null);
      setActionMsg('');
    } catch (err) {
      setActionMsg(err.message);
    }
  }, [isCurrentPlayerTurn, gameState?.turnPhase, roomCode, user]);

  const handleDeclareShape = useCallback(async (shape) => {
    setShowShapePicker(false);
    try {
      await declareShape(roomCode, user.uid, shape);
      setActionMsg('');
    } catch (err) {
      setActionMsg(err.message);
    }
  }, [roomCode, user]);

  const handlePlayDrawnCard = useCallback(async () => {
    if (!isCurrentPlayerTurn || gameState?.turnPhase !== 'drawn') return;
    const hand_ = hand;
    const lastIdx = hand_.length - 1;
    const card = hand_[lastIdx];
    if (!card) return;

    try {
      if (card.special === 'whot') {
        await playDrawnCard(roomCode, user.uid, lastIdx);
        setShowShapePicker(true);
        return;
      }
      await playDrawnCard(roomCode, user.uid, lastIdx);
      setActionMsg('');
    } catch (err) {
      setActionMsg(err.message);
    }
  }, [isCurrentPlayerTurn, gameState?.turnPhase, hand, roomCode, user]);

  const handlePlayAgain = useCallback(() => {
    navigate(`/room/${roomCode}`, { replace: true });
  }, [roomCode, navigate]);

  const handleLeave = useCallback(() => {
    navigate('/lobby', { replace: true });
  }, [navigate]);

  const getSortedOpponents = useCallback(() => {
    if (!gameState?.playerOrder || !players) return [];
    return gameState.playerOrder
      .filter((uid) => uid !== user?.uid)
      .map((uid) => ({
        player: players.find((p) => p.uid === uid),
        cardCount: gameState.handMap[uid]?.length || 0,
        uid,
      }));
  }, [gameState?.playerOrder, gameState?.handMap, players, user]);

  const opponents = useMemo(() => getSortedOpponents(), [getSortedOpponents]);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
      </div>
    );
  }

  if (!room || !gameState) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
      </div>
    );
  }

  const canPlaySelected = selectedCardIndex !== null
    && isCurrentPlayerTurn
    && gameState?.turnPhase === 'play'
    && canPlay(hand[selectedCardIndex], gameState.topCard, gameState.declaredShape, gameState.pendingDraws);

  const canDraw = (gameState?.turnPhase === 'play' || gameState?.pendingDraws > 0)
    && isCurrentPlayerTurn;

  const canPass = gameState?.turnPhase === 'drawn' && isCurrentPlayerTurn;

  return (
    <div className="game-page">
      <div className="game-header">
        <div className="game-header-left">
          <button className="btn btn-secondary game-back-btn" onClick={() => navigate('/lobby')}>
            &larr; Leave
          </button>
          <h2 className="game-room-name">{room.name || 'Whot Game'}</h2>
        </div>
        <div className="game-header-center">
          <div className="game-turn-info">
            {isGameOver ? (
              <span className="game-turn-text game-over-text">Game Over!</span>
            ) : isCurrentPlayerTurn ? (
              <span className="game-turn-text your-turn">Your Turn</span>
            ) : (
              <span className="game-turn-text opponent-turn-text">
                Waiting for {players.find((p) => p.uid === currentPlayerId)?.username || 'opponent'}...
              </span>
            )}
            {gameState.declaredShape && (
              <span className="game-shape-declared">
                Shape: {SHAPE_ICONS[gameState.declaredShape]} {SHAPE_LABELS[gameState.declaredShape]}
              </span>
            )}
            {gameState.pendingDraws > 0 && isCurrentPlayerTurn && (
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
              player={opp.player || { username: 'Unknown', uid: opp.uid }}
              cardCount={opp.cardCount}
              isCurrentTurn={currentPlayerId === opp.uid}
              isActive={currentPlayerId === opp.uid}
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

        {playedCardAnimation && (
          <div className="played-card-animation">
            <WhotCard card={playedCardAnimation} />
          </div>
        )}

        <div className="player-hand-section">
          <div className="player-hand-info">
            <span className="player-hand-label">Your hand ({hand.length} cards)</span>
            <div className="player-hand-actions">
              {canDraw && (
                <button className="btn btn-secondary game-action-btn" onClick={handleDrawCard}>
                  {gameState.pendingDraws > 0 ? `Draw ${gameState.pendingDraws}` : 'Draw Card'}
                </button>
              )}
              {canPass && (
                <button className="btn btn-secondary game-action-btn" onClick={handlePass}>
                  Pass
                </button>
              )}
              {isCurrentPlayerTurn && selectedCardIndex !== null && gameState?.turnPhase === 'play' && (
                <button
                  className={`btn ${canPlaySelected ? 'btn-primary' : 'btn-secondary'} game-action-btn`}
                  onClick={handlePlayCard}
                  disabled={!canPlaySelected}
                >
                  Play Card
                </button>
              )}
              {isCurrentPlayerTurn && gameState?.turnPhase === 'drawn' && (
                <button className="btn btn-primary game-action-btn" onClick={handlePlayDrawnCard}>
                  Play Drawn Card
                </button>
              )}
            </div>
          </div>
          <div className="player-hand">
            {hand.length === 0 && !isGameOver ? (
              <div className="empty-hand">No cards. Click the deck to draw.</div>
            ) : hand.length === 0 && isGameOver ? (
              <div className="empty-hand">You won this round!</div>
            ) : (
              hand.map((card, index) => (
                <WhotCard
                  key={`${card.id}-${index}`}
                  card={card}
                  selected={selectedCardIndex === index}
                  onClick={() => handleCardSelect(index)}
                  disabled={!isCurrentPlayerTurn || gameState?.turnPhase !== 'play'}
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
          onLeave={handleLeave}
        />
      )}
    </div>
  );
}

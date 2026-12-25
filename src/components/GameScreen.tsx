import { useState } from 'react';
import type { GameAction, GameView } from '../game/types';
import { ChoosingScreen } from './ChoosingScreen';
import { DrawingScreen } from './DrawingScreen';
import { GameOverScreen } from './GameOverScreen';
import { GuessingScreen } from './GuessingScreen';
import { RoundEndScreen } from './RoundEndScreen';
import { RoomChat } from './RoomChat';
import { Scoreboard } from './Scoreboard';

interface GameScreenProps {
  view: GameView;
  selfId: string;
  isHost: boolean;
  sound: boolean;
  connectionIssue: string | null;
  onSoundChange: (enabled: boolean) => void;
  onAction: (action: GameAction) => void;
  onLeave: () => void;
}

export function GameScreen({
  view,
  selfId,
  isHost,
  sound,
  connectionIssue,
  onSoundChange,
  onAction,
  onLeave,
}: GameScreenProps) {
  const [chatOpen, setChatOpen] = useState(false);
  const deckSize = view.players.length * 2;
  const roundNumber = Math.max(1, deckSize - view.deckCount);

  return (
    <main className="game-screen page-shell">
      <header className="game-header">
        <div className="compact-brand game-brand">
          <span>Скоростные каракули</span>
        </div>
        <div className="game-meta">
          <span>Комната {view.roomCode}</span>
          {view.phase !== 'gameOver' && (
            <span>
              Раунд {roundNumber} · карт после текущей: {view.deckCount}
            </span>
          )}
        </div>
        <div className="game-header-actions">
          <button
            className="text-button"
            aria-expanded={chatOpen}
            aria-controls="game-room-chat"
            onClick={() => setChatOpen((open) => !open)}
          >
            Чат
          </button>
          <label className="sound-toggle">
            <input
              type="checkbox"
              checked={sound}
              onChange={(event) => onSoundChange(event.target.checked)}
            />
            Звуки
          </label>
        </div>
      </header>

      {chatOpen && (
        <div className="game-chat-popover paper-panel stage-enter" id="game-room-chat">
          <RoomChat
            messages={view.chatMessages}
            selfId={selfId}
            onSend={(text) => onAction({ type: 'SEND_CHAT_MESSAGE', text })}
            compact
            autoFocus
            onClose={() => setChatOpen(false)}
          />
        </div>
      )}

      <Scoreboard
        players={view.players}
        scores={view.scores}
        guesserId={view.guesserId}
        verifierId={view.verifierId}
        chipHolderId={view.chipHolderId}
        diceHolderId={view.diceHolderId}
        selfId={selfId}
      />

      <div className="phase-content" key={view.phase}>
        {view.phase === 'choosing' && (
          <ChoosingScreen
            view={view}
            selfId={selfId}
            isHost={isHost}
            onAction={onAction}
          />
        )}
        {view.phase === 'drawing' && (
          <DrawingScreen
            view={view}
            selfId={selfId}
            isHost={isHost}
            onAction={onAction}
          />
        )}
        {view.phase === 'guessing' && (
          <GuessingScreen
            view={view}
            selfId={selfId}
            isHost={isHost}
            onAction={onAction}
          />
        )}
        {view.phase === 'roundEnd' && (
          <RoundEndScreen view={view} isHost={isHost} onAction={onAction} />
        )}
        {view.phase === 'gameOver' && (
          <GameOverScreen
            view={view}
            isHost={isHost}
            onAction={onAction}
            onLeave={onLeave}
          />
        )}
      </div>

      {connectionIssue && (
        <div className="modal-backdrop">
          <section className="paper-modal error-modal" role="alert">
            <span className="modal-kicker">Соединение потеряно</span>
            <h2>Партия остановлена</h2>
            <p>{connectionIssue}</p>
            <button className="button button-primary" onClick={onLeave}>
              В главное меню
            </button>
          </section>
        </div>
      )}
    </main>
  );
}

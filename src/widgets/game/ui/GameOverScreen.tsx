import type { CSSProperties } from 'react';
import type { GameAction, GameView } from '../../../entities/game';

interface GameOverScreenProps {
  view: GameView;
  isHost: boolean;
  onAction: (action: GameAction) => void;
  onLeave: () => void;
}

export function GameOverScreen({
  view,
  isHost,
  onAction,
  onLeave,
}: GameOverScreenProps) {
  const winners = view.players.filter((player) => view.winnerIds.includes(player.id));
  const sortedPlayers = [...view.players].sort(
    (first, second) => (view.scores[second.id] ?? 0) - (view.scores[first.id] ?? 0),
  );

  return (
    <section className="paper-panel game-stage game-over stage-enter">
      <div className="confetti" aria-hidden="true">
        {Array.from({ length: 24 }, (_, index) => (
          <span style={{ '--particle': index } as CSSProperties} key={index} />
        ))}
      </div>
      <span className="section-kicker">Партия завершена</span>
      <h1>{winners.length > 1 ? 'Победа делится!' : 'У нас есть победитель!'}</h1>
      <div className="winner-names">
        {winners.map((winner) => (
          <strong key={winner.id}>{winner.name}</strong>
        ))}
      </div>
      <p>
        {winners.length > 1
          ? 'Одинаковый максимальный счёт — по правилам победителей несколько.'
          : 'Больше всех очков за всю партию.'}
      </p>

      <div className="final-table">
        {sortedPlayers.map((player, index) => (
          <div
            className={view.winnerIds.includes(player.id) ? 'winner-row' : ''}
            key={player.id}
          >
            <span className="final-position">{index + 1}</span>
            <strong>{player.name}</strong>
            <span>{view.scores[player.id] ?? 0} очк.</span>
          </div>
        ))}
      </div>

      <div className="game-over-actions">
        {isHost && (
          <button
            className="button button-primary button-large"
            onClick={() => onAction({ type: 'NEW_GAME' })}
          >
            Новая партия с теми же игроками
          </button>
        )}
        {!isHost && <p className="waiting-note">Хост может начать новую партию.</p>}
        <button className="button button-secondary" onClick={onLeave}>
          В главное меню
        </button>
      </div>
    </section>
  );
}

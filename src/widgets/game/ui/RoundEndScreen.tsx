import type { GameAction, GameView } from '../../../entities/game';
import { CanvasBoard } from '../../../features/drawing';

interface RoundEndScreenProps {
  view: GameView;
  isHost: boolean;
  onAction: (action: GameAction) => void;
}

export function RoundEndScreen({ view, isHost, onAction }: RoundEndScreenProps) {
  const result = view.roundResult;
  if (!result) return null;
  const awardedPlayers = view.players.filter((player) => result.awarded[player.id]);

  return (
    <section className="paper-panel game-stage round-end stage-enter">
      <span className="section-kicker">Этап 4 · Конец раунда</span>
      <h1>{result.correct ? 'Слово отгадано!' : 'В этот раз не отгадали'}</h1>
      <div className="answer-reveal">
        <span>Правильное слово</span>
        <strong>{result.word}</strong>
      </div>

      <div className="round-summary-grid">
        <div>
          <h2>Итог попыток</h2>
          <div className="guess-history summary-guesses">
            {view.guesses.map((record) => (
              <div
                className={`guess-record ${record.correct ? 'correct' : 'incorrect'}`}
                key={record.attempt}
              >
                <span>
                  {record.attempt}. «{record.text}»
                </span>
                <strong>{record.correct ? '+ очки' : 'мимо'}</strong>
              </div>
            ))}
          </div>
          <div className="points-awarded">
            <h2>Начисленные очки</h2>
            {awardedPlayers.length ? (
              awardedPlayers.map((player) => (
                <div className="point-pop" key={player.id}>
                  <span>{player.name}</span>
                  <strong>+{result.awarded[player.id]}</strong>
                </div>
              ))
            ) : (
              <p>В этом раунде никто не получает очков.</p>
            )}
          </div>
        </div>

        <div className="round-drawings">
          <h2>Рисунки раунда</h2>
          <div className="mini-drawings-grid">
            {view.players
              .filter((player) => player.id !== view.guesserId)
              .map((artist) => (
                <div key={artist.id}>
                  <span>{artist.name}</span>
                  <CanvasBoard
                    strokes={view.drawings[artist.id] ?? []}
                    compact
                    locked
                    label={`Рисунок игрока ${artist.name}`}
                  />
                </div>
              ))}
          </div>
        </div>
      </div>

      <div className="final-scores">
        {view.players.map((player) => (
          <div key={player.id}>
            <span>{player.name}</span>
            <strong>{view.scores[player.id] ?? 0}</strong>
          </div>
        ))}
      </div>

      {isHost ? (
        <button
          className="button button-primary button-large"
          onClick={() => onAction({ type: 'NEXT_ROUND' })}
        >
          {view.deckCount ? 'Следующий раунд' : 'Итоги партии'}
        </button>
      ) : (
        <p className="waiting-note">Хост подтверждает переход дальше.</p>
      )}
    </section>
  );
}

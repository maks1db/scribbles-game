import { useState } from 'react';
import { isLikelyMatch } from '../../../entities/game';
import type { GameAction, GameView } from '../../../entities/game';
import { CanvasBoard } from '../../../features/drawing';

interface GuessingScreenProps {
  view: GameView;
  selfId: string;
  isHost: boolean;
  onAction: (action: GameAction) => void;
}

export function GuessingScreen({
  view,
  selfId,
  isHost,
  onAction,
}: GuessingScreenProps) {
  const [guess, setGuess] = useState('');
  const isGuesser = selfId === view.guesserId;
  const isVerifier = selfId === view.verifierId;
  const maxAttempts = view.players.length === 3 ? 2 : 3;
  const guesser = view.players.find((player) => player.id === view.guesserId);
  const verifier = view.players.find((player) => player.id === view.verifierId);
  const likelyMatch =
    view.currentGuess && view.secretWord
      ? isLikelyMatch(view.currentGuess, view.secretWord)
      : false;

  return (
    <section className="game-stage guessing-stage stage-enter">
      <div className="guessing-heading">
        <div>
          <span className="section-kicker">Этап 3 · Угадывание и очки</span>
          <h1>
            Попытка {view.guessAttempt} из {maxAttempts}
          </h1>
        </div>
        {isVerifier && view.secretWord && (
          <div className="secret-inline verifier-word">
            Вы проверяете: <strong>{view.secretWord}</strong>
          </div>
        )}
      </div>

      {view.diceValue === 'stop' && (
        <div className="stop-banner reveal-enter" role="status">
          <span className="stop-dice-face">СТОП</span>
          <div>
            <strong>Рисование остановлено</strong>
            <span>Отгадываем рисунки по порядку финиша.</span>
          </div>
        </div>
      )}

      <div
        className={`revealed-grid revealed-${Math.min(view.revealedArtistIds.length, 3)}`}
      >
        {view.revealedArtistIds.map((artistId, index) => {
          const artist = view.players.find((player) => player.id === artistId);
          return (
            <article
              className="paper-panel revealed-drawing reveal-enter"
              style={{ animationDelay: `${index * 100}ms` }}
              key={artistId}
            >
              <h2>{artist?.name}</h2>
              <CanvasBoard
                strokes={view.drawings[artistId] ?? []}
                compact
                locked
                label={`Рисунок игрока ${artist?.name ?? ''}`}
              />
            </article>
          );
        })}
      </div>

      <div className="guess-workspace paper-panel">
        <div className="guess-history" aria-live="polite">
          {view.guesses.map((record) => (
            <div
              className={`guess-record ${record.correct ? 'correct' : 'incorrect'}`}
              key={`${record.attempt}-${record.text}`}
            >
              <span>
                Попытка {record.attempt}: «{record.text}»
              </span>
              <strong>{record.correct ? 'Верно' : 'Неверно'}</strong>
            </div>
          ))}
        </div>

        {view.currentGuess ? (
          <div className="verdict-block stage-enter">
            <span className="section-kicker">Догадка игрока {guesser?.name}</span>
            <blockquote>«{view.currentGuess}»</blockquote>
            {isVerifier ? (
              <>
                <p>
                  Засчитывайте однокоренные слова, множественное число и близкие по
                  смыслу формулировки.
                </p>
                <p className={`match-hint ${likelyMatch ? 'likely' : ''}`}>
                  Подсказка по тексту:{' '}
                  {likelyMatch ? 'похоже на совпадение' : 'точного совпадения нет'}.
                  Решение остаётся за вами.
                </p>
                <div className="verdict-buttons">
                  <button
                    className="button button-primary"
                    onClick={() => onAction({ type: 'JUDGE_GUESS', correct: true })}
                  >
                    Верно
                  </button>
                  <button
                    className="button button-danger"
                    onClick={() => onAction({ type: 'JUDGE_GUESS', correct: false })}
                  >
                    Неверно
                  </button>
                </div>
              </>
            ) : (
              <p className="waiting-note">
                Проверяющий: {verifier?.name}. Ждём решение.
              </p>
            )}
          </div>
        ) : isGuesser ? (
          <form
            className="guess-form"
            onSubmit={(event) => {
              event.preventDefault();
              if (!guess.trim()) return;
              onAction({ type: 'SUBMIT_GUESS', text: guess });
              setGuess('');
            }}
          >
            <label className="field-label" htmlFor="guess-input">
              Ваша единственная догадка на этом этапе
            </label>
            <div className="guess-input-row">
              <input
                id="guess-input"
                className="text-input"
                value={guess}
                maxLength={160}
                autoFocus
                autoComplete="off"
                placeholder="Что нарисовано?"
                onChange={(event) => setGuess(event.target.value)}
              />
              <button className="button button-primary" disabled={!guess.trim()}>
                Отправить догадку
              </button>
            </div>
          </form>
        ) : (
          <div className="waiting-for-guess">
            <strong>{guesser?.name} придумывает ответ</strong>
            <p>У отгадывающего одна попытка на этом этапе. Не подсказывайте.</p>
          </div>
        )}
      </div>

      {isHost && (
        <button
          className="text-button violation-button"
          onClick={() => onAction({ type: 'RESTART_ROUND' })}
        >
          Нарушение правил: перезапустить раунд с новой карточкой
        </button>
      )}
    </section>
  );
}

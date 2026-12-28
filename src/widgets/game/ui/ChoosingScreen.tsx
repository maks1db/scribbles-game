import type { GameAction, GameView } from '../../../entities/game';

interface ChoosingScreenProps {
  view: GameView;
  selfId: string;
  isHost: boolean;
  onAction: (action: GameAction) => void;
}

export function ChoosingScreen({
  view,
  selfId,
  isHost,
  onAction,
}: ChoosingScreenProps) {
  const isGuesser = selfId === view.guesserId;
  const guesser = view.players.find((player) => player.id === view.guesserId);

  return (
    <section className="paper-panel game-stage stage-enter">
      <span className="section-kicker">Этап 1 · Выбор слова</span>
      {isGuesser ? (
        <>
          <h1>Вы отгадываете</h1>
          {!view.selectedNumber ? (
            <>
              <p className="stage-lead">
                Назовите число от 1 до 7. Художники увидят слово, а вы — нет.
              </p>
              <div className="number-picker">
                {Array.from({ length: 7 }, (_, index) => index + 1).map((number) => {
                  const skipped = view.childSkippedNumbers.includes(number);
                  return (
                    <button
                      className="number-button"
                      disabled={skipped}
                      title={skipped ? 'В детском режиме это слово пропускается' : ''}
                      key={number}
                      onClick={() => onAction({ type: 'SELECT_WORD', number })}
                    >
                      {number}
                      {skipped && <small>пропуск</small>}
                    </button>
                  );
                })}
              </div>
              {view.childMode && (
                <p className="field-help">
                  Детский режим включён: число со словом со звёздочкой недоступно.
                </p>
              )}
            </>
          ) : (
            <div className="ready-block stage-enter">
              <span className="big-number">{view.selectedNumber}</span>
              <h2>Число выбрано</h2>
              <p>
                Художники уже видят слово. Когда все будут готовы, запускайте рисование.
              </p>
              <button
                className="button button-primary button-huge"
                onClick={() => onAction({ type: 'BEGIN_DRAWING' })}
              >
                Начали!
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <h1>{guesser?.name} выбирает число</h1>
          {view.currentCard && (
            <div className="word-card">
              <div className="word-card-heading">
                <span>Карточка художников</span>
                <span>{view.childMode ? 'Детский режим' : '7 слов'}</span>
              </div>
              <ol>
                {view.currentCard.words.map((word, index) => (
                  <li
                    className={view.selectedNumber === index + 1 ? 'selected-word' : ''}
                    key={word}
                  >
                    <span className="word-number">{index + 1}</span>
                    <span>{word}</span>
                    {view.currentCard?.starredIndex === index && (
                      <span
                        className="word-star"
                        title="Сложное слово · пропускается в детском режиме"
                      >
                        ★
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          )}
          {view.secretWord ? (
            <div className="secret-banner stage-enter">
              <span>Ваше слово</span>
              <strong>{view.secretWord}</strong>
              <p>Запомните его и ждите команды «Начали!».</p>
            </div>
          ) : (
            <p className="waiting-note">Скоро здесь появится загаданное слово.</p>
          )}
        </>
      )}
      {isHost && view.selectedNumber && (
        <button
          className="text-button violation-button"
          onClick={() => onAction({ type: 'RESTART_ROUND' })}
        >
          Нарушение правил: взять новую карточку
        </button>
      )}
    </section>
  );
}

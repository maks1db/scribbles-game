import { useEffect, useRef, useState } from 'react';
import type { GameAction, GameView } from '../../../entities/game';
import { CanvasBoard } from '../../../features/drawing';

const DICE_ROLL_INTERVAL = 1000;
const diceFaces = [
  { value: 1, position: 'front' },
  { value: 2, position: 'back' },
  { value: 3, position: 'right' },
  { value: 4, position: 'left' },
  { value: 5, position: 'top' },
  { value: 'stop', position: 'bottom' },
] as const;

interface DrawingScreenProps {
  view: GameView;
  selfId: string;
  isHost: boolean;
  onAction: (action: GameAction) => void;
}

function DiceFace({ value }: { value: GameView['diceValue'] }) {
  if (value === 'stop') return <strong className="dice-stop">СТОП</strong>;
  return <span className="dice-blank" aria-hidden="true" />;
}

export function DrawingScreen({ view, selfId, isHost, onAction }: DrawingScreenProps) {
  const isGuesser = selfId === view.guesserId;
  const artists = view.players.filter((player) => player.id !== view.guesserId);
  const finished = view.finishOrder.includes(selfId);
  const hasDice = selfId === view.diceHolderId;
  const diceHolderName =
    view.players.find((player) => player.id === view.diceHolderId)?.name ?? 'Игрок';
  const [isRolling, setIsRolling] = useState(false);
  const [rollCoolingDown, setRollCoolingDown] = useState(false);
  const previousRollsRef = useRef(view.diceRolls);
  const animationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cooldownTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (view.diceRolls === previousRollsRef.current) return;
    previousRollsRef.current = view.diceRolls;
    setIsRolling(true);
    if (animationTimerRef.current) clearTimeout(animationTimerRef.current);
    animationTimerRef.current = setTimeout(
      () => setIsRolling(false),
      DICE_ROLL_INTERVAL,
    );
  }, [view.diceRolls]);

  useEffect(
    () => () => {
      if (animationTimerRef.current) clearTimeout(animationTimerRef.current);
      if (cooldownTimerRef.current) clearTimeout(cooldownTimerRef.current);
    },
    [],
  );

  const rollDice = () => {
    if (rollCoolingDown) return;
    setRollCoolingDown(true);
    setIsRolling(true);
    if (animationTimerRef.current) clearTimeout(animationTimerRef.current);
    if (cooldownTimerRef.current) clearTimeout(cooldownTimerRef.current);
    animationTimerRef.current = setTimeout(
      () => setIsRolling(false),
      DICE_ROLL_INTERVAL,
    );
    cooldownTimerRef.current = setTimeout(
      () => setRollCoolingDown(false),
      DICE_ROLL_INTERVAL,
    );
    onAction({ type: 'ROLL_DICE' });
  };

  return (
    <section className="game-stage drawing-stage stage-enter">
      <div className="drawing-heading">
        <div>
          <span className="section-kicker">Этап 2 · Рисование</span>
          <h1>{isGuesser ? 'Художники рисуют' : 'Рисуйте быстрее!'}</h1>
        </div>
        {!isGuesser && view.secretWord && (
          <div className="secret-inline">
            Слово: <strong>{view.secretWord}</strong>
          </div>
        )}
      </div>

      <div className="drawing-layout">
        <div className="drawing-main paper-panel">
          {isGuesser ? (
            <div className="guesser-waiting">
              <div className="closed-canvas" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <h2>Рисунки пока скрыты</h2>
              <p>
                Вы увидите их после специального символа на кубике — по одному этапу за
                раз.
              </p>
            </div>
          ) : (
            <>
              <CanvasBoard
                strokes={view.drawings[selfId] ?? []}
                locked={finished}
                label="Ваш холст"
                onStroke={(stroke) => onAction({ type: 'ADD_STROKE', stroke })}
                onUndo={() => onAction({ type: 'UNDO_STROKE' })}
                onClear={() => onAction({ type: 'CLEAR_DRAWING' })}
              />
              <div className="drawing-footer">
                <p>Без букв, цифр и символов. Намёки и подсказки запрещены.</p>
                {view.diceRolls > 0 && !hasDice ? (
                  <p className="dice-hurry" role="status">
                    <strong>{diceHolderName} начал бросать кубик!</strong>
                    <span>
                      {finished
                        ? 'Ваш рисунок завершён. Остальным нужно поторапливаться.'
                        : 'Поторапливайтесь! Грань «СТОП» завершит рисование.'}
                    </span>
                  </p>
                ) : (
                  <button
                    className="button button-primary"
                    disabled={finished}
                    onClick={() => onAction({ type: 'FINISH_DRAWING' })}
                  >
                    {finished ? 'Рисунок завершён' : 'Закончил'}
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        <aside className="drawing-sidebar">
          <div className="paper-panel race-panel">
            <h2>Порядок финиша</h2>
            <div className="artist-progress">
              {artists.map((artist) => {
                const position = view.finishOrder.indexOf(artist.id);
                return (
                  <div className="artist-progress-row" key={artist.id}>
                    <span className="progress-name">{artist.name}</span>
                    <span
                      className={position >= 0 ? 'progress-done' : 'progress-drawing'}
                    >
                      {position >= 0 ? `${position + 1}-й` : 'рисует'}
                    </span>
                    {artist.id === view.chipHolderId && (
                      <span className="award-badge chip-badge">Фишка</span>
                    )}
                    {artist.id === view.diceHolderId && (
                      <span className="award-badge dice-badge">Кубик</span>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="field-help">
              {view.players.length === 3
                ? 'Втроём первый финишировавший сразу получает кубик.'
                : 'Первый получает фишку, второй — кубик.'}
            </p>
          </div>

          {(hasDice || view.diceValue) && (
            <div className="paper-panel dice-panel stage-enter">
              <h2>Специальный кубик</h2>
              <div
                className="dice-scene"
                role="img"
                aria-label={
                  view.diceValue === 'stop'
                    ? 'Грань СТОП'
                    : view.diceValue === null
                      ? 'Кубик готов к броску'
                      : 'Пустая грань'
                }
              >
                <div
                  className={`dice dice-result-${view.diceValue ?? 'ready'} ${isRolling ? 'dice-rolling' : ''}`}
                >
                  {diceFaces.map(({ value, position }) => (
                    <div
                      className={`dice-face dice-face-${position} ${value === 'stop' ? 'dice-face-stop' : ''}`}
                      key={position}
                    >
                      <DiceFace value={value} />
                    </div>
                  ))}
                </div>
              </div>
              <p className="dice-result" aria-live="polite">
                {view.diceRolls > 0
                  ? `Бросок ${view.diceRolls}: ${view.diceValue === 'stop' ? 'СТОП' : 'пустая грань'}`
                  : 'На кубике пять пустых граней и одна грань СТОП.'}
              </p>
              {hasDice ? (
                <>
                  <p>
                    Рисование остановит только единственная грань «СТОП». Между бросками
                    — пауза 1 секунда.
                  </p>
                  <button
                    className="button button-primary dice-roll-button"
                    disabled={rollCoolingDown}
                    onClick={rollDice}
                  >
                    {rollCoolingDown
                      ? 'Кубик вращается…'
                      : view.diceRolls
                        ? 'Бросить ещё'
                        : 'Бросить кубик'}
                  </button>
                </>
              ) : (
                <p>Кубик бросает {diceHolderName}.</p>
              )}
            </div>
          )}
        </aside>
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

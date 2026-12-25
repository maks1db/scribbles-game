import { useState } from 'react';
import type { GameView } from '../game/types';
import { RoomChat } from './RoomChat';

interface LobbyScreenProps {
  view: GameView;
  isHost: boolean;
  selfId: string;
  onUpdate: (firstGuesserId: string, childMode: boolean) => void;
  onStart: () => void;
  onSendChat: (text: string) => void;
  onLeave: () => void;
  sound: boolean;
  onSoundChange: (enabled: boolean) => void;
}

export function LobbyScreen({
  view,
  isHost,
  selfId,
  onUpdate,
  onStart,
  onSendChat,
  onLeave,
  sound,
  onSoundChange,
}: LobbyScreenProps) {
  const [copyLabel, setCopyLabel] = useState('Копировать код');
  const canStart = view.players.length >= 3;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(view.roomCode);
      setCopyLabel('Код скопирован');
      setTimeout(() => setCopyLabel('Копировать код'), 1800);
    } catch {
      setCopyLabel('Не удалось скопировать');
    }
  };

  return (
    <main className="lobby-screen page-shell">
      <header className="compact-brand">
        <span>Скоростные каракули</span>
        <div>
          <label className="sound-toggle">
            <input
              type="checkbox"
              checked={sound}
              onChange={(event) => onSoundChange(event.target.checked)}
            />
            Звуки
          </label>
          <button className="text-button" onClick={onLeave}>
            Выйти
          </button>
        </div>
      </header>

      <div className="lobby-layout">
        <section className="paper-panel lobby-main stage-enter">
          <span className="section-kicker">Комната создана</span>
          <h1>Собираем компанию</h1>
          <p>Передайте этот код остальным игрокам:</p>
          <button className="room-code" onClick={copyCode} title="Скопировать код">
            {view.roomCode}
          </button>
          <button className="button button-secondary copy-button" onClick={copyCode}>
            {copyLabel}
          </button>

          <div className="lobby-players-heading">
            <h2>Игроки</h2>
            <span>{view.players.length}</span>
          </div>
          <div className="lobby-players">
            {view.players.map((player, index) => (
              <div
                className="lobby-player player-enter"
                style={{ animationDelay: `${Math.min(index, 10) * 70}ms` }}
                key={player.id}
              >
                <span className="avatar-shape" aria-hidden="true">
                  {player.name.trim().charAt(0).toUpperCase()}
                </span>
                <div>
                  <strong>{player.name}</strong>
                  <small>
                    {player.id === selfId ? 'Вы' : 'Подключён'}
                    {index === 0 ? ' · хост' : ''}
                  </small>
                </div>
                <span
                  className={`connection-light ${player.connected ? 'online' : ''}`}
                  aria-label={player.connected ? 'Подключён' : 'Отключён'}
                />
              </div>
            ))}
          </div>
          {view.players.length < 3 && (
            <p className="waiting-note">Для старта ждём ещё игроков. Минимум — трое.</p>
          )}

          <RoomChat messages={view.chatMessages} selfId={selfId} onSend={onSendChat} />
        </section>

        <aside className="paper-panel lobby-settings stage-enter">
          <span className="section-kicker">Настройки партии</span>
          <h2>Первый раунд</h2>
          <label className="field-label" htmlFor="first-guesser">
            Первый отгадывающий
          </label>
          <select
            id="first-guesser"
            className="text-input select-input"
            value={view.initialGuesserId}
            disabled={!isHost}
            onChange={(event) => onUpdate(event.target.value, view.childMode)}
          >
            {view.players.map((player) => (
              <option value={player.id} key={player.id}>
                {player.name}
              </option>
            ))}
          </select>
          <p className="field-help">
            По правилам это самый старший игрок. Выберите его вместе, не указывая
            возраст.
          </p>

          <label className="mode-toggle">
            <input
              type="checkbox"
              checked={view.childMode}
              disabled={!isHost}
              onChange={(event) =>
                onUpdate(view.initialGuesserId, event.target.checked)
              }
            />
            <span>
              <strong>Детский режим</strong>
              <small>Пропускать слова со звёздочкой</small>
            </span>
          </label>

          {!isHost && (
            <p className="waiting-note">Настройки и старт контролирует хост.</p>
          )}
          {isHost && (
            <button
              className="button button-primary button-large start-button"
              disabled={!canStart}
              onClick={onStart}
            >
              {canStart ? 'Начать партию' : 'Нужно минимум 3 игрока'}
            </button>
          )}
          <div className="mini-rules">
            <strong>В колоде: {view.players.length * 2} карт</strong>
            <span>Без общего таймера — всё решают скорость и кубик.</span>
          </div>
        </aside>
      </div>
    </main>
  );
}

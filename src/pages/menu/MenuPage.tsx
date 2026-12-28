import { useState } from 'react';
import {
  CreateRoomButton,
  CustomRelaySettings,
  JoinRoomForm,
} from '../../features/room';
import { SoundToggle } from '../../shared/ui';
import { RulesDialog } from './RulesDialog';

interface MenuPageProps {
  name: string;
  onNameChange: (name: string) => void;
  sound: boolean;
  onSoundChange: (enabled: boolean) => void;
  relayUrl: string;
  onRelayUrlChange: (url: string) => void;
  joining: boolean;
  error: string | null;
  onClearError: () => void;
  onCreate: (name: string, relayUrl: string) => void;
  onJoin: (name: string, code: string, relayUrl: string) => void;
  onCancel: () => void;
}

export function MenuPage({
  name,
  onNameChange,
  sound,
  onSoundChange,
  relayUrl,
  onRelayUrlChange,
  joining,
  error,
  onClearError,
  onCreate,
  onJoin,
  onCancel,
}: MenuPageProps) {
  const [rulesOpen, setRulesOpen] = useState(false);

  return (
    <main className="menu-screen">
      <div className="menu-doodle doodle-one" aria-hidden="true" />
      <div className="menu-doodle doodle-two" aria-hidden="true" />
      <section className="hero-card">
        <div className="brand-scribble" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <p className="eyebrow">Рисуй быстрее. Угадывай смелее.</p>
        <h1>
          Скоростные
          <span>каракули</span>
        </h1>
        <p className="hero-description">
          Сетевая игра для компании от трёх человек. Здесь все рисуют одновременно, а
          слово открывается по одному рисунку за раз.
        </p>

        <label className="field-label" htmlFor="player-name">
          Как вас называть?
        </label>
        <input
          id="player-name"
          className="text-input name-input"
          value={name}
          maxLength={24}
          autoComplete="nickname"
          placeholder="Ваше имя"
          onChange={(event) => onNameChange(event.target.value)}
        />

        <div className="menu-actions">
          <CreateRoomButton
            name={name}
            relayUrl={relayUrl}
            joining={joining}
            onCreate={onCreate}
          />
          <JoinRoomForm
            name={name}
            relayUrl={relayUrl}
            joining={joining}
            onJoin={onJoin}
          />
        </div>

        <CustomRelaySettings relayUrl={relayUrl} onRelayUrlChange={onRelayUrlChange} />

        <div className="menu-links">
          <button className="text-button" onClick={() => setRulesOpen(true)}>
            Как играть
          </button>
          <SoundToggle
            checked={sound}
            label="Звуки включены"
            onChange={onSoundChange}
          />
        </div>
      </section>

      <p className="menu-footnote">
        Без регистрации · прямое P2P-соединение · от 3 игроков
      </p>

      {joining && (
        <div className="modal-backdrop">
          <section className="paper-modal connecting-modal" role="status">
            <div className="pencil-loader" aria-hidden="true" />
            <h2>Подключаемся к комнате</h2>
            <p>Ищем хоста через сеть Nostr и устанавливаем P2P-соединение.</p>
            <button className="button button-quiet" onClick={onCancel}>
              Отменить
            </button>
          </section>
        </div>
      )}

      {error && !joining && (
        <div className="modal-backdrop">
          <section className="paper-modal error-modal" role="alert">
            <span className="modal-kicker">Не получилось подключиться</span>
            <h2>Почти получилось</h2>
            <p>{error}</p>
            <button className="button button-primary" onClick={onClearError}>
              Понятно
            </button>
          </section>
        </div>
      )}

      <RulesDialog open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </main>
  );
}

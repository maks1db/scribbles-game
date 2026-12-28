import { useState } from 'react';
import { normalizeRoomCode } from '../network/transport';

interface MenuScreenProps {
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

export function MenuScreen({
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
}: MenuScreenProps) {
  const [code, setCode] = useState('');
  const [rulesOpen, setRulesOpen] = useState(false);
  const validName = name.trim().length > 0;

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
          <button
            className="button button-primary button-large"
            disabled={!validName || joining}
            onClick={() => onCreate(name.trim(), relayUrl)}
          >
            Создать комнату
          </button>
          <div className="join-row">
            <input
              className="text-input code-input"
              value={code}
              inputMode="text"
              autoCapitalize="characters"
              maxLength={5}
              placeholder="КОД"
              aria-label="Код комнаты"
              onChange={(event) => setCode(normalizeRoomCode(event.target.value))}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && validName && code.length >= 4) {
                  onJoin(name.trim(), code, relayUrl);
                }
              }}
            />
            <button
              className="button button-secondary"
              disabled={!validName || code.length < 4 || joining}
              onClick={() => onJoin(name.trim(), code, relayUrl)}
            >
              Войти по коду
            </button>
          </div>
        </div>

        <details className="server-settings">
          <summary>Свой сервачок</summary>
          <div className="server-settings-body">
            <label className="field-label" htmlFor="custom-relay">
              Адрес Nostr-релея
            </label>
            <input
              id="custom-relay"
              className="text-input"
              type="url"
              inputMode="url"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              value={relayUrl}
              placeholder="wss://relay.example:8448"
              onChange={(event) => onRelayUrlChange(event.target.value)}
            />
            <p className="field-help">
              Необязательно. У всех участников должен быть одинаковый адрес. Если поле
              пустое, используются публичные релеи.
            </p>
          </div>
        </details>

        <div className="menu-links">
          <button className="text-button" onClick={() => setRulesOpen(true)}>
            Как играть
          </button>
          <label className="sound-toggle">
            <input
              type="checkbox"
              checked={sound}
              onChange={(event) => onSoundChange(event.target.checked)}
            />
            Звуки включены
          </label>
        </div>
      </section>

      <p className="menu-footnote">
        Без регистрации · прямое P2P-соединение · от 3 игроков
      </p>

      {joining && (
        <div className="modal-backdrop">
          <section className="paper-modal connecting-modal" role="status">
            <div className="pencil-loader" aria-hidden="true" />
            <h2>Подключаемся к комнате {code}</h2>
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

      {rulesOpen && (
        <div className="modal-backdrop" onClick={() => setRulesOpen(false)}>
          <section
            className="paper-modal rules-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rules-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close"
              aria-label="Закрыть правила"
              onClick={() => setRulesOpen(false)}
            >
              ×
            </button>
            <span className="modal-kicker">Коротко о правилах</span>
            <h2 id="rules-title">Один отгадывает, остальные рисуют</h2>
            <ol className="rules-list">
              <li>Отгадывающий выбирает число от 1 до 7 и запускает раунд.</li>
              <li>
                Художники рисуют одновременно без букв, цифр и символов. Первый
                финишировавший получает фишку, второй — кубик. Втроём первый сразу берёт
                кубик.
              </li>
              <li>
                Специальная грань кубика останавливает всех. Рисунки раскрываются по
                порядку финиша, на каждый этап даётся одна догадка.
              </li>
              <li>
                Проверяющий художник решает, засчитать ли догадку. За верный ответ очко
                получает отгадывающий и авторы рисунков текущего этапа.
              </li>
            </ol>
            <button
              className="button button-primary"
              onClick={() => setRulesOpen(false)}
            >
              Всё ясно
            </button>
          </section>
        </div>
      )}
    </main>
  );
}

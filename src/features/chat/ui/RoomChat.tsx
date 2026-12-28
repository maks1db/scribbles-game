import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { ChatMessage } from '../../../entities/game';

const emojis = [
  '😀',
  '😂',
  '🥳',
  '😍',
  '🤔',
  '😎',
  '😭',
  '😡',
  '👍',
  '👎',
  '👏',
  '🙌',
  '🎉',
  '🔥',
  '❤️',
  '💛',
  '💚',
  '💙',
  '🎨',
  '✏️',
  '🖌️',
  '🎲',
  '✅',
  '❌',
];

interface RoomChatProps {
  messages: ChatMessage[];
  selfId: string;
  onSend: (text: string) => void;
  compact?: boolean;
  autoFocus?: boolean;
  onClose?: () => void;
}

export function RoomChat({
  messages,
  selfId,
  onSend,
  compact = false,
  autoFocus = false,
  onClose,
}: RoomChatProps) {
  const [message, setMessage] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = messagesRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages.length]);

  const addEmoji = (emoji: string) => {
    const input = inputRef.current;
    const start = input?.selectionStart ?? message.length;
    const end = input?.selectionEnd ?? message.length;
    const nextMessage = `${message.slice(0, start)}${emoji}${message.slice(end)}`;
    if (nextMessage.length > 300) return;
    setMessage(nextMessage);
    requestAnimationFrame(() => {
      input?.focus();
      input?.setSelectionRange(start + emoji.length, start + emoji.length);
    });
  };

  const submitMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = message.trim();
    if (!text) return;
    onSend(text);
    setMessage('');
    setEmojiOpen(false);
    inputRef.current?.focus();
  };

  return (
    <section className={`room-chat ${compact ? 'room-chat-compact' : ''}`}>
      <div className="chat-heading">
        <h2>Чат комнаты</h2>
        <span>{messages.length}</span>
        {onClose && (
          <button className="chat-close" aria-label="Закрыть чат" onClick={onClose}>
            ×
          </button>
        )}
      </div>

      <div
        className="chat-messages"
        ref={messagesRef}
        role="log"
        aria-live="polite"
        aria-label="Сообщения чата"
      >
        {!messages.length && (
          <p className="chat-empty">Сообщений пока нет. Поздоровайтесь!</p>
        )}
        {messages.map((entry) => {
          const own = entry.playerId === selfId;
          return (
            <div
              className={`chat-message ${own ? 'chat-message-own' : ''}`}
              key={entry.id}
            >
              <span>{own ? 'Вы' : entry.playerName}</span>
              <p>{entry.text}</p>
            </div>
          );
        })}
      </div>

      <form className="chat-composer" onSubmit={submitMessage}>
        <div className="chat-input-wrap">
          <input
            className="text-input chat-input"
            ref={inputRef}
            value={message}
            maxLength={300}
            autoFocus={autoFocus}
            autoComplete="off"
            placeholder="Сообщение…"
            aria-label="Сообщение в чат"
            onChange={(event) => setMessage(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Escape') return;
              if (emojiOpen) {
                setEmojiOpen(false);
              } else {
                onClose?.();
              }
            }}
          />
          <button
            className="emoji-toggle"
            type="button"
            aria-label="Выбрать смайлик"
            aria-expanded={emojiOpen}
            aria-controls="room-chat-emoji-picker"
            onClick={() => setEmojiOpen((open) => !open)}
          >
            😊
          </button>
          {emojiOpen && (
            <div
              className="emoji-picker stage-enter"
              id="room-chat-emoji-picker"
              aria-label="Смайлики"
            >
              {emojis.map((emoji) => (
                <button
                  type="button"
                  aria-label={`Добавить ${emoji}`}
                  key={emoji}
                  onClick={() => addEmoji(emoji)}
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
        </div>
        <button className="button button-primary chat-send" disabled={!message.trim()}>
          Отправить
        </button>
      </form>
    </section>
  );
}

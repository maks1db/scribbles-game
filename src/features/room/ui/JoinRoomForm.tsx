import { useState } from 'react';
import { normalizeRoomCode } from '../../../shared/lib';

interface JoinRoomFormProps {
  name: string;
  relayUrl: string;
  joining: boolean;
  onJoin: (name: string, code: string, relayUrl: string) => void;
}

export function JoinRoomForm({ name, relayUrl, joining, onJoin }: JoinRoomFormProps) {
  const [code, setCode] = useState('');
  const canJoin = Boolean(name.trim()) && code.length >= 4 && !joining;
  const join = () => {
    if (canJoin) onJoin(name.trim(), code, relayUrl);
  };

  return (
    <form
      className="join-row"
      onSubmit={(event) => {
        event.preventDefault();
        join();
      }}
    >
      <input
        className="text-input code-input"
        value={code}
        inputMode="text"
        autoCapitalize="characters"
        maxLength={5}
        placeholder="КОД"
        aria-label="Код комнаты"
        onChange={(event) => setCode(normalizeRoomCode(event.target.value))}
      />
      <button className="button button-secondary" type="submit" disabled={!canJoin}>
        Войти по коду
      </button>
    </form>
  );
}

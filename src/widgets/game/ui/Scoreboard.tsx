import type { Player } from '../../../entities/game';

interface ScoreboardProps {
  players: Player[];
  scores: Record<string, number>;
  guesserId: string;
  verifierId: string;
  chipHolderId: string | null;
  diceHolderId: string | null;
  selfId: string;
}

export function Scoreboard({
  players,
  scores,
  guesserId,
  verifierId,
  chipHolderId,
  diceHolderId,
  selfId,
}: ScoreboardProps) {
  return (
    <div className="scoreboard" aria-label="Игроки и очки">
      {players.map((player) => {
        const roles = [
          player.id === guesserId ? 'отгадывает' : null,
          player.id === verifierId && player.id !== guesserId ? 'проверяет' : null,
          player.id === chipHolderId ? 'фишка' : null,
          player.id === diceHolderId ? 'кубик' : null,
          player.id === selfId ? 'вы' : null,
        ].filter(Boolean);
        return (
          <div
            className={`score-player ${player.connected ? '' : 'disconnected'}`}
            key={player.id}
          >
            <span className="player-dot" aria-hidden="true" />
            <div className="score-player-info">
              <strong>{player.name}</strong>
              {roles.length > 0 && <small>{roles.join(' · ')}</small>}
            </div>
            <span className="score-value">{scores[player.id] ?? 0}</span>
          </div>
        );
      })}
    </div>
  );
}

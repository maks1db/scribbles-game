import { joinRoom, selfId } from 'trystero/torrent';
import type { GameAction, GameView } from '../game/types';

export type JoinErrorCode = 'not-found' | 'started' | 'network';

export type NetworkMessage =
  | { type: 'join'; requestId: string; name: string }
  | { type: 'state'; view: GameView }
  | { type: 'action'; actionId: string; action: GameAction }
  | { type: 'action-error'; actionId: string; message: string }
  | { type: 'join-reject'; code: JoinErrorCode; message: string }
  | { type: 'session-ended'; message: string };

export interface GameTransport {
  readonly selfId: string;
  send: (message: NetworkMessage, target?: string) => void;
  ping: (peerId: string) => Promise<number>;
  onMessage: (callback: (message: NetworkMessage, peerId: string) => void) => void;
  onPeerJoin: (callback: (peerId: string) => void) => void;
  onPeerLeave: (callback: (peerId: string) => void) => void;
  leave: () => void;
}

export function createTrysteroTransport(
  roomCode: string,
  onSignallingError: () => void,
): GameTransport {
  const joinWithError = joinRoom as unknown as (
    config: Parameters<typeof joinRoom>[0],
    roomId: string,
    onError: () => void,
  ) => ReturnType<typeof joinRoom>;
  const room = joinWithError(
    {
      appId: 'skorostnie-karakuli-web-v1',
      relayUrls: ['wss://tracker.webtorrent.dev'],
      relayRedundancy: 1,
    },
    `karakuli-${roomCode}`,
    onSignallingError,
  );
  const [sendMessage, receiveMessage] = room.makeAction('karakuli');

  return {
    selfId,
    send(message, target) {
      const payload = message as Parameters<typeof sendMessage>[0];
      void sendMessage(payload, target).catch(() => undefined);
    },
    ping(peerId) {
      return room.ping(peerId);
    },
    onMessage(callback) {
      receiveMessage((data, peerId) => {
        callback(data as NetworkMessage, peerId);
      });
    },
    onPeerJoin(callback) {
      room.onPeerJoin(callback);
    },
    onPeerLeave(callback) {
      room.onPeerLeave(callback);
    },
    leave() {
      void room.leave().catch(() => undefined);
    },
  };
}

export function createRoomCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const randomValues = new Uint32Array(5);
  crypto.getRandomValues(randomValues);
  return Array.from(randomValues, (value) => alphabet[value % alphabet.length]).join(
    '',
  );
}

export function normalizeRoomCode(value: string): string {
  return value
    .toUpperCase()
    .replace(/[^A-Z2-9]/g, '')
    .slice(0, 5);
}

import { joinRoom, selfId } from '@trystero-p2p/nostr';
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

export type ConnectionErrorKind = 'ice' | 'signalling';

const publicRelayUrls = [
  'wss://relay.damus.io',
  'wss://relay.primal.net',
  'wss://nostr.oxtr.dev',
  'wss://relay.nostr.net',
];

export function normalizeCustomRelayUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (trimmed.includes('://') && !trimmed.toLowerCase().startsWith('wss://')) {
    return null;
  }

  try {
    const url = new URL(
      trimmed.toLowerCase().startsWith('wss://') ? trimmed : `wss://${trimmed}`,
    );
    if (url.protocol !== 'wss:' || !url.hostname || url.username || url.password) {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

export function createTrysteroTransport(
  roomCode: string,
  onConnectionError: (kind: ConnectionErrorKind) => void,
  customRelayUrl = '',
): GameTransport {
  const relayUrls = customRelayUrl
    ? [customRelayUrl, ...publicRelayUrls]
    : [...publicRelayUrls];
  const room = joinRoom(
    {
      appId: 'skorostnie-karakuli-web-v2',
      relayConfig: {
        urls: relayUrls,
      },
    },
    `karakuli-${roomCode}`,
    {
      onJoinError: (details) => {
        console.error(`Trystero: ${details.error}`);
        onConnectionError(
          details.error.startsWith('could not connect to peer') ? 'ice' : 'signalling',
        );
      },
    },
  );
  const messageAction = room.makeAction('karakuli');

  return {
    selfId,
    send(message, target) {
      const payload = message as Parameters<typeof messageAction.send>[0];
      void messageAction.send(payload, { target }).catch(() => undefined);
    },
    ping(peerId) {
      return room.ping(peerId);
    },
    onMessage(callback) {
      messageAction.onMessage = (data, { peerId }) => {
        callback(data as NetworkMessage, peerId);
      };
    },
    onPeerJoin(callback) {
      room.onPeerJoin = callback;
    },
    onPeerLeave(callback) {
      room.onPeerLeave = callback;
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

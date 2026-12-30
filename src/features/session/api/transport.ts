import { joinRoom, selfId } from '@trystero-p2p/nostr';
import type { GameAction, GameView } from '../../../entities/game';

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
const relayProbeTimeoutMs = 5000;

function probeRelay(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    let socket: WebSocket;
    try {
      socket = new WebSocket(url);
    } catch {
      resolve(false);
      return;
    }

    let settled = false;
    const finish = (available: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      socket.onopen = null;
      socket.onerror = null;
      socket.onclose = null;
      socket.close();
      resolve(available);
    };
    const timeout = setTimeout(() => finish(false), relayProbeTimeoutMs);
    socket.onopen = () => finish(true);
    socket.onerror = () => finish(false);
    socket.onclose = () => finish(false);
  });
}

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

export async function createTrysteroTransport(
  roomCode: string,
  onConnectionError: (kind: ConnectionErrorKind) => void,
  customRelayUrl = '',
): Promise<GameTransport> {
  const useCustomRelay = customRelayUrl ? await probeRelay(customRelayUrl) : false;
  const relayUrls = useCustomRelay ? [customRelayUrl] : [...publicRelayUrls];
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

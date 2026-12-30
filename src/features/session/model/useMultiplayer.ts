import { useCallback, useEffect, useRef, useState } from 'react';
import {
  addLobbyPlayer,
  createLobbyState,
  createViewForPlayer,
  reduceGame,
  removeLobbyPlayer,
} from '../../../entities/game';
import type { GameAction, GameState, GameView } from '../../../entities/game';
import { createRoomCode, normalizeRoomCode } from '../../../shared/lib';
import { createTrysteroTransport, normalizeCustomRelayUrl } from '../api/transport';
import type { GameTransport, NetworkMessage } from '../api/transport';

export type SessionStatus = 'menu' | 'joining' | 'connected' | 'error';

const hostOnlyActions = new Set<GameAction['type']>([
  'UPDATE_LOBBY',
  'START_GAME',
  'RESTART_ROUND',
  'NEXT_ROUND',
  'NEW_GAME',
]);

const joinErrorMessages = {
  'not-found': 'Комната не найдена. Проверьте код и доступность сети.',
  started: 'Партия уже началась. Подключиться к ней нельзя.',
  network:
    'Signalling-сервис недоступен. Проверьте адрес сервера или попробуйте позже.',
} as const;

export function useMultiplayer() {
  const [status, setStatus] = useState<SessionStatus>('menu');
  const [view, setView] = useState<GameView | null>(null);
  const [isHost, setIsHost] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [connectionIssue, setConnectionIssue] = useState<string | null>(null);
  const transportRef = useRef<GameTransport | null>(null);
  const hostStateRef = useRef<GameState | null>(null);
  const hostIdRef = useRef<string | null>(null);
  const viewRef = useRef<GameView | null>(null);
  const processedActionsRef = useRef<Set<string>>(new Set());
  const joinTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const joinFailureRef = useRef<'ice' | 'signalling' | null>(null);
  const connectionAttemptRef = useRef(0);

  const clearTimers = useCallback(() => {
    if (joinTimerRef.current) clearTimeout(joinTimerRef.current);
    if (heartbeatRef.current) clearInterval(heartbeatRef.current);
    joinTimerRef.current = null;
    heartbeatRef.current = null;
  }, []);

  const publish = useCallback(() => {
    const state = hostStateRef.current;
    const transport = transportRef.current;
    if (!state || !transport) return;

    state.players.forEach((player) => {
      if (!player.connected) return;
      const playerView = createViewForPlayer(state, player.id);
      if (player.id === transport.selfId) {
        viewRef.current = playerView;
        setView(playerView);
      } else {
        transport.send({ type: 'state', view: playerView }, player.id);
      }
    });
  }, []);

  const leaveToMenu = useCallback(
    (message?: string) => {
      connectionAttemptRef.current += 1;
      transportRef.current?.leave();
      transportRef.current = null;
      hostStateRef.current = null;
      hostIdRef.current = null;
      viewRef.current = null;
      joinFailureRef.current = null;
      processedActionsRef.current.clear();
      clearTimers();
      setView(null);
      setIsHost(false);
      setConnectionIssue(null);
      setNotice(null);
      setError(message ?? null);
      setStatus(message ? 'error' : 'menu');
    },
    [clearTimers],
  );

  const applyHostAction = useCallback(
    (action: GameAction, actionId: string, playerId: string) => {
      const state = hostStateRef.current;
      const transport = transportRef.current;
      if (!state || !transport) return;
      const actionKey = `${playerId}:${actionId}`;
      if (processedActionsRef.current.has(actionKey)) return;
      processedActionsRef.current.add(actionKey);
      if (processedActionsRef.current.size > 1500) {
        const oldest = processedActionsRef.current.values().next().value;
        if (oldest) processedActionsRef.current.delete(oldest);
      }
      if (hostOnlyActions.has(action.type) && playerId !== transport.selfId) {
        transport.send(
          {
            type: 'action-error',
            actionId,
            message: 'Это действие доступно только хосту',
          },
          playerId,
        );
        return;
      }
      if (!state.players.some((player) => player.id === playerId)) return;

      const result = reduceGame(state, action, playerId);
      if (result.error) {
        if (playerId === transport.selfId) {
          setNotice(result.error);
        } else {
          transport.send(
            { type: 'action-error', actionId, message: result.error },
            playerId,
          );
        }
        return;
      }
      hostStateRef.current = result.state;
      setConnectionIssue(null);
      publish();
    },
    [publish],
  );

  const handleMessage = useCallback(
    (message: NetworkMessage, peerId: string) => {
      const transport = transportRef.current;
      if (!transport || !message || typeof message.type !== 'string') return;

      if (hostStateRef.current) {
        const state = hostStateRef.current;
        if (message.type === 'join') {
          const name = message.name.trim().slice(0, 24);
          if (!name) return;
          const existing = state.players.some((player) => player.id === peerId);
          if (state.phase !== 'lobby' && !existing) {
            transport.send(
              {
                type: 'join-reject',
                code: 'started',
                message: joinErrorMessages.started,
              },
              peerId,
            );
            return;
          }
          const result = addLobbyPlayer(state, {
            id: peerId,
            name,
            connected: true,
          });
          if (result.error) {
            transport.send(
              {
                type: 'join-reject',
                code: 'network',
                message: result.error,
              },
              peerId,
            );
            return;
          }
          hostStateRef.current = result.state;
          publish();
          return;
        }
        if (message.type === 'action') {
          applyHostAction(message.action, message.actionId, peerId);
        }
        return;
      }

      if (message.type === 'state') {
        if (hostIdRef.current && hostIdRef.current !== peerId) return;
        if (!message.view || typeof message.view.revision !== 'number') return;
        if (message.view.revision < (viewRef.current?.revision ?? -1)) return;
        hostIdRef.current = peerId;
        viewRef.current = message.view;
        joinFailureRef.current = null;
        setView(message.view);
        setStatus('connected');
        setError(null);
        setNotice(null);
        if (joinTimerRef.current) clearTimeout(joinTimerRef.current);
        joinTimerRef.current = null;

        if (!heartbeatRef.current) {
          heartbeatRef.current = setInterval(() => {
            const activeTransport = transportRef.current;
            const activeHost = hostIdRef.current;
            if (!activeTransport || !activeHost) return;
            const timeout = new Promise<never>((_, reject) => {
              setTimeout(() => reject(new Error('ping timeout')), 6000);
            });
            Promise.race([activeTransport.ping(activeHost), timeout]).catch(() => {
              if (transportRef.current === activeTransport) {
                leaveToMenu('Соединение с хостом потеряно. Партия завершена.');
              }
            });
          }, 8000);
        }
      } else if (message.type === 'action-error') {
        setNotice(message.message);
      } else if (message.type === 'join-reject') {
        leaveToMenu(message.message || joinErrorMessages[message.code]);
      } else if (message.type === 'session-ended') {
        leaveToMenu(message.message);
      }
    },
    [applyHostAction, leaveToMenu, publish],
  );

  const attachTransport = useCallback(
    (transport: GameTransport, hosting: boolean, playerName: string) => {
      transport.onMessage(handleMessage);
      transport.onPeerJoin((peerId) => {
        if (!hosting) {
          transport.send(
            {
              type: 'join',
              requestId: crypto.randomUUID(),
              name: playerName,
            },
            peerId,
          );
        }
      });
      transport.onPeerLeave((peerId) => {
        if (hosting) {
          const state = hostStateRef.current;
          if (!state || !state.players.some((player) => player.id === peerId)) {
            return;
          }
          const playerName = state.players.find((player) => player.id === peerId)?.name;
          hostStateRef.current = removeLobbyPlayer(state, peerId);
          if (state.phase !== 'lobby') {
            setConnectionIssue(
              `${playerName ?? 'Игрок'} отключился. Партия остановлена.`,
            );
          }
          publish();
        } else if (peerId === hostIdRef.current) {
          leaveToMenu('Хост покинул комнату. Партия завершена.');
        }
      });
    },
    [handleMessage, leaveToMenu, publish],
  );

  const createRoom = useCallback(
    async (playerName: string, customRelayUrl: string) => {
      const relayUrl = normalizeCustomRelayUrl(customRelayUrl);
      if (relayUrl === null) {
        leaveToMenu(
          'Некорректный адрес своего сервачка. Используйте защищённый адрес wss://',
        );
        return;
      }
      const attempt = ++connectionAttemptRef.current;
      transportRef.current?.leave();
      clearTimers();
      const code = createRoomCode();
      setError(null);
      setNotice(null);
      setConnectionIssue(null);
      setStatus('joining');
      try {
        const transport = await createTrysteroTransport(
          code,
          (kind) => {
            setNotice(
              kind === 'ice'
                ? 'Игрок найден, но WebRTC-соединение с ним не установлено.'
                : joinErrorMessages.network,
            );
          },
          relayUrl,
        );
        if (connectionAttemptRef.current !== attempt) {
          transport.leave();
          return;
        }
        transportRef.current = transport;
        hostIdRef.current = transport.selfId;
        hostStateRef.current = createLobbyState(code, {
          id: transport.selfId,
          name: playerName.trim().slice(0, 24),
          connected: true,
        });
        processedActionsRef.current.clear();
        setIsHost(true);
        setStatus('connected');
        attachTransport(transport, true, playerName);
        publish();
      } catch {
        if (connectionAttemptRef.current === attempt) {
          leaveToMenu(joinErrorMessages.network);
        }
      }
    },
    [attachTransport, clearTimers, leaveToMenu, publish],
  );

  const joinRoom = useCallback(
    async (playerName: string, roomCode: string, customRelayUrl: string) => {
      const code = normalizeRoomCode(roomCode);
      if (code.length < 4) {
        setError('Введите код комнаты из 4–5 символов');
        setStatus('error');
        return;
      }
      const relayUrl = normalizeCustomRelayUrl(customRelayUrl);
      if (relayUrl === null) {
        leaveToMenu(
          'Некорректный адрес своего сервачка. Используйте защищённый адрес wss://',
        );
        return;
      }
      const attempt = ++connectionAttemptRef.current;
      transportRef.current?.leave();
      hostStateRef.current = null;
      hostIdRef.current = null;
      viewRef.current = null;
      joinFailureRef.current = null;
      clearTimers();
      setIsHost(false);
      setView(null);
      setError(null);
      setNotice(null);
      setConnectionIssue(null);
      setStatus('joining');
      try {
        const transport = await createTrysteroTransport(
          code,
          (kind) => {
            if (viewRef.current) return;
            joinFailureRef.current = kind;
            if (kind === 'ice') {
              setNotice('WebRTC ещё не установлен. Повторяем попытку соединения…');
            } else {
              leaveToMenu(joinErrorMessages.network);
            }
          },
          relayUrl,
        );
        if (connectionAttemptRef.current !== attempt) {
          transport.leave();
          return;
        }
        transportRef.current = transport;
        attachTransport(transport, false, playerName);
        joinTimerRef.current = setTimeout(() => {
          if (!viewRef.current) {
            leaveToMenu(
              joinFailureRef.current === 'ice'
                ? 'Комната найдена, но установить WebRTC-соединение не удалось. Проверьте ограничения сети и повторите попытку.'
                : joinErrorMessages['not-found'],
            );
          }
        }, 60000);
      } catch {
        if (connectionAttemptRef.current === attempt) {
          leaveToMenu(joinErrorMessages.network);
        }
      }
    },
    [attachTransport, clearTimers, leaveToMenu],
  );

  const sendAction = useCallback(
    (action: GameAction) => {
      const transport = transportRef.current;
      if (!transport) return;
      const actionId = crypto.randomUUID();
      if (hostStateRef.current) {
        applyHostAction(action, actionId, transport.selfId);
      } else if (hostIdRef.current) {
        transport.send({ type: 'action', actionId, action }, hostIdRef.current);
      } else {
        setNotice('Соединение с хостом ещё не установлено');
      }
    },
    [applyHostAction],
  );

  const leaveRoom = useCallback(() => {
    const transport = transportRef.current;
    if (transport && hostStateRef.current) {
      transport.send({
        type: 'session-ended',
        message: 'Хост покинул комнату. Партия завершена.',
      });
    }
    leaveToMenu();
  }, [leaveToMenu]);

  useEffect(
    () => () => {
      connectionAttemptRef.current += 1;
      transportRef.current?.leave();
      clearTimers();
    },
    [clearTimers],
  );

  return {
    status,
    view,
    isHost,
    selfId: transportRef.current?.selfId ?? null,
    error,
    notice,
    connectionIssue,
    createRoom,
    joinRoom,
    sendAction,
    leaveRoom,
    clearNotice: () => setNotice(null),
    clearError: () => setError(null),
  };
}

import { useEffect } from 'react';
import { GamePage } from '../pages/game';
import { LobbyPage } from '../pages/lobby';
import { MenuPage } from '../pages/menu';
import { useMultiplayer } from '../features/session';
import { useGameSounds } from '../features/sound';
import { useStoredSetting } from '../shared/hooks';

export default function App() {
  const [name, setName] = useStoredSetting('karakuli-player-name', '');
  const [sound, setSound] = useStoredSetting('karakuli-sound', true);
  const [relayUrl, setRelayUrl] = useStoredSetting('karakuli-custom-relay', '');
  const multiplayer = useMultiplayer();
  const { view, status, selfId } = multiplayer;
  const gameInProgress =
    view !== null && view.phase !== 'lobby' && view.phase !== 'gameOver';
  useGameSounds(view, sound);

  useEffect(() => {
    if (!gameInProgress) return;
    const warnAboutUnsavedGame = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warnAboutUnsavedGame);
    return () => window.removeEventListener('beforeunload', warnAboutUnsavedGame);
  }, [gameInProgress]);

  return (
    <>
      {view && status === 'connected' && selfId ? (
        view.phase === 'lobby' ? (
          <LobbyPage
            view={view}
            isHost={multiplayer.isHost}
            selfId={selfId}
            sound={sound}
            onSoundChange={setSound}
            onUpdate={(firstGuesserId, childMode) =>
              multiplayer.sendAction({
                type: 'UPDATE_LOBBY',
                firstGuesserId,
                childMode,
              })
            }
            onStart={() =>
              multiplayer.sendAction({
                type: 'START_GAME',
                firstGuesserId: view.initialGuesserId,
                childMode: view.childMode,
              })
            }
            onSendChat={(text) =>
              multiplayer.sendAction({ type: 'SEND_CHAT_MESSAGE', text })
            }
            onLeave={multiplayer.leaveRoom}
          />
        ) : (
          <GamePage
            view={view}
            selfId={selfId}
            isHost={multiplayer.isHost}
            sound={sound}
            connectionIssue={multiplayer.connectionIssue}
            onSoundChange={setSound}
            onAction={multiplayer.sendAction}
            onLeave={multiplayer.leaveRoom}
          />
        )
      ) : (
        <MenuPage
          name={name}
          onNameChange={setName}
          sound={sound}
          onSoundChange={setSound}
          relayUrl={relayUrl}
          onRelayUrlChange={setRelayUrl}
          joining={status === 'joining'}
          error={multiplayer.error}
          onClearError={multiplayer.clearError}
          onCreate={multiplayer.createRoom}
          onJoin={multiplayer.joinRoom}
          onCancel={multiplayer.leaveRoom}
        />
      )}

      {multiplayer.notice && (
        <div className="toast" role="status">
          <span>{multiplayer.notice}</span>
          <button aria-label="Закрыть сообщение" onClick={multiplayer.clearNotice}>
            ×
          </button>
        </div>
      )}
    </>
  );
}

import { useEffect } from 'react';
import { GameScreen } from './components/GameScreen';
import { LobbyScreen } from './components/LobbyScreen';
import { MenuScreen } from './components/MenuScreen';
import { useGameSounds } from './hooks/useGameSounds';
import { useStoredSetting } from './hooks/useStoredSetting';
import { useMultiplayer } from './network/useMultiplayer';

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
          <LobbyScreen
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
          <GameScreen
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
        <MenuScreen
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

interface CreateRoomButtonProps {
  name: string;
  relayUrl: string;
  joining: boolean;
  onCreate: (name: string, relayUrl: string) => void;
}

export function CreateRoomButton({
  name,
  relayUrl,
  joining,
  onCreate,
}: CreateRoomButtonProps) {
  return (
    <button
      className="button button-primary button-large"
      disabled={!name.trim() || joining}
      onClick={() => onCreate(name.trim(), relayUrl)}
    >
      Создать комнату
    </button>
  );
}

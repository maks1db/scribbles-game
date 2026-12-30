interface CustomRelaySettingsProps {
  relayUrl: string;
  onRelayUrlChange: (url: string) => void;
}

export function CustomRelaySettings({
  relayUrl,
  onRelayUrlChange,
}: CustomRelaySettingsProps) {
  return (
    <details className="server-settings">
      <summary>Свой сервачок</summary>
      <div className="server-settings-body">
        <input
          id="custom-relay"
          className="text-input"
          aria-label="Адрес своего сервачка"
          type="url"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={relayUrl}
          placeholder="wss://relay.example:8448"
          onChange={(event) => onRelayUrlChange(event.target.value)}
        />
        <p className="field-help">
          Необязательно. У всех участников должен быть одинаковый адрес. При успешном
          подключении используется только он. Если сервер недоступен или поле пустое,
          приложение переключится на публичные релеи.
        </p>
      </div>
    </details>
  );
}

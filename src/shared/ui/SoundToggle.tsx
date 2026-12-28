interface SoundToggleProps {
  checked: boolean;
  label: string;
  onChange: (enabled: boolean) => void;
}

export function SoundToggle({ checked, label, onChange }: SoundToggleProps) {
  return (
    <label className="sound-toggle">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      {label}
    </label>
  );
}

import { useEffect, useRef } from 'react';
import type { GameView } from '../../../entities/game';

let audioContext: AudioContext | null = null;

function tone(frequency: number, duration: number, delay = 0) {
  try {
    audioContext ??= new AudioContext();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const start = audioContext.currentTime + delay;
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.06, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(start);
    oscillator.stop(start + duration);
  } catch {
    return;
  }
}

export function useGameSounds(view: GameView | null, enabled: boolean) {
  const previousRef = useRef<GameView | null>(null);
  useEffect(() => {
    const previous = previousRef.current;
    previousRef.current = view;
    if (!enabled || !view || !previous) return;
    if (view.diceRolls > previous.diceRolls) {
      tone(view.diceValue === 'stop' ? 740 : 240, 0.12);
      if (view.diceValue === 'stop') tone(980, 0.2, 0.12);
    } else if (view.phase !== previous.phase) {
      tone(view.phase === 'gameOver' ? 660 : 440, 0.16);
      if (view.phase === 'roundEnd' || view.phase === 'gameOver') {
        tone(660, 0.22, 0.13);
      }
    } else if (view.guesses.length > previous.guesses.length) {
      const guess = view.guesses.at(-1);
      tone(guess?.correct ? 720 : 180, 0.16);
    }
  }, [enabled, view]);
}

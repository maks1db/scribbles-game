export type Phase =
  'lobby' | 'choosing' | 'drawing' | 'guessing' | 'roundEnd' | 'gameOver';

export interface Player {
  id: string;
  name: string;
  connected: boolean;
}

export interface Card {
  id: string;
  words: string[];
  starredIndex: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Stroke {
  id: string;
  tool: 'pen' | 'eraser';
  size: number;
  points: Point[];
}

export type DiceFace = 1 | 2 | 3 | 4 | 5 | 'stop';

export interface ChatMessage {
  id: string;
  playerId: string;
  playerName: string;
  text: string;
}

export interface GuessRecord {
  attempt: number;
  text: string;
  correct: boolean;
  revealedArtistIds: string[];
}

export interface RoundResult {
  word: string;
  correct: boolean;
  awarded: Record<string, number>;
  successfulArtistIds: string[];
}

export interface GameState {
  roomCode: string;
  revision: number;
  phase: Phase;
  players: Player[];
  scores: Record<string, number>;
  initialGuesserId: string;
  guesserId: string;
  verifierId: string;
  childMode: boolean;
  chatMessages: ChatMessage[];
  deck: Card[];
  currentCard: Card | null;
  selectedNumber: number | null;
  secretWord: string | null;
  finishOrder: string[];
  chipHolderId: string | null;
  diceHolderId: string | null;
  diceValue: DiceFace | null;
  diceRolls: number;
  drawings: Record<string, Stroke[]>;
  revealedArtistIds: string[];
  guessAttempt: number;
  currentGuess: string | null;
  guesses: GuessRecord[];
  roundResult: RoundResult | null;
  winnerIds: string[];
}

export type GameView = Omit<GameState, 'deck'> & {
  deckCount: number;
  childSkippedNumbers: number[];
};

export type GameAction =
  | {
      type: 'UPDATE_LOBBY';
      firstGuesserId: string;
      childMode: boolean;
    }
  | { type: 'SEND_CHAT_MESSAGE'; text: string }
  | { type: 'START_GAME'; firstGuesserId: string; childMode: boolean }
  | { type: 'SELECT_WORD'; number: number }
  | { type: 'BEGIN_DRAWING' }
  | { type: 'ADD_STROKE'; stroke: Stroke }
  | { type: 'UNDO_STROKE' }
  | { type: 'CLEAR_DRAWING' }
  | { type: 'FINISH_DRAWING' }
  | { type: 'ROLL_DICE' }
  | { type: 'SUBMIT_GUESS'; text: string }
  | { type: 'JUDGE_GUESS'; correct: boolean }
  | { type: 'RESTART_ROUND' }
  | { type: 'NEXT_ROUND' }
  | { type: 'NEW_GAME' };

export interface ActionResult {
  state: GameState;
  error: string | null;
}

import { cards } from './cards';
import type {
  ActionResult,
  Card,
  GameAction,
  GameState,
  GameView,
  Player,
  Stroke,
} from './types';

export type RandomSource = () => number;

export function createLobbyState(roomCode: string, host: Player): GameState {
  return {
    roomCode,
    revision: 0,
    phase: 'lobby',
    players: [host],
    scores: { [host.id]: 0 },
    initialGuesserId: host.id,
    guesserId: host.id,
    verifierId: host.id,
    childMode: false,
    chatMessages: [],
    deck: [],
    currentCard: null,
    selectedNumber: null,
    secretWord: null,
    finishOrder: [],
    chipHolderId: null,
    diceHolderId: null,
    diceValue: null,
    diceRolls: 0,
    drawings: {},
    revealedArtistIds: [],
    guessAttempt: 0,
    currentGuess: null,
    guesses: [],
    roundResult: null,
    winnerIds: [],
  };
}

export function deckSizeForPlayers(playerCount: number): number {
  if (playerCount < 3) {
    throw new Error('Для партии нужно минимум 3 игрока');
  }
  return playerCount * 2;
}

export function shuffleDeck(random: RandomSource = Math.random): Card[] {
  const deck = cards.map((card) => ({ ...card, words: [...card.words] }));
  for (let index = deck.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    const current = deck[index];
    const replacement = deck[target];
    if (current && replacement) {
      deck[index] = replacement;
      deck[target] = current;
    }
  }
  return deck;
}

export function artistIds(state: GameState): string[] {
  return state.players
    .filter((player) => player.id !== state.guesserId)
    .map((player) => player.id);
}

export function maxGuesses(state: GameState): number {
  return state.players.length === 3 ? 2 : 3;
}

function nextPlayerId(state: GameState, playerId: string): string {
  const index = state.players.findIndex((player) => player.id === playerId);
  const next = state.players[(index + 1 + state.players.length) % state.players.length];
  return next?.id ?? state.players[0]?.id ?? '';
}

function accepted(state: GameState, patch: Partial<GameState>): ActionResult {
  return {
    state: { ...state, ...patch, revision: state.revision + 1 },
    error: null,
  };
}

function rejected(state: GameState, error: string): ActionResult {
  return { state, error };
}

function beginRound(
  state: GameState,
  guesserId: string,
  deck: Card[],
  currentCard: Card,
): GameState {
  const drawings = Object.fromEntries(
    state.players
      .filter((player) => player.id !== guesserId)
      .map((player) => [player.id, []]),
  );
  return {
    ...state,
    revision: state.revision + 1,
    phase: 'choosing',
    guesserId,
    verifierId: nextPlayerId(state, guesserId),
    deck,
    currentCard,
    selectedNumber: null,
    secretWord: null,
    finishOrder: [],
    chipHolderId: null,
    diceHolderId: null,
    diceValue: null,
    diceRolls: 0,
    drawings,
    revealedArtistIds: [],
    guessAttempt: 0,
    currentGuess: null,
    guesses: [],
    roundResult: null,
    winnerIds: [],
  };
}

function beginParty(
  state: GameState,
  firstGuesserId: string,
  childMode: boolean,
  random: RandomSource,
): ActionResult {
  const connectedPlayers = state.players.filter((player) => player.connected);
  if (connectedPlayers.length < 3) {
    return rejected(state, 'Для старта нужно минимум 3 подключённых игрока');
  }
  if (!connectedPlayers.some((player) => player.id === firstGuesserId)) {
    return rejected(state, 'Выберите первого отгадывающего');
  }
  const shuffled = shuffleDeck(random);
  const selected = shuffled.slice(0, deckSizeForPlayers(state.players.length));
  const currentCard = selected[0];
  if (!currentCard) return rejected(state, 'Не удалось подготовить колоду');

  const resetState: GameState = {
    ...state,
    players: state.players.map((player) => ({ ...player, connected: true })),
    scores: Object.fromEntries(state.players.map((player) => [player.id, 0])),
    initialGuesserId: firstGuesserId,
    childMode,
  };
  return {
    state: beginRound(resetState, firstGuesserId, selected.slice(1), currentCard),
    error: null,
  };
}

function validStroke(stroke: Stroke): boolean {
  return (
    typeof stroke.id === 'string' &&
    stroke.id.length > 0 &&
    stroke.id.length <= 100 &&
    (stroke.tool === 'pen' || stroke.tool === 'eraser') &&
    Number.isFinite(stroke.size) &&
    stroke.size > 0 &&
    stroke.size <= 0.1 &&
    stroke.points.length > 0 &&
    stroke.points.length <= 10000 &&
    stroke.points.every(
      (point) =>
        Number.isFinite(point.x) &&
        Number.isFinite(point.y) &&
        point.x >= 0 &&
        point.x <= 1 &&
        point.y >= 0 &&
        point.y <= 1,
    )
  );
}

function canDraw(state: GameState, playerId: string): boolean {
  return (
    state.phase === 'drawing' &&
    artistIds(state).includes(playerId) &&
    !state.finishOrder.includes(playerId)
  );
}

function currentStageArtistIds(state: GameState): string[] {
  if (state.guessAttempt === 1) {
    const firstArtistId = state.chipHolderId ?? state.diceHolderId;
    return firstArtistId ? [firstArtistId] : [];
  }
  if (state.players.length === 3 || state.guessAttempt === 3) {
    return artistIds(state).filter(
      (id) => id !== state.chipHolderId && id !== state.diceHolderId,
    );
  }
  return state.diceHolderId ? [state.diceHolderId] : [];
}

function finishWithResult(
  state: GameState,
  correct: boolean,
  successfulArtistIds: string[],
  guesses: GameState['guesses'],
): ActionResult {
  const awarded: Record<string, number> = {};
  if (correct) {
    awarded[state.guesserId] = 1;
    successfulArtistIds.forEach((id) => {
      awarded[id] = 1;
    });
  }
  const scores = { ...state.scores };
  Object.entries(awarded).forEach(([id, points]) => {
    scores[id] = (scores[id] ?? 0) + points;
  });
  return accepted(state, {
    phase: 'roundEnd',
    scores,
    currentGuess: null,
    guesses,
    roundResult: {
      word: state.secretWord ?? '',
      correct,
      awarded,
      successfulArtistIds: correct ? successfulArtistIds : [],
    },
  });
}

export function reduceGame(
  state: GameState,
  action: GameAction,
  playerId: string,
  random: RandomSource = Math.random,
): ActionResult {
  switch (action.type) {
    case 'UPDATE_LOBBY': {
      if (state.phase !== 'lobby') return rejected(state, 'Партия уже началась');
      if (!state.players.some((player) => player.id === action.firstGuesserId)) {
        return rejected(state, 'Игрок не найден');
      }
      return accepted(state, {
        initialGuesserId: action.firstGuesserId,
        childMode: action.childMode,
      });
    }
    case 'SEND_CHAT_MESSAGE': {
      const text = action.text.trim();
      const player = state.players.find((entry) => entry.id === playerId);
      if (!player) return rejected(state, 'Игрок не найден');
      if (!text) return rejected(state, 'Введите сообщение');
      if (text.length > 300) {
        return rejected(state, 'Сообщение должно быть не длиннее 300 символов');
      }
      const message = {
        id: `chat-${state.revision + 1}`,
        playerId,
        playerName: player.name,
        text,
      };
      return accepted(state, {
        chatMessages: [...state.chatMessages, message].slice(-100),
      });
    }
    case 'START_GAME': {
      if (state.phase !== 'lobby') return rejected(state, 'Партия уже началась');
      return beginParty(state, action.firstGuesserId, action.childMode, random);
    }
    case 'SELECT_WORD': {
      if (state.phase !== 'choosing' || !state.currentCard) {
        return rejected(state, 'Сейчас нельзя выбирать слово');
      }
      if (playerId !== state.guesserId) {
        return rejected(state, 'Число выбирает отгадывающий');
      }
      if (!Number.isInteger(action.number) || action.number < 1 || action.number > 7) {
        return rejected(state, 'Выберите число от 1 до 7');
      }
      if (state.childMode && state.currentCard.starredIndex === action.number - 1) {
        return rejected(state, 'Это слово со звёздочкой. Выберите другое число');
      }
      const secretWord = state.currentCard.words[action.number - 1];
      if (!secretWord) return rejected(state, 'Слово не найдено');
      return accepted(state, { selectedNumber: action.number, secretWord });
    }
    case 'BEGIN_DRAWING': {
      if (
        state.phase !== 'choosing' ||
        !state.secretWord ||
        playerId !== state.guesserId
      ) {
        return rejected(state, 'Сначала отгадывающий должен выбрать число');
      }
      return accepted(state, { phase: 'drawing' });
    }
    case 'ADD_STROKE': {
      if (!canDraw(state, playerId)) return rejected(state, 'Холст заблокирован');
      if (!validStroke(action.stroke)) return rejected(state, 'Некорректный штрих');
      const drawing = state.drawings[playerId] ?? [];
      if (drawing.some((stroke) => stroke.id === action.stroke.id)) {
        return rejected(state, 'Штрих уже добавлен');
      }
      return accepted(state, {
        drawings: {
          ...state.drawings,
          [playerId]: [...drawing, action.stroke],
        },
      });
    }
    case 'UNDO_STROKE': {
      if (!canDraw(state, playerId)) return rejected(state, 'Холст заблокирован');
      const drawing = state.drawings[playerId] ?? [];
      if (!drawing.length) return rejected(state, 'На холсте пока нет штрихов');
      return accepted(state, {
        drawings: { ...state.drawings, [playerId]: drawing.slice(0, -1) },
      });
    }
    case 'CLEAR_DRAWING': {
      if (!canDraw(state, playerId)) return rejected(state, 'Холст заблокирован');
      return accepted(state, {
        drawings: { ...state.drawings, [playerId]: [] },
      });
    }
    case 'FINISH_DRAWING': {
      if (!canDraw(state, playerId)) {
        return rejected(state, 'Рисунок уже завершён или холст заблокирован');
      }
      const finishOrder = [...state.finishOrder, playerId];
      const isThreePlayers = state.players.length === 3;
      const chipHolderId = isThreePlayers
        ? null
        : (state.chipHolderId ?? (finishOrder.length === 1 ? playerId : null));
      const diceHolderId =
        state.diceHolderId ??
        (finishOrder.length === (isThreePlayers ? 1 : 2) ? playerId : null);
      return accepted(state, { finishOrder, chipHolderId, diceHolderId });
    }
    case 'ROLL_DICE': {
      if (state.phase !== 'drawing' || playerId !== state.diceHolderId) {
        return rejected(state, 'Сейчас кубик бросает другой художник');
      }
      const faceIndex = Math.min(5, Math.max(0, Math.floor(random() * 6)));
      const diceValue =
        faceIndex === 5 ? ('stop' as const) : ((faceIndex + 1) as 1 | 2 | 3 | 4 | 5);
      if (diceValue !== 'stop') {
        return accepted(state, { diceValue, diceRolls: state.diceRolls + 1 });
      }
      const firstArtistId = state.chipHolderId ?? state.diceHolderId;
      if (!firstArtistId) return rejected(state, 'Первый рисунок ещё не определён');
      return accepted(state, {
        diceValue,
        diceRolls: state.diceRolls + 1,
        phase: 'guessing',
        revealedArtistIds: [firstArtistId],
        guessAttempt: 1,
      });
    }
    case 'SUBMIT_GUESS': {
      const text = action.text.trim().slice(0, 160);
      if (
        state.phase !== 'guessing' ||
        playerId !== state.guesserId ||
        state.currentGuess !== null
      ) {
        return rejected(state, 'Сейчас нельзя отправить догадку');
      }
      if (state.guessAttempt < 1 || state.guessAttempt > maxGuesses(state)) {
        return rejected(state, 'Попытки закончились');
      }
      if (!text) return rejected(state, 'Введите догадку');
      return accepted(state, { currentGuess: text });
    }
    case 'JUDGE_GUESS': {
      if (
        state.phase !== 'guessing' ||
        playerId !== state.verifierId ||
        state.currentGuess === null
      ) {
        return rejected(state, 'Сейчас нет догадки для проверки');
      }
      const stageArtistIds = currentStageArtistIds(state);
      const guesses = [
        ...state.guesses,
        {
          attempt: state.guessAttempt,
          text: state.currentGuess,
          correct: action.correct,
          revealedArtistIds: stageArtistIds,
        },
      ];
      if (action.correct) {
        return finishWithResult(state, true, stageArtistIds, guesses);
      }
      if (state.guessAttempt >= maxGuesses(state)) {
        return finishWithResult(state, false, [], guesses);
      }
      const remaining = artistIds(state).filter(
        (id) => !state.revealedArtistIds.includes(id),
      );
      const revealRemaining = state.players.length === 3 || state.guessAttempt === 2;
      const nextRevealed = revealRemaining
        ? remaining
        : [state.diceHolderId].filter((id): id is string => Boolean(id));
      return accepted(state, {
        currentGuess: null,
        guesses,
        guessAttempt: state.guessAttempt + 1,
        revealedArtistIds: [...state.revealedArtistIds, ...nextRevealed],
      });
    }
    case 'RESTART_ROUND': {
      if (!['choosing', 'drawing', 'guessing'].includes(state.phase)) {
        return rejected(state, 'Этот раунд уже завершён');
      }
      const currentCard = state.deck[0];
      if (!currentCard) {
        return rejected(state, 'Это последняя карточка — новой в колоде нет');
      }
      return {
        state: beginRound(state, state.guesserId, state.deck.slice(1), currentCard),
        error: null,
      };
    }
    case 'NEXT_ROUND': {
      if (state.phase !== 'roundEnd') return rejected(state, 'Раунд ещё не завершён');
      if (!state.deck.length) {
        const highest = Math.max(...Object.values(state.scores));
        return accepted(state, {
          phase: 'gameOver',
          winnerIds: state.players
            .filter((player) => (state.scores[player.id] ?? 0) === highest)
            .map((player) => player.id),
        });
      }
      const currentCard = state.deck[0];
      if (!currentCard) return rejected(state, 'Колода закончилась');
      return {
        state: beginRound(
          state,
          nextPlayerId(state, state.guesserId),
          state.deck.slice(1),
          currentCard,
        ),
        error: null,
      };
    }
    case 'NEW_GAME': {
      if (state.phase !== 'gameOver') return rejected(state, 'Партия ещё идёт');
      return beginParty(state, state.initialGuesserId, state.childMode, random);
    }
  }
}

export function createViewForPlayer(state: GameState, playerId: string): GameView {
  const isGuesser = playerId === state.guesserId;
  const revealToAll = state.phase === 'roundEnd' || state.phase === 'gameOver';
  const canSeeWord = revealToAll || (!isGuesser && state.phase !== 'lobby');
  const { deck, ...publicState } = state;
  const visibleDrawingIds = revealToAll
    ? artistIds(state)
    : state.phase === 'guessing'
      ? state.revealedArtistIds
      : [playerId];
  const drawings = Object.fromEntries(
    visibleDrawingIds.map((id) => [id, state.drawings[id] ?? []]),
  );
  return {
    ...publicState,
    drawings,
    deckCount: deck.length,
    currentCard: canSeeWord ? state.currentCard : null,
    secretWord: canSeeWord ? state.secretWord : null,
    childSkippedNumbers:
      state.childMode && state.phase === 'choosing' && state.currentCard
        ? [state.currentCard.starredIndex + 1]
        : [],
  };
}

export function addLobbyPlayer(state: GameState, player: Player): ActionResult {
  if (state.phase !== 'lobby') return rejected(state, 'Партия уже началась');
  if (state.players.some((entry) => entry.id === player.id)) {
    return accepted(state, {
      players: state.players.map((entry) =>
        entry.id === player.id ? { ...player, connected: true } : entry,
      ),
    });
  }
  return accepted(state, {
    players: [...state.players, player],
    scores: { ...state.scores, [player.id]: 0 },
  });
}

export function removeLobbyPlayer(state: GameState, playerId: string): GameState {
  if (state.phase === 'lobby') {
    const players = state.players.filter((player) => player.id !== playerId);
    const scores = { ...state.scores };
    delete scores[playerId];
    return {
      ...state,
      players,
      scores,
      initialGuesserId:
        state.initialGuesserId === playerId
          ? (players[0]?.id ?? '')
          : state.initialGuesserId,
      revision: state.revision + 1,
    };
  }
  return {
    ...state,
    players: state.players.map((player) =>
      player.id === playerId ? { ...player, connected: false } : player,
    ),
    revision: state.revision + 1,
  };
}

export function normalizeGuess(value: string): string {
  return value
    .toLocaleLowerCase('ru-RU')
    .replaceAll('ё', 'е')
    .replace(/[^а-яa-z\s-]/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isLikelyMatch(guess: string, word: string): boolean {
  const normalizedGuess = normalizeGuess(guess);
  const normalizedWord = normalizeGuess(word);
  if (!normalizedGuess || !normalizedWord) return false;
  if (
    normalizedWord.includes(normalizedGuess) ||
    normalizedGuess.includes(normalizedWord)
  ) {
    return true;
  }

  const guessTokens = normalizedGuess.split(' ');
  const wordTokens = normalizedWord.split(/[\s/-]+/);
  return guessTokens.some((guessToken) =>
    wordTokens.some((wordToken) => {
      const length = Math.min(guessToken.length, wordToken.length);
      if (length < 4) return guessToken === wordToken;
      const rootLength = Math.max(4, Math.floor(length * 0.65));
      return guessToken.slice(0, rootLength) === wordToken.slice(0, rootLength);
    }),
  );
}

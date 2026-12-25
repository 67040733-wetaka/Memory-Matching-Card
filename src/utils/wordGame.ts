import { MaskedSlot, RoundState, RoundStatus, SessionRecord, WordEntry } from '../types/game';

export const GAME_CONSTANTS = {
  SESSION_LENGTH: 10,
  INITIAL_SCORE: 100,
  INITIAL_HINTS: 3,
  CORRECT_POINTS: 10,
  WRONG_PENALTY: -2,
  HINT_PENALTY: -1,
} as const;

const HISTORY_STORAGE_KEY = 'gwc_session_history_v1';

export function isAsciiLetter(char: string): boolean {
  return /^[a-zA-Z]$/.test(char);
}

/**
 * Randomly selects `count` unique entries using Fisher-Yates shuffle.
 */
export function pickSessionWords(pool: WordEntry[], count: number = GAME_CONSTANTS.SESSION_LENGTH): WordEntry[] {
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy.slice(0, Math.min(count, copy.length));
}

/**
 * Computes initial revealed letter indices matching the exact prompt specification:
 * - Short words (<= 5 alphabetic letters): show 2 hinted letters (e.g. A _ K for ASK).
 *   Edge case: 2-letter words show 1 letter so at least 1 blank remains.
 * - Long words (> 5 alphabetic letters): show 3 hinted letters (e.g. A N _ _ _ R for ANSWER).
 * Non-letter characters like '-' in 'X-ray' are always visible and excluded from the hint count.
 */
export function getInitialRevealedIndices(word: string): number[] {
  const letterIndices: number[] = [];
  for (let i = 0; i < word.length; i += 1) {
    if (isAsciiLetter(word[i])) {
      letterIndices.push(i);
    }
  }

  const len = letterIndices.length;
  if (len <= 1) {
    return [];
  }
  if (len === 2) {
    return [letterIndices[0]];
  }
  if (len <= 5) {
    // 2 hinted letters: first and last (e.g. A _ K, B _ _ K, C _ _ _ Y)
    return [letterIndices[0], letterIndices[len - 1]];
  }
  // > 5 letters: 3 hinted letters: first, second, and last (e.g. A N _ _ _ R)
  return [letterIndices[0], letterIndices[1], letterIndices[len - 1]];
}

/**
 * Returns the leftmost unrevealed alphabetic letter index, or null if none remain.
 */
export function getNextHiddenIndex(word: string, revealedIndices: number[]): number | null {
  const revealedSet = new Set(revealedIndices);
  for (let i = 0; i < word.length; i += 1) {
    if (isAsciiLetter(word[i]) && !revealedSet.has(i)) {
      return i;
    }
  }
  return null;
}

export function getAllLetterIndices(word: string): number[] {
  const indices: number[] = [];
  for (let i = 0; i < word.length; i += 1) {
    if (isAsciiLetter(word[i])) {
      indices.push(i);
    }
  }
  return indices;
}

export function buildMaskedSlots(
  word: string,
  revealedIndices: number[],
  solveAll: boolean = false
): MaskedSlot[] {
  const initialSet = new Set(getInitialRevealedIndices(word));
  const revealedSet = new Set(revealedIndices);

  return Array.from(word).map((char, index) => {
    const isLetter = isAsciiLetter(char);
    const isInitialHint = isLetter && initialSet.has(index);
    const isRevealed = !isLetter || solveAll || revealedSet.has(index);
    const isUnveiledHint = isLetter && !isInitialHint && revealedSet.has(index) && !solveAll;

    return {
      char: char.toUpperCase(),
      index,
      isLetter,
      isRevealed,
      isInitialHint,
      isUnveiledHint,
    };
  });
}

export function formatPlainMask(word: string, revealedIndices: number[]): string {
  const revealedSet = new Set(revealedIndices);
  return Array.from(word)
    .map((char, index) => {
      if (!isAsciiLetter(char)) return char;
      return revealedSet.has(index) ? char.toUpperCase() : '_';
    })
    .join(' ');
}

function normalizeForComparison(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z]/g, '');
}

export function isGuessCorrect(guess: string, targetWord: string): boolean {
  const normalizedGuess = normalizeForComparison(guess);
  const normalizedTarget = normalizeForComparison(targetWord);
  if (!normalizedGuess || !normalizedTarget) return false;
  return normalizedGuess === normalizedTarget;
}

export function createInitialRounds(entries: WordEntry[]): RoundState[] {
  return entries.map((entry, idx) => ({
    roundNumber: idx + 1,
    entry,
    revealedIndices: getInitialRevealedIndices(entry.word),
    userInput: '',
    attempts: 0,
    wrongGuesses: [],
    hintsUsed: 0,
    pointDelta: 0,
    status: RoundStatus.Playing,
    definition: null,
    definitionLoading: false,
    definitionError: null,
    illustration: null,
    illustrationLoading: false,
    illustrationError: null,
  }));
}

export function loadSessionHistory(): SessionRecord[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as SessionRecord[];
  } catch {
    return [];
  }
}

export function saveSessionRecord(record: SessionRecord): SessionRecord[] {
  try {
    const existing = loadSessionHistory();
    const updated = [record, ...existing].slice(0, 25);
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [record];
  }
}

export function clearSessionHistory(): void {
  try {
    window.localStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export enum GameView {
  Play = 'play',
  Rules = 'rules',
  Vocabulary = 'vocabulary',
  History = 'history',
}

export enum RoundStatus {
  Playing = 'playing',
  Solved = 'solved',
}

export enum SessionStatus {
  Active = 'active',
  Complete = 'complete',
}

export interface WordEntry {
  word: string;
  thaiTranslation: string;
  letterGroup: string;
  note?: string;
}

export interface WordDefinition {
  word: string;
  definitionEn: string;
  definitionTh: string;
  partOfSpeech: string;
  exampleSentence: string;
  exampleBlanked: string;
}

export type VectorShape =
  | {
      kind: 'rect';
      x: number;
      y: number;
      width: number;
      height: number;
      rx?: number;
      fill?: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
      rotate?: number;
    }
  | {
      kind: 'circle';
      cx: number;
      cy: number;
      r: number;
      fill?: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
    }
  | {
      kind: 'ellipse';
      cx: number;
      cy: number;
      rx: number;
      ry: number;
      fill?: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
      rotate?: number;
    }
  | {
      kind: 'line';
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      stroke: string;
      strokeWidth?: number;
      opacity?: number;
    }
  | {
      kind: 'polygon';
      points: string;
      fill?: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
    }
  | {
      kind: 'path';
      d: string;
      fill?: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
      rotate?: number;
    };

export interface VectorIllustration {
  title: string;
  caption: string;
  background: string;
  accentBackground?: string;
  shapes: VectorShape[];
}

export interface RoundState {
  roundNumber: number; // 1 to 10
  entry: WordEntry;
  revealedIndices: number[]; // indices into entry.word
  userInput: string;
  attempts: number;
  wrongGuesses: string[];
  hintsUsed: number;
  pointDelta: number; // net change during this round
  status: RoundStatus;
  definition: WordDefinition | null;
  definitionLoading: boolean;
  definitionError: string | null;
  illustration: VectorIllustration | null;
  illustrationLoading: boolean;
  illustrationError: string | null;
}

export interface CompletedRoundSummary {
  word: string;
  thaiTranslation: string;
  attempts: number;
  wrongCount: number;
  hintsUsed: number;
  pointDelta: number;
}

export interface SessionRecord {
  id: string;
  completedAt: string;
  finalScore: number;
  hintsUsed: number;
  hintsRemaining: number;
  totalWrongAttempts: number;
  perfectWords: number;
  rounds: CompletedRoundSummary[];
}

export interface MaskedSlot {
  char: string;
  index: number;
  isLetter: boolean;
  isRevealed: boolean;
  isInitialHint: boolean;
  isUnveiledHint: boolean;
}

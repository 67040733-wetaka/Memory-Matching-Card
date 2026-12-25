import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  RefreshCw,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { VOCABULARY_BANK } from './data/vocabulary';
import {
  CompletedRoundSummary,
  GameView,
  RoundState,
  RoundStatus,
  SessionRecord,
  SessionStatus,
  VectorIllustration,
  WordDefinition,
} from './types/game';
import {
  GAME_CONSTANTS,
  buildMaskedSlots,
  clearSessionHistory,
  createInitialRounds,
  getAllLetterIndices,
  getNextHiddenIndex,
  isGuessCorrect,
  loadSessionHistory,
  pickSessionWords,
  saveSessionRecord,
} from './utils/wordGame';
import { soundEffects } from './utils/audio';
import { GameHeader } from './components/GameHeader';
import { WordTiles } from './components/WordTiles';
import { VectorArtwork } from './components/VectorArtwork';
import { SessionSummaryView } from './components/SessionSummaryView';
import { RulesView } from './components/RulesView';
import { VocabularyView } from './components/VocabularyView';
import { HistoryView } from './components/HistoryView';

function createFreshSession() {
  const entries = pickSessionWords(VOCABULARY_BANK, GAME_CONSTANTS.SESSION_LENGTH);
  return createInitialRounds(entries);
}

export default function App() {
  const [activeView, setActiveView] = useState<GameView>(GameView.Play);
  const [sessionId, setSessionId] = useState<number>(1);
  const [rounds, setRounds] = useState<RoundState[]>(() => createFreshSession());
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [score, setScore] = useState<number>(GAME_CONSTANTS.INITIAL_SCORE);
  const [hintsLeft, setHintsLeft] = useState<number>(GAME_CONSTANTS.INITIAL_HINTS);
  const [sessionStatus, setSessionStatus] = useState<SessionStatus>(SessionStatus.Active);
  const [history, setHistory] = useState<SessionRecord[]>(() =>
    typeof window !== 'undefined' ? loadSessionHistory() : []
  );

  const [muted, setMuted] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{
    kind: 'error' | 'hint' | 'success';
    text: string;
  } | null>(null);
  const [shakeKey, setShakeKey] = useState<number>(0);
  const [lastUnveiledIndex, setLastUnveiledIndex] = useState<number | null>(null);

  const guessInputRef = useRef<HTMLInputElement>(null);
  const sessionIdRef = useRef<number>(sessionId);
  sessionIdRef.current = sessionId;

  const currentRound = rounds[currentIndex];
  const isSolved = currentRound?.status === RoundStatus.Solved;

  const updateRoundAt = useCallback(
    (targetSessionId: number, idx: number, updater: (prev: RoundState) => RoundState) => {
      if (sessionIdRef.current !== targetSessionId) return;
      setRounds((prev) =>
        prev.map((round, i) => (i === idx ? updater(round) : round))
      );
    },
    []
  );

  const fetchDefinition = useCallback(
    async (targetSessionId: number, idx: number, roundEntry: RoundState['entry']) => {
      updateRoundAt(targetSessionId, idx, (prev) => ({
        ...prev,
        definitionLoading: true,
        definitionError: null,
      }));

      try {
        const res = await fetch('/api/definitions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            word: roundEntry.word,
            thaiTranslation: roundEntry.thaiTranslation,
            note: roundEntry.note,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || 'Could not load definition.');
        }

        updateRoundAt(targetSessionId, idx, (prev) => ({
          ...prev,
          definition: data as WordDefinition,
          definitionLoading: false,
          definitionError: null,
        }));
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to reach definition service.';
        updateRoundAt(targetSessionId, idx, (prev) => ({
          ...prev,
          definitionLoading: false,
          definitionError: message,
        }));
      }
    },
    [updateRoundAt]
  );

  const fetchIllustration = useCallback(
    async (
      targetSessionId: number,
      idx: number,
      roundEntry: RoundState['entry'],
      definitionEn?: string
    ) => {
      updateRoundAt(targetSessionId, idx, (prev) => ({
        ...prev,
        illustrationLoading: true,
        illustrationError: null,
      }));

      try {
        const res = await fetch('/api/illustrate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            word: roundEntry.word,
            thaiTranslation: roundEntry.thaiTranslation,
            definitionEn,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || 'Could not generate illustration.');
        }

        updateRoundAt(targetSessionId, idx, (prev) => ({
          ...prev,
          illustration: data as VectorIllustration,
          illustrationLoading: false,
          illustrationError: null,
        }));
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to generate illustration.';
        updateRoundAt(targetSessionId, idx, (prev) => ({
          ...prev,
          illustrationLoading: false,
          illustrationError: message,
        }));
      }
    },
    [updateRoundAt]
  );

  // Load current round definition immediately and silently prefetch next round
  useEffect(() => {
    if (sessionStatus !== SessionStatus.Active) return;
    const round = rounds[currentIndex];
    if (
      round &&
      !round.definition &&
      !round.definitionLoading &&
      !round.definitionError
    ) {
      fetchDefinition(sessionId, currentIndex, round.entry);
    }

    const nextIdx = currentIndex + 1;
    const nextRound = rounds[nextIdx];
    if (
      nextRound &&
      !nextRound.definition &&
      !nextRound.definitionLoading &&
      !nextRound.definitionError
    ) {
      fetchDefinition(sessionId, nextIdx, nextRound.entry);
    }
  }, [currentIndex, sessionId, sessionStatus, rounds, fetchDefinition]);

  // Autofocus input when switching rounds or returning to play
  useEffect(() => {
    if (
      activeView === GameView.Play &&
      sessionStatus === SessionStatus.Active &&
      currentRound?.status === RoundStatus.Playing
    ) {
      const timer = window.setTimeout(() => {
        guessInputRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [activeView, sessionStatus, currentIndex, currentRound?.status]);

  const handleStartNewSession = useCallback(() => {
    const freshRounds = createFreshSession();
    setSessionId((prev) => prev + 1);
    setRounds(freshRounds);
    setCurrentIndex(0);
    setScore(GAME_CONSTANTS.INITIAL_SCORE);
    setHintsLeft(GAME_CONSTANTS.INITIAL_HINTS);
    setSessionStatus(SessionStatus.Active);
    setFeedback(null);
    setShakeKey(0);
    setLastUnveiledIndex(null);
    setActiveView(GameView.Play);
  }, []);

  const handleUseHint = useCallback(() => {
    if (!currentRound || currentRound.status !== RoundStatus.Playing) return;
    if (hintsLeft <= 0) return;

    const nextHidden = getNextHiddenIndex(
      currentRound.entry.word,
      currentRound.revealedIndices
    );
    if (nextHidden === null) return;

    soundEffects.hint(muted);
    const revealedChar = currentRound.entry.word[nextHidden].toUpperCase();

    setHintsLeft((prev) => prev - 1);
    setScore((prev) => prev + GAME_CONSTANTS.HINT_PENALTY);
    setLastUnveiledIndex(nextHidden);
    setFeedback({
      kind: 'hint',
      text: `Unveiled "${revealedChar}" (${GAME_CONSTANTS.HINT_PENALTY} point).`,
    });

    updateRoundAt(sessionId, currentIndex, (prev) => ({
      ...prev,
      revealedIndices: [...prev.revealedIndices, nextHidden],
      hintsUsed: prev.hintsUsed + 1,
      pointDelta: prev.pointDelta + GAME_CONSTANTS.HINT_PENALTY,
    }));

    guessInputRef.current?.focus();
  }, [currentRound, hintsLeft, muted, sessionId, currentIndex, updateRoundAt]);

  const handleSubmitGuess = useCallback(
    (e: FormEvent) => {
      e.preventDefault();
      if (!currentRound || currentRound.status !== RoundStatus.Playing) return;

      const trimmedGuess = currentRound.userInput.trim();
      if (!trimmedGuess) {
        setFeedback({ kind: 'error', text: 'Enter your English word guess first.' });
        guessInputRef.current?.focus();
        return;
      }

      if (isGuessCorrect(trimmedGuess, currentRound.entry.word)) {
        soundEffects.correct(muted);
        setScore((prev) => prev + GAME_CONSTANTS.CORRECT_POINTS);
        setLastUnveiledIndex(null);
        setFeedback({
          kind: 'success',
          text: `Correct! +${GAME_CONSTANTS.CORRECT_POINTS} points.`,
        });

        const allIndices = getAllLetterIndices(currentRound.entry.word);
        updateRoundAt(sessionId, currentIndex, (prev) => ({
          ...prev,
          revealedIndices: allIndices,
          attempts: prev.attempts + 1,
          pointDelta: prev.pointDelta + GAME_CONSTANTS.CORRECT_POINTS,
          status: RoundStatus.Solved,
        }));

        // Generate illustration ONLY after answering correctly!
        fetchIllustration(
          sessionId,
          currentIndex,
          currentRound.entry,
          currentRound.definition?.definitionEn
        );
      } else {
        soundEffects.wrong(muted);
        setScore((prev) => prev + GAME_CONSTANTS.WRONG_PENALTY);
        setShakeKey((prev) => prev + 1);
        setFeedback({
          kind: 'error',
          text: `"${trimmedGuess}" is not correct (${GAME_CONSTANTS.WRONG_PENALTY} points). Try again or use a hint.`,
        });

        updateRoundAt(sessionId, currentIndex, (prev) => ({
          ...prev,
          userInput: '',
          attempts: prev.attempts + 1,
          wrongGuesses: [...prev.wrongGuesses, trimmedGuess],
          pointDelta: prev.pointDelta + GAME_CONSTANTS.WRONG_PENALTY,
        }));

        guessInputRef.current?.focus();
      }
    },
    [currentRound, muted, sessionId, currentIndex, updateRoundAt, fetchIllustration]
  );

  const handleNextRound = useCallback(() => {
    setFeedback(null);
    setLastUnveiledIndex(null);
    setShakeKey(0);

    if (currentIndex + 1 < GAME_CONSTANTS.SESSION_LENGTH) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      soundEffects.finish(muted);
      const summaries: CompletedRoundSummary[] = rounds.map((r) => ({
        word: r.entry.word,
        thaiTranslation: r.entry.thaiTranslation,
        attempts: r.attempts,
        wrongCount: r.wrongGuesses.length,
        hintsUsed: r.hintsUsed,
        pointDelta: r.pointDelta,
      }));
      const totalHintsUsed = GAME_CONSTANTS.INITIAL_HINTS - hintsLeft;
      const totalWrong = summaries.reduce((acc, s) => acc + s.wrongCount, 0);
      const perfectWords = summaries.filter(
        (s) => s.wrongCount === 0 && s.hintsUsed === 0
      ).length;

      const record: SessionRecord = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        completedAt: new Date().toISOString(),
        finalScore: score,
        hintsUsed: totalHintsUsed,
        hintsRemaining: hintsLeft,
        totalWrongAttempts: totalWrong,
        perfectWords,
        rounds: summaries,
      };
      const updatedHistory = saveSessionRecord(record);
      setHistory(updatedHistory);
      setSessionStatus(SessionStatus.Complete);
    }
  }, [currentIndex, rounds, hintsLeft, score, muted]);

  // Allow Enter key to advance when the current round is solved
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === 'Enter' &&
        activeView === GameView.Play &&
        sessionStatus === SessionStatus.Active &&
        currentRound?.status === RoundStatus.Solved
      ) {
        const tag = (event.target as HTMLElement | null)?.tagName;
        if (tag !== 'BUTTON') {
          event.preventDefault();
          handleNextRound();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeView, sessionStatus, currentRound?.status, handleNextRound]);

  const maskedSlots = useMemo(() => {
    if (!currentRound) return [];
    return buildMaskedSlots(
      currentRound.entry.word,
      currentRound.revealedIndices,
      currentRound.status === RoundStatus.Solved
    );
  }, [currentRound]);

  const nextHiddenLetterAvailable = useMemo(() => {
    if (!currentRound || currentRound.status !== RoundStatus.Playing) return false;
    return (
      getNextHiddenIndex(currentRound.entry.word, currentRound.revealedIndices) !==
      null
    );
  }, [currentRound]);

  const lockedWords = useMemo(() => {
    if (sessionStatus !== SessionStatus.Active) return new Set<string>();
    const set = new Set<string>();
    rounds.forEach((r) => {
      if (r.status !== RoundStatus.Solved) {
        set.add(r.entry.word.toLowerCase());
      }
    });
    return set;
  }, [rounds, sessionStatus]);

  const completedSummaries: CompletedRoundSummary[] = useMemo(
    () =>
      rounds.map((r) => ({
        word: r.entry.word,
        thaiTranslation: r.entry.thaiTranslation,
        attempts: r.attempts,
        wrongCount: r.wrongGuesses.length,
        hintsUsed: r.hintsUsed,
        pointDelta: r.pointDelta,
      })),
    [rounds]
  );

  const bestScore = useMemo(() => {
    const histBest = history.reduce((max, h) => Math.max(max, h.finalScore), 0);
    return Math.max(histBest, sessionStatus === SessionStatus.Complete ? score : 0);
  }, [history, sessionStatus, score]);

  const handleClearHistory = useCallback(() => {
    clearSessionHistory();
    setHistory([]);
  }, []);

  const totalLetters = currentRound
    ? currentRound.entry.word.replace(/[^a-zA-Z]/g, '').length
    : 0;
  const initialHintsShown = totalLetters <= 2 ? 1 : totalLetters <= 5 ? 2 : 3;

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F4EF] text-[#1B1F24]">
      <GameHeader
        activeView={activeView}
        onSelectView={setActiveView}
        onNewSession={handleStartNewSession}
      />

      <main className="flex-1">
        {activeView === GameView.Rules && (
          <RulesView
            onResumePlay={() => setActiveView(GameView.Play)}
            onStartNewSession={handleStartNewSession}
          />
        )}

        {activeView === GameView.Vocabulary && (
          <VocabularyView lockedWords={lockedWords} />
        )}

        {activeView === GameView.History && (
          <HistoryView
            history={history}
            onClearHistory={handleClearHistory}
            onStartPlay={() => setActiveView(GameView.Play)}
          />
        )}

        {activeView === GameView.Play &&
          sessionStatus === SessionStatus.Complete && (
            <SessionSummaryView
              finalScore={score}
              bestScore={bestScore}
              hintsUsed={GAME_CONSTANTS.INITIAL_HINTS - hintsLeft}
              hintsRemaining={hintsLeft}
              totalWrongAttempts={completedSummaries.reduce(
                (acc, s) => acc + s.wrongCount,
                0
              )}
              rounds={completedSummaries}
              onPlayAgain={handleStartNewSession}
              onViewHistory={() => setActiveView(GameView.History)}
            />
          )}

        {activeView === GameView.Play &&
          sessionStatus === SessionStatus.Active &&
          currentRound && (
            <div className="mx-auto max-w-[1040px] px-6 py-8 sm:py-10">
              {/* Quiet, unboxed session HUD */}
              <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[#E0DBD1] pb-5">
                <div>
                  <p className="text-xs font-medium text-[#57606A]">
                    Round {currentRound.roundNumber} / {GAME_CONSTANTS.SESSION_LENGTH}
                    <span className="mx-2 text-[#CFC8BA]" aria-hidden="true">
                      ·
                    </span>
                    {totalLetters} letters
                    <span className="mx-2 text-[#CFC8BA]" aria-hidden="true">
                      ·
                    </span>
                    {initialHintsShown} initial hint{initialHintsShown === 1 ? '' : 's'}
                  </p>
                  <div
                    className="mt-2.5 flex items-center gap-1.5"
                    aria-label={`Session progress: round ${currentRound.roundNumber} of ${GAME_CONSTANTS.SESSION_LENGTH}`}
                  >
                    {rounds.map((r, idx) => (
                      <span
                        key={r.entry.word}
                        className={`h-1.5 w-6 rounded-xs transition-colors ${
                          r.status === RoundStatus.Solved
                            ? 'bg-[#166534]'
                            : idx === currentIndex
                              ? 'bg-[#2446B8]'
                              : 'bg-[#DDD7CB]'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-8">
                  <div className="text-right">
                    <p className="text-xs text-[#57606A]">Score</p>
                    <p className="font-mono text-2xl font-semibold tabular-nums leading-tight text-[#1B1F24]">
                      {score}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-[#57606A]">Hints Left</p>
                    <p className="font-mono text-2xl font-semibold tabular-nums leading-tight text-[#2446B8]">
                      {hintsLeft}
                      <span className="text-sm font-normal text-[#57606A]">
                        /{GAME_CONSTANTS.INITIAL_HINTS}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMuted((prev) => !prev)}
                    aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
                    className="flex h-10 w-10 items-center justify-center rounded-md border border-[#E0DBD1] bg-white text-[#57606A] transition-colors hover:bg-[#EEEBE4] hover:text-[#1B1F24] cursor-pointer"
                  >
                    {muted ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Primary Game Card (Single Elevation) */}
              <section className="mt-7 rounded-md border border-[#E0DBD1] bg-white p-6 sm:p-10">
                {/* Masked word letter tiles */}
                <div className="py-4 sm:py-6">
                  <WordTiles
                    slots={maskedSlots}
                    isSolved={isSolved}
                    shakeKey={shakeKey}
                    lastUnveiledIndex={lastUnveiledIndex}
                  />
                  {currentRound.entry.note && !isSolved && (
                    <p className="mt-4 text-center text-xs text-[#57606A]">
                      Clue: {currentRound.entry.note}
                    </p>
                  )}
                </div>

                {/* Bilingual Definitions (Always visible BEFORE guessing) */}
                <div className="mt-6 border-t border-[#ECE7DC] pt-7">
                  {currentRound.definitionLoading && (
                    <div className="space-y-4 py-2" aria-live="polite">
                      <div className="space-y-2">
                        <div className="h-3.5 w-36 rounded bg-[#EEEBE4]" />
                        <div className="h-5 w-4/5 rounded bg-[#EEEBE4]" />
                      </div>
                      <div className="space-y-2">
                        <div className="h-3.5 w-32 rounded bg-[#EEEBE4]" />
                        <div className="h-5 w-3/4 rounded bg-[#EEEBE4]" />
                      </div>
                    </div>
                  )}

                  {!currentRound.definitionLoading &&
                    currentRound.definitionError && (
                      <div className="rounded-md border border-[#991B1B]/25 bg-[#FDF2F2] px-4 py-4">
                        <p className="text-sm font-medium text-[#991B1B]">
                          Could not load the bilingual definition
                        </p>
                        <p className="mt-1 text-xs text-[#991B1B]/90">
                          {currentRound.definitionError}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            fetchDefinition(sessionId, currentIndex, currentRound.entry)
                          }
                          className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-[#991B1B]/30 bg-white px-3 py-1.5 text-xs font-medium text-[#991B1B] transition-colors hover:bg-[#FDF2F2] cursor-pointer"
                        >
                          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                          Retry Definition
                        </button>
                      </div>
                    )}

                  {!currentRound.definitionLoading && currentRound.definition && (
                    <div className="space-y-5">
                      <div>
                        <p className="text-xs font-medium text-[#57606A]">
                          Definition (English) · {currentRound.definition.partOfSpeech}
                        </p>
                        <p className="mt-1.5 max-w-[68ch] text-base sm:text-[17px] leading-relaxed text-[#1B1F24]">
                          {currentRound.definition.definitionEn}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-medium text-[#57606A]">
                          Definition (Thai)
                        </p>
                        <p className="mt-1.5 max-w-[68ch] text-base sm:text-[17px] leading-relaxed text-[#1B1F24]">
                          {currentRound.definition.definitionTh}
                        </p>
                      </div>

                      {!isSolved && currentRound.definition.exampleBlanked && (
                        <div className="border-t border-[#ECE7DC] pt-4">
                          <p className="text-xs text-[#57606A]">
                            Example in context:{' '}
                            <span className="italic text-[#1B1F24]">
                              &ldquo;{currentRound.definition.exampleBlanked}&rdquo;
                            </span>
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Action Zone: Active Guess Form */}
                {!isSolved && (
                  <div className="mt-8 border-t border-[#ECE7DC] pt-7">
                    <form
                      onSubmit={handleSubmitGuess}
                      className="flex flex-col gap-3 sm:flex-row"
                    >
                      <label htmlFor="gwc-guess-input" className="sr-only">
                        Enter your guess
                      </label>
                      <input
                        id="gwc-guess-input"
                        ref={guessInputRef}
                        type="text"
                        autoComplete="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        value={currentRound.userInput}
                        onChange={(e) => {
                          const value = e.target.value;
                          updateRoundAt(sessionId, currentIndex, (prev) => ({
                            ...prev,
                            userInput: value,
                          }));
                        }}
                        placeholder="Type the complete English word..."
                        className="flex-1 rounded-md border border-[#CFC8BA] bg-[#FAF9F6] px-4 py-3 font-mono text-base tracking-wide text-[#1B1F24] placeholder:font-sans placeholder:tracking-normal placeholder:text-[#8A857A] focus:border-[#2446B8] focus:bg-white focus:outline-none min-h-[48px]"
                      />

                      <div className="flex items-center gap-2.5">
                        <button
                          type="submit"
                          className="flex-1 sm:flex-none rounded-md bg-[#2446B8] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#1D3999] whitespace-nowrap shrink-0 cursor-pointer min-h-[48px]"
                        >
                          Submit Guess
                        </button>

                        <button
                          type="button"
                          onClick={handleUseHint}
                          disabled={hintsLeft <= 0 || !nextHiddenLetterAvailable}
                          className="inline-flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-md border border-[#CFC8BA] bg-white px-4 py-3 text-sm font-medium text-[#1B1F24] transition-colors hover:bg-[#EEEBE4] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer min-h-[48px]"
                        >
                          <Eye className="h-4 w-4 text-[#2446B8]" aria-hidden="true" />
                          Unveil a Letter
                        </button>
                      </div>
                    </form>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#57606A]">
                      <span>
                        Scoring: Correct +{GAME_CONSTANTS.CORRECT_POINTS} · Wrong{' '}
                        {GAME_CONSTANTS.WRONG_PENALTY} · Hint{' '}
                        {GAME_CONSTANTS.HINT_PENALTY}
                      </span>
                      {currentRound.wrongGuesses.length > 0 && (
                        <span>
                          Previous guesses:{' '}
                          <span className="font-mono text-[#991B1B]">
                            {currentRound.wrongGuesses.join(', ')}
                          </span>
                        </span>
                      )}
                    </div>

                    {feedback && feedback.kind !== 'success' && (
                      <div
                        role="status"
                        className={`mt-4 flex items-center gap-2 rounded-md px-3.5 py-2.5 text-sm ${
                          feedback.kind === 'error'
                            ? 'bg-[#FDF2F2] text-[#991B1B]'
                            : 'bg-[#FEF9EC] text-[#92400E]'
                        }`}
                      >
                        {feedback.kind === 'error' ? (
                          <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                        )}
                        <span>{feedback.text}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Post-Answer Reveal (ONLY rendered once solved!) */}
                {isSolved && (
                  <div className="mt-8 border-t border-[#ECE7DC] pt-8 animate-gwc-reveal">
                    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
                      <div className="lg:col-span-6">
                        <VectorArtwork
                          word={currentRound.entry.word}
                          illustration={currentRound.illustration}
                          loading={currentRound.illustrationLoading}
                          error={currentRound.illustrationError}
                          onRetry={() =>
                            fetchIllustration(
                              sessionId,
                              currentIndex,
                              currentRound.entry,
                              currentRound.definition?.definitionEn
                            )
                          }
                        />
                      </div>

                      <div className="flex flex-col justify-between lg:col-span-6">
                        <div>
                          <div className="flex items-center gap-2 text-sm font-medium text-[#166534]">
                            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>
                              Correct answer · Round points:{' '}
                              <span className="font-mono tabular-nums">
                                {currentRound.pointDelta > 0
                                  ? `+${currentRound.pointDelta}`
                                  : currentRound.pointDelta}
                              </span>
                            </span>
                          </div>

                          <h2 className="mt-4 font-display text-4xl font-semibold tracking-tight text-[#1B1F24]">
                            {currentRound.entry.word}
                          </h2>

                          <div className="mt-5 border-t border-[#ECE7DC] pt-4">
                            <p className="text-xs font-medium text-[#57606A]">
                              Thai Translation (คำแปลอย่างเป็นทางการ)
                            </p>
                            <p className="mt-1 text-xl font-medium text-[#1B1F24]">
                              {currentRound.entry.thaiTranslation}
                            </p>
                          </div>

                          {currentRound.definition?.exampleSentence && (
                            <div className="mt-5 border-t border-[#ECE7DC] pt-4">
                              <p className="text-xs font-medium text-[#57606A]">
                                Example Sentence
                              </p>
                              <p className="mt-1 text-[15px] italic leading-relaxed text-[#1B1F24]">
                                &ldquo;{currentRound.definition.exampleSentence}&rdquo;
                              </p>
                            </div>
                          )}
                        </div>

                        <div className="mt-8">
                          <button
                            type="button"
                            onClick={handleNextRound}
                            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-md bg-[#2446B8] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#1D3999] whitespace-nowrap shrink-0 cursor-pointer min-h-[46px]"
                          >
                            {currentIndex + 1 < GAME_CONSTANTS.SESSION_LENGTH
                              ? `Next Word (${currentIndex + 2}/${GAME_CONSTANTS.SESSION_LENGTH})`
                              : 'View Session Summary'}
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </section>
            </div>
          )}
      </main>

      <footer className="mt-auto border-t border-[#E0DBD1] py-5">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-4 px-6 text-xs text-[#57606A]">
          <span>The Gemini Word Challenge (GWC)</span>
          <span>
            {VOCABULARY_BANK.length} words · 10-word randomized sessions · Bilingual definitions
          </span>
        </div>
      </footer>
    </div>
  );
}

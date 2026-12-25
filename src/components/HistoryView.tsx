import { useState } from 'react';
import { ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import { SessionRecord } from '../types/game';

interface HistoryViewProps {
  history: SessionRecord[];
  onClearHistory: () => void;
  onStartPlay: () => void;
}

export function HistoryView({ history, onClearHistory, onStartPlay }: HistoryViewProps) {
  const [expandedId, setExpandedId] = useState<string | null>(history[0]?.id ?? null);

  const bestScore = history.reduce((max, item) => Math.max(max, item.finalScore), 0);
  const averageScore =
    history.length > 0
      ? Math.round(history.reduce((sum, item) => sum + item.finalScore, 0) / history.length)
      : 0;

  return (
    <div className="mx-auto max-w-[1040px] px-6 py-10">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E0DBD1] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-[#57606A]">
            Saved Locally · {history.length} Completed Session{history.length === 1 ? '' : 's'}
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-semibold tracking-tight text-[#1B1F24]">
            Session History
          </h1>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 self-start rounded-md border border-[#CFC8BA] bg-white px-3.5 py-2 text-xs font-medium text-[#57606A] transition-colors hover:bg-[#FDF2F2] hover:text-[#991B1B] hover:border-[#991B1B]/30 cursor-pointer min-h-[38px] sm:self-auto"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear History
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="mt-10 rounded-md border border-[#E0DBD1] bg-white px-6 py-14 text-center">
          <h2 className="font-display text-xl font-semibold text-[#1B1F24]">
            No completed sessions yet
          </h2>
          <p className="mt-2 text-sm text-[#57606A]">
            Finish all 10 rounds in a session to record your score, accuracy, and word breakdown here.
          </p>
          <button
            type="button"
            onClick={onStartPlay}
            className="mt-6 rounded-md bg-[#2446B8] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1D3999] cursor-pointer min-h-[42px]"
          >
            Continue Playing
          </button>
        </div>
      ) : (
        <>
          <dl className="mt-6 grid grid-cols-3 gap-6 border-b border-[#E0DBD1] pb-6">
            <div>
              <dt className="text-xs text-[#57606A]">Sessions Completed</dt>
              <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#1B1F24]">
                {history.length}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#57606A]">Personal Best</dt>
              <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#166534]">
                {bestScore}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#57606A]">Average Score</dt>
              <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#1B1F24]">
                {averageScore}
              </dd>
            </div>
          </dl>

          <div className="mt-6 space-y-3">
            {history.map((session) => {
              const isOpen = expandedId === session.id;
              const formattedDate = new Date(session.completedAt).toLocaleString(undefined, {
                dateStyle: 'medium',
                timeStyle: 'short',
              });

              return (
                <div
                  key={session.id}
                  className="overflow-hidden rounded-md border border-[#E0DBD1] bg-white"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : session.id)}
                    aria-expanded={isOpen}
                    className="flex w-full flex-wrap items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#FAF9F6] cursor-pointer"
                  >
                    <div>
                      <p className="font-mono text-lg font-semibold tabular-nums text-[#1B1F24]">
                        {session.finalScore} pts
                      </p>
                      <p className="mt-0.5 text-xs text-[#57606A]">{formattedDate}</p>
                    </div>

                    <div className="flex items-center gap-6 text-xs text-[#57606A] tabular-nums">
                      <span>Clean: {session.perfectWords}/10</span>
                      <span>Wrong: {session.totalWrongAttempts}</span>
                      <span>Hints: {session.hintsUsed}/3</span>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 text-[#57606A]" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-[#57606A]" aria-hidden="true" />
                      )}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t border-[#ECE7DC] bg-[#FAF9F6] px-5 py-4">
                      <div className="grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2">
                        {session.rounds.map((r, idx) => (
                          <div
                            key={`${session.id}-${r.word}-${idx}`}
                            className="flex items-baseline justify-between gap-3 border-b border-[#E7E2D8] py-1.5 text-sm last:border-b-0"
                          >
                            <div className="min-w-0 truncate">
                              <span className="font-mono text-xs tabular-nums text-[#57606A]">
                                {idx + 1}.{' '}
                              </span>
                              <span className="font-semibold text-[#1B1F24]">{r.word}</span>
                              <span className="ml-2 text-xs text-[#57606A]">
                                {r.thaiTranslation}
                              </span>
                            </div>
                            <span
                              className={`shrink-0 font-mono text-xs font-semibold tabular-nums ${
                                r.pointDelta >= 10
                                  ? 'text-[#166534]'
                                  : r.pointDelta >= 0
                                    ? 'text-[#1B1F24]'
                                    : 'text-[#991B1B]'
                              }`}
                            >
                              {r.pointDelta > 0 ? `+${r.pointDelta}` : r.pointDelta}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

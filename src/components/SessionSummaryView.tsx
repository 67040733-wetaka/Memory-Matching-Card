import { CompletedRoundSummary } from '../types/game';
import { GAME_CONSTANTS } from '../utils/wordGame';

interface SessionSummaryViewProps {
  finalScore: number;
  bestScore: number;
  hintsUsed: number;
  hintsRemaining: number;
  totalWrongAttempts: number;
  rounds: CompletedRoundSummary[];
  onPlayAgain: () => void;
  onViewHistory: () => void;
}

export function SessionSummaryView({
  finalScore,
  bestScore,
  hintsUsed,
  hintsRemaining,
  totalWrongAttempts,
  rounds,
  onPlayAgain,
  onViewHistory,
}: SessionSummaryViewProps) {
  const perfectCount = rounds.filter((r) => r.wrongCount === 0 && r.hintsUsed === 0).length;
  const maxPossible =
    GAME_CONSTANTS.INITIAL_SCORE +
    GAME_CONSTANTS.SESSION_LENGTH * GAME_CONSTANTS.CORRECT_POINTS;
  const isNewBest = finalScore >= bestScore && finalScore > 0;

  return (
    <div className="mx-auto max-w-[1040px] px-6 py-10 animate-gwc-reveal">
      <div className="grid grid-cols-1 items-stretch gap-8 rounded-md border border-[#E0DBD1] bg-white p-6 sm:p-10 lg:grid-cols-12">
        <div className="flex flex-col justify-between lg:col-span-8">
          <div>
            <p className="text-xs font-medium text-[#57606A]">
              Session Complete · 10 of 10 Words Solved
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#1B1F24] text-balance">
              Final Score: <span className="font-mono tabular-nums">{finalScore}</span>
              <span className="ml-2 text-lg font-normal text-[#57606A]">
                / {maxPossible}
              </span>
            </h1>
            <p className="mt-2 text-sm text-[#57606A]">
              {isNewBest
                ? 'That matches or sets your highest recorded score on this device.'
                : `Your personal best score on this device is ${bestScore} points.`}
            </p>
          </div>

          <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-[#E0DBD1] pt-6 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-[#57606A]">Clean Solves</dt>
              <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#166534]">
                {perfectCount}/10
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#57606A]">Wrong Guesses</dt>
              <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#1B1F24]">
                {totalWrongAttempts}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#57606A]">Hints Used</dt>
              <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#2446B8]">
                {hintsUsed}
                <span className="ml-1 text-sm font-normal text-[#57606A]">
                  ({hintsRemaining} left)
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#57606A]">Personal Best</dt>
              <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#1B1F24]">
                {bestScore}
              </dd>
            </div>
          </dl>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onPlayAgain}
              className="rounded-md bg-[#2446B8] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1D3999] whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
            >
              Play Again
            </button>
            <button
              type="button"
              onClick={onViewHistory}
              className="rounded-md border border-[#CFC8BA] bg-white px-5 py-2.5 text-sm font-medium text-[#1B1F24] transition-colors hover:bg-[#EEEBE4] whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
            >
              View History
            </button>
          </div>
        </div>

        <div className="lg:col-span-4">
          <div className="mx-auto aspect-square max-w-[260px] overflow-hidden rounded-md border border-[#E0DBD1] bg-[#162033] lg:max-w-none">
            <img
              src="/src/assets/images/gwc_victory_medallion_1798192953754.jpg"
              alt="Brushed brass laurel medallion representing session completion"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </div>

      <section className="mt-10" aria-label="Round by round breakdown">
        <h2 className="text-lg font-semibold text-[#1B1F24]">Round Breakdown</h2>
        <div className="mt-4 overflow-x-auto rounded-md border border-[#E0DBD1] bg-white">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E0DBD1] bg-[#FAF9F6] text-xs font-medium text-[#57606A]">
                <th className="px-4 py-3 font-medium">Round</th>
                <th className="px-4 py-3 font-medium">Word</th>
                <th className="px-4 py-3 font-medium">Official Thai Translation</th>
                <th className="px-4 py-3 text-right font-medium">Wrong</th>
                <th className="px-4 py-3 text-right font-medium">Hints</th>
                <th className="px-4 py-3 text-right font-medium">Net Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE7DC]">
              {rounds.map((round, index) => (
                <tr key={`${round.word}-${index}`} className="hover:bg-[#FAF9F6]">
                  <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#57606A]">
                    {String(index + 1).padStart(2, '0')}
                  </td>
                  <td className="px-4 py-3 font-display text-base font-semibold text-[#1B1F24]">
                    {round.word}
                  </td>
                  <td className="px-4 py-3 text-[#1B1F24]">{round.thaiTranslation}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#57606A]">
                    {round.wrongCount}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#57606A]">
                    {round.hintsUsed}
                  </td>
                  <td
                    className={`px-4 py-3 text-right font-mono font-semibold tabular-nums ${
                      round.pointDelta >= 10
                        ? 'text-[#166534]'
                        : round.pointDelta >= 0
                          ? 'text-[#1B1F24]'
                          : 'text-[#991B1B]'
                    }`}
                  >
                    {round.pointDelta > 0 ? `+${round.pointDelta}` : round.pointDelta}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

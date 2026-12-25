import { VOCABULARY_BANK } from '../data/vocabulary';
import { GAME_CONSTANTS } from '../utils/wordGame';

interface RulesViewProps {
  onResumePlay: () => void;
  onStartNewSession: () => void;
}

export function RulesView({ onResumePlay, onStartNewSession }: RulesViewProps) {
  return (
    <div className="mx-auto max-w-[1040px] px-6 py-10">
      <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
        <div className="flex flex-col justify-between lg:col-span-7">
          <div>
            <p className="text-xs font-medium text-[#57606A]">
              Game Rules · {VOCABULARY_BANK.length} Vocabulary Words
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#1B1F24] text-balance">
              How to play The Gemini Word Challenge
            </h1>
            <p className="mt-4 max-w-[62ch] text-[15px] leading-relaxed text-[#57606A]">
              Each session draws 10 random English words from the full vocabulary bank. Read both the English and Thai definitions, study the masked letters, and type your answer to reveal the official Thai translation and a freshly generated editorial illustration.
            </p>
          </div>

          <div className="mt-8 border-t border-[#E0DBD1] pt-6">
            <h2 className="text-base font-semibold text-[#1B1F24]">Scoring System</h2>
            <dl className="mt-4 grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-4">
              <div>
                <dt className="text-xs text-[#57606A]">Starting Score</dt>
                <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#1B1F24]">
                  {GAME_CONSTANTS.INITIAL_SCORE}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#57606A]">Correct Answer</dt>
                <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#166534]">
                  +{GAME_CONSTANTS.CORRECT_POINTS}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#57606A]">Wrong Guess</dt>
                <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#991B1B]">
                  {GAME_CONSTANTS.WRONG_PENALTY}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#57606A]">Unveil a Letter</dt>
                <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#2446B8]">
                  {GAME_CONSTANTS.HINT_PENALTY}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="h-full overflow-hidden rounded-md border border-[#E0DBD1] bg-[#EEEBE4]">
            <img
              src="/src/assets/images/gwc_editorial_desk_1798192952011.jpg"
              alt="Minimalist scholar desk with blank vocabulary index cards and fountain pen"
              referrerPolicy="no-referrer"
              className="h-full max-h-[360px] w-full object-cover lg:max-h-none"
            />
          </div>
        </div>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-8 border-t border-[#E0DBD1] pt-10 md:grid-cols-3">
        <div>
          <h3 className="text-sm font-semibold text-[#1B1F24]">01. Letter Hinting Rules</h3>
          <p className="mt-2 text-sm leading-relaxed text-[#57606A]">
            Short words with 5 or fewer letters reveal <strong className="font-semibold text-[#1B1F24]">2 letters</strong>. Longer words with more than 5 letters reveal <strong className="font-semibold text-[#1B1F24]">3 letters</strong>. Two-letter words reveal 1 letter so a blank always remains.
          </p>
          <div className="mt-4 space-y-2 border-t border-[#E0DBD1] pt-3 font-mono text-sm tabular-nums">
            <div className="flex items-center justify-between">
              <span className="text-[#57606A]">Short (3 letters)</span>
              <span className="font-semibold text-[#1B1F24]">A _ K</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#57606A]">Long (6 letters)</span>
              <span className="font-semibold text-[#1B1F24]">A N _ _ _ R</span>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-[#1B1F24]">02. Unveil a Letter Hint</h3>
          <p className="mt-2 text-sm leading-relaxed text-[#57606A]">
            You receive <strong className="font-semibold text-[#1B1F24]">{GAME_CONSTANTS.INITIAL_HINTS} hint uses</strong> per 10-word session. Clicking &ldquo;Unveil a Letter&rdquo; opens the next blank letter from left to right and deducts 1 point from your score.
          </p>
          <p className="mt-4 border-t border-[#E0DBD1] pt-3 text-xs text-[#57606A]">
            Unused hints carry over between rounds until the 10-word session concludes.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-[#1B1F24]">03. Post-Answer Reveal</h3>
          <p className="mt-2 text-sm leading-relaxed text-[#57606A]">
            Before you guess, both the English definition and a Thai meaning description (คำอธิบายความหมาย ไม่ใช่คำแปลตรงตัว) are displayed together. Only after answering correctly do the full word, official Thai translation, and generated vector illustration appear.
          </p>
        </div>
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onResumePlay}
          className="rounded-md bg-[#2446B8] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1D3999] cursor-pointer min-h-[42px]"
        >
          Return to Active Round
        </button>
        <button
          type="button"
          onClick={onStartNewSession}
          className="rounded-md border border-[#CFC8BA] bg-white px-5 py-2.5 text-sm font-medium text-[#1B1F24] transition-colors hover:bg-[#EEEBE4] cursor-pointer min-h-[42px]"
        >
          Start Fresh 10-Word Session
        </button>
      </div>
    </div>
  );
}

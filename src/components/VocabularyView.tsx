import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { LETTER_GROUPS, VOCABULARY_BANK } from '../data/vocabulary';

interface VocabularyViewProps {
  lockedWords: Set<string>;
}

export function VocabularyView({ lockedWords }: VocabularyViewProps) {
  const [query, setQuery] = useState('');
  const [selectedLetter, setSelectedLetter] = useState<string>('ALL');

  const filtered = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    return VOCABULARY_BANK.filter((item) => {
      if (selectedLetter !== 'ALL' && item.letterGroup !== selectedLetter) {
        return false;
      }
      if (!trimmed) return true;
      if (lockedWords.has(item.word.toLowerCase())) return false;
      return (
        item.word.toLowerCase().includes(trimmed) ||
        item.thaiTranslation.toLowerCase().includes(trimmed)
      );
    });
  }, [query, selectedLetter, lockedWords]);

  return (
    <div className="mx-auto max-w-[1160px] px-6 py-10">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E0DBD1] pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium text-[#57606A]">
            Word Bank · {VOCABULARY_BANK.length} Entries · {LETTER_GROUPS.length} Groups
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-semibold tracking-tight text-[#1B1F24]">
            Vocabulary Directory
          </h1>
          {lockedWords.size > 0 && (
            <p className="mt-1.5 text-xs text-[#57606A]">
              {lockedWords.size} unsolved word{lockedWords.size === 1 ? '' : 's'} from your active session are concealed to preserve the challenge.
            </p>
          )}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#57606A]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search English or Thai..."
            aria-label="Search vocabulary"
            className="w-full rounded-md border border-[#CFC8BA] bg-white py-2 pl-9 pr-8 text-sm text-[#1B1F24] placeholder:text-[#8A857A] focus:border-[#2446B8] focus:outline-none min-h-[40px]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#57606A] hover:text-[#1B1F24] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Letter filter segmented strip */}
      <div className="mt-5 flex flex-wrap items-center gap-1" role="tablist" aria-label="Filter by starting letter">
        <button
          type="button"
          role="tab"
          aria-selected={selectedLetter === 'ALL'}
          onClick={() => setSelectedLetter('ALL')}
          className={`rounded px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer min-h-[32px] ${
            selectedLetter === 'ALL'
              ? 'bg-[#2446B8] text-white'
              : 'text-[#57606A] hover:bg-[#EEEBE4] hover:text-[#1B1F24]'
          }`}
        >
          All
        </button>
        {LETTER_GROUPS.map((letter) => (
          <button
            key={letter}
            type="button"
            role="tab"
            aria-selected={selectedLetter === letter}
            onClick={() => setSelectedLetter(letter)}
            className={`rounded px-2.5 py-1.5 font-mono text-xs font-medium transition-colors cursor-pointer min-h-[32px] min-w-[32px] ${
              selectedLetter === letter
                ? 'bg-[#2446B8] text-white'
                : 'text-[#57606A] hover:bg-[#EEEBE4] hover:text-[#1B1F24]'
            }`}
          >
            {letter}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 rounded-md border border-[#E0DBD1] bg-white px-6 py-12 text-center">
          <p className="text-sm font-medium text-[#1B1F24]">No matching vocabulary entries</p>
          <p className="mt-1 text-xs text-[#57606A]">
            Try another keyword or reset the letter filter.
          </p>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-md border border-[#E0DBD1] bg-white">
          <table className="w-full min-w-[540px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E0DBD1] bg-[#FAF9F6] text-xs font-medium text-[#57606A]">
                <th className="px-4 py-3 font-medium">Group</th>
                <th className="px-4 py-3 font-medium">English Word</th>
                <th className="px-4 py-3 font-medium">Thai Translation</th>
                <th className="px-4 py-3 text-right font-medium">Hint Rule</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE7DC]">
              {filtered.map((entry) => {
                const isLocked = lockedWords.has(entry.word.toLowerCase());
                const letterCount = entry.word.replace(/[^a-zA-Z]/g, '').length;
                const hintCount = letterCount <= 2 ? 1 : letterCount <= 5 ? 2 : 3;

                return (
                  <tr key={entry.word} className="hover:bg-[#FAF9F6]">
                    <td className="px-4 py-2.5 font-mono text-xs text-[#57606A]">
                      {entry.letterGroup}
                    </td>
                    <td className="px-4 py-2.5 font-display text-[15px] font-semibold text-[#1B1F24]">
                      {isLocked ? (
                        <span className="font-mono text-xs font-normal text-[#8A857A]">
                          Concealed in active session
                        </span>
                      ) : (
                        <span>
                          {entry.word}
                          {entry.note && (
                            <span className="ml-2 font-sans text-xs font-normal text-[#57606A]">
                              · {entry.note}
                            </span>
                          )}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-[#1B1F24]">
                      {isLocked ? (
                        <span className="text-xs text-[#8A857A]">Hidden until answered</span>
                      ) : (
                        entry.thaiTranslation
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums text-[#57606A]">
                      {letterCount} letters · {hintCount} shown
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

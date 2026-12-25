import { MaskedSlot } from '../types/game';

interface WordTilesProps {
  slots: MaskedSlot[];
  isSolved: boolean;
  shakeKey: number;
  lastUnveiledIndex: number | null;
}

export function WordTiles({ slots, isSolved, shakeKey, lastUnveiledIndex }: WordTilesProps) {
  const isLong = slots.length >= 10;
  const isVeryLong = slots.length >= 12;

  const sizeClass = isVeryLong
    ? 'h-12 w-9 sm:h-14 sm:w-11 text-xl sm:text-2xl'
    : isLong
      ? 'h-13 w-10 sm:h-16 sm:w-12 text-2xl sm:text-[26px]'
      : 'h-14 w-11 sm:h-[68px] sm:w-14 text-2xl sm:text-[32px]';

  return (
    <div
      key={shakeKey}
      className={`flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 ${
        shakeKey > 0 ? 'animate-gwc-shake' : ''
      }`}
      role="group"
      aria-label="Target word letter tiles"
    >
      {slots.map((slot) => {
        if (!slot.isLetter) {
          return (
            <span
              key={slot.index}
              className="flex h-12 w-5 items-center justify-center font-mono text-2xl font-semibold text-[#57606A]"
              aria-hidden="true"
            >
              {slot.char}
            </span>
          );
        }

        const isRecentlyUnveiled = lastUnveiledIndex === slot.index;
        let tileClasses =
          'border-[#CFC8BA] bg-[#F6F4EF] text-[#1B1F24]';

        if (isSolved) {
          tileClasses = 'border-[#166534]/35 bg-[#EEF7F1] text-[#166534]';
        } else if (slot.isUnveiledHint) {
          tileClasses = 'border-[#2446B8]/45 bg-[#2446B8]/[0.07] text-[#2446B8]';
        } else if (slot.isInitialHint) {
          tileClasses = 'border-[#D5CFC2] bg-white text-[#1B1F24] shadow-[0_1px_0_0_rgba(27,31,36,0.06)]';
        } else {
          tileClasses = 'border-dashed border-[#B7AFA0] bg-[#FAF9F6] text-transparent';
        }

        return (
          <div
            key={slot.index}
            className={`flex select-none items-center justify-center rounded-md border font-mono font-semibold tabular-nums transition-colors duration-200 ${sizeClass} ${tileClasses} ${
              isRecentlyUnveiled || isSolved ? 'animate-gwc-pop' : ''
            }`}
            aria-label={slot.isRevealed ? `Letter ${slot.char}` : 'Hidden letter'}
          >
            {slot.isRevealed ? (
              <span>{slot.char}</span>
            ) : (
              <span className="h-[2px] w-4 rounded-full bg-[#B7AFA0]" aria-hidden="true" />
            )}
          </div>
        );
      })}
    </div>
  );
}

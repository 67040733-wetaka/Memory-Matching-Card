import { GameView } from '../types/game';

interface GameHeaderProps {
  activeView: GameView;
  onSelectView: (view: GameView) => void;
  onNewSession: () => void;
}

const NAV_ITEMS: { view: GameView; label: string }[] = [
  { view: GameView.Play, label: 'Play' },
  { view: GameView.Rules, label: 'Rules' },
  { view: GameView.Vocabulary, label: 'Vocabulary' },
  { view: GameView.History, label: 'History' },
];

export function GameHeader({ activeView, onSelectView, onNewSession }: GameHeaderProps) {
  return (
    <header className="w-full border-b border-[#E0DBD1] bg-[#F6F4EF]/95 backdrop-blur-sm sticky top-0 z-30">
      <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-8 px-6 py-4">
        <button
          type="button"
          onClick={() => onSelectView(GameView.Play)}
          className="font-display text-lg font-semibold tracking-tight text-[#1B1F24] hover:text-[#2446B8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          The Gemini Word Challenge
        </button>

        <nav className="hidden md:flex items-center gap-6" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => onSelectView(item.view)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-[#1B1F24]'
                    : 'text-[#57606A] hover:text-[#1B1F24]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#2446B8]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onNewSession}
          className="rounded-md bg-[#2446B8] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1D3999] whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
        >
          New Session
        </button>
      </div>

      {/* Compact single-row mobile nav */}
      <nav
        className="flex md:hidden items-center justify-between border-t border-[#E0DBD1] px-4"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.view;
          return (
            <button
              key={item.view}
              type="button"
              onClick={() => onSelectView(item.view)}
              className={`py-2.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer border-b-2 transition-colors ${
                isActive
                  ? 'border-[#2446B8] text-[#1B1F24]'
                  : 'border-transparent text-[#57606A]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}

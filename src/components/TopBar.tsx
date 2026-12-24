import { ViewMode } from '../types/music';

interface TopBarProps {
  activeView: ViewMode;
  onNavigate: (view: ViewMode) => void;
  onOpenAddModal: () => void;
}

const NAV_ITEMS: { id: ViewMode; label: string }[] = [
  { id: 'player', label: 'Feed' },
  { id: 'saved', label: 'Saved' },
  { id: 'history', label: 'History' },
];

export function TopBar({ activeView, onNavigate, onOpenAddModal }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-[#070708]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-10">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('player')}
          className="font-display text-xl font-bold tracking-tight text-white transition-colors hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-500 whitespace-nowrap shrink-0 cursor-pointer"
        >
          SpinReel
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary"
          className="flex items-center gap-5 sm:gap-8 overflow-x-auto scrollbar-subtle"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-500 ${
                  isActive
                    ? 'text-white'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-rose-600"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary header action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenAddModal}
            className="min-h-10 rounded-lg border border-zinc-700/80 bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-100 transition-colors hover:border-zinc-600 hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Add Video
          </button>
        </div>
      </div>
    </header>
  );
}

import React from 'react';
import { Compass, Home, Library, Search } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import type { ViewType } from '../types/music';

const TABS: { id: ViewType; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'explore', label: 'Explore', icon: Compass },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'library', label: 'Library', icon: Library },
];

export const MobileNav: React.FC = () => {
  const { activeView, navigateTo } = usePlayer();

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 grid grid-cols-4 h-16 pb-safe border-t border-white/[0.08] bg-[#09090B]/95 backdrop-blur-md"
    >
      {TABS.map(({ id, label, icon: Icon }) => {
        const isActive =
          activeView === id ||
          (id === 'library' && (activeView === 'playlist' || activeView === 'artist'));
        return (
          <button
            key={id}
            type="button"
            onClick={() => navigateTo(id)}
            className="flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors focus-visible:outline-none"
            aria-current={isActive ? 'page' : undefined}
          >
            <Icon
              className={`h-[20px] w-[20px] transition-colors ${
                isActive ? 'text-[#E11D48]' : 'text-zinc-500'
              }`}
            />
            <span
              className={`text-[10px] font-medium tracking-tight ${
                isActive ? 'text-white' : 'text-zinc-500'
              }`}
            >
              {label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};

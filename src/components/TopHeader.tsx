import React from 'react';
import { ChevronLeft, Search, Volume2, VolumeX } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { PWAInstallButton } from './PWAInstallButton';

export const TopHeader: React.FC = () => {
  const {
    activeView,
    searchQuery,
    setSearchQuery,
    navigateTo,
    soundEnabled,
    toggleSound,
  } = usePlayer();

  const canGoBack = activeView === 'playlist' || activeView === 'artist';

  const handleSearchFocus = () => {
    if (activeView !== 'search') {
      navigateTo('search');
    }
  };

  return (
    <header className="sticky top-0 z-20 flex h-14 md:h-16 items-center justify-between gap-4 border-b border-white/[0.08] bg-[#09090B]/90 backdrop-blur-md px-4 md:px-8 shrink-0">
      {/* Left: Mobile Brand or Back button */}
      <div className="flex items-center gap-3 min-w-0 shrink-0">
        {canGoBack ? (
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-zinc-300 hover:bg-white/[0.06] hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
            aria-label="Back to Home"
          >
            <ChevronLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Back</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="flex md:hidden items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none"
          >
            <span
              className="h-2.5 w-2.5 rounded-full bg-[#E11D48] shadow-[0_0_10px_rgba(225,29,72,0.85)]"
              aria-hidden="true"
            />
            <span className="text-base font-bold tracking-tight text-white">
              MusickaPH
            </span>
          </button>
        )}

        {/* Quick Search bar (desktop) */}
        <div className="hidden md:flex items-center relative w-72 lg:w-96">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-zinc-500" />
          <input
            type="search"
            value={searchQuery}
            onFocus={handleSearchFocus}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (activeView !== 'search') navigateTo('search');
            }}
            placeholder="Search songs, artists, or playlists"
            aria-label="Search songs, artists, or playlists"
            className="w-full rounded-lg border border-white/[0.08] bg-[#121216] py-2 pl-9 pr-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-[#E11D48]/60 focus:outline-none focus:ring-1 focus:ring-[#E11D48]/40 transition-colors"
          />
        </div>
      </div>

      {/* Right: concise single-line controls */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="md:hidden">
          <PWAInstallButton compact />
        </div>
        <button
          type="button"
          onClick={toggleSound}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#121216] px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:text-white hover:border-white/20 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
          title={
            soundEnabled
              ? 'Synthesized ambient audio active — click to switch to silent timer'
              : 'Silent timer mode — click to enable ambient audio'
          }
          aria-pressed={soundEnabled}
        >
          {soundEnabled ? (
            <Volume2 className="h-3.5 w-3.5 text-[#E11D48]" />
          ) : (
            <VolumeX className="h-3.5 w-3.5 text-zinc-500" />
          )}
          <span className="hidden sm:inline">
            {soundEnabled ? 'Audio On' : 'Muted'}
          </span>
        </button>
      </div>
    </header>
  );
};

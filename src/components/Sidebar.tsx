import React from 'react';
import {
  Compass,
  Heart,
  Home,
  Library,
  Plus,
  Search,
} from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import type { ViewType } from '../types/music';
import { PWAInstallButton } from './PWAInstallButton';

const NAV_ITEMS: { id: ViewType; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'explore', label: 'Explore', icon: Compass },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'library', label: 'Library', icon: Library },
];

export const Sidebar: React.FC = () => {
  const {
    activeView,
    selectedPlaylistId,
    playlists,
    navigateTo,
    openPlaylist,
    setCreatePlaylistOpen,
  } = usePlayer();

  return (
    <aside className="hidden md:flex md:flex-col w-60 lg:w-64 shrink-0 border-r border-white/[0.08] bg-[#09090B] h-full select-none">
      {/* Brand header */}
      <div className="px-5 pt-6 pb-5">
        <button
          type="button"
          onClick={() => navigateTo('home')}
          className="flex items-center gap-2.5 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] rounded-md"
        >
          <img
            src="/icon.png"
            alt="MusickaPH"
            className="h-7 w-7 rounded-lg object-cover shrink-0 transition-transform duration-200 group-hover:scale-105"
          />
          <span className="text-lg font-bold tracking-tight text-white">
            MusickaPH
          </span>
        </button>
        <p className="mt-1 pl-[38px] text-[11px] text-zinc-500 tracking-wide">
          Pure music. Zero noise.
        </p>
      </div>

      {/* Primary navigation */}
      <nav aria-label="Main navigation" className="px-3 space-y-1">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive =
            activeView === id ||
            (id === 'library' && activeView === 'artist');
          return (
            <button
              key={id}
              type="button"
              onClick={() => navigateTo(id)}
              className={`w-full flex items-center gap-3.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] ${
                isActive
                  ? 'bg-[#18181D] text-white'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon
                className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                  isActive ? 'text-[#E11D48]' : 'text-zinc-400'
                }`}
              />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Hairline divider */}
      <div className="mx-5 my-5 border-t border-white/[0.08]" />

      {/* Playlists section */}
      <div className="flex-1 min-h-0 flex flex-col px-3">
        <div className="flex items-center justify-between px-3 mb-2">
          <span className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
            Playlists
          </span>
          <button
            type="button"
            onClick={() => setCreatePlaylistOpen(true)}
            className="p-1 rounded-md text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
            aria-label="Create playlist"
            title="Create playlist"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-subtle space-y-0.5 pr-1">
          {playlists.map((pl) => {
            const isSelected =
              activeView === 'playlist' && selectedPlaylistId === pl.id;
            const isLikedPl = pl.id === 'pl-liked';
            return (
              <button
                key={pl.id}
                type="button"
                onClick={() => openPlaylist(pl.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-sm transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] ${
                  isSelected
                    ? 'bg-[#18181D] text-white font-medium'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  {isLikedPl ? (
                    <Heart
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isSelected
                          ? 'fill-[#E11D48] text-[#E11D48]'
                          : 'fill-[#E11D48]/80 text-[#E11D48]/80'
                      }`}
                    />
                  ) : (
                    <span
                      className={`h-1.5 w-1.5 rounded-full shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-[#E11D48]'
                          : 'bg-zinc-600 group-hover:bg-zinc-400'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  <span className="truncate">{pl.title}</span>
                </span>
                <span className="text-[11px] tabular-nums text-zinc-500 shrink-0">
                  {pl.trackIds.length}
                </span>
              </button>
            );
          })}
        </div>

        {/* PWA Install button + subtle brand credit anchored cleanly at bottom of sidebar */}
        <div className="pt-3 pb-4 px-1 space-y-2.5">
          <PWAInstallButton />
          <a
            href="https://instagram.com/MUSICKAPH"
            target="_blank"
            rel="noopener noreferrer"
            className="block text-center text-[11px] font-medium tracking-wider text-zinc-500 hover:text-[#FF2E4C] transition-colors"
          >
            @MUSICKAPH
          </a>
        </div>
      </div>
    </aside>
  );
};

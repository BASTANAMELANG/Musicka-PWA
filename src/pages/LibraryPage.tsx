import React, { useRef, useState } from 'react';
import {
  Clock,
  Download,
  Heart,
  Play,
  Plus,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { APP_VERSION, usePlayer } from '../context/PlayerContext';
import type { Track } from '../types/music';
import { ArtworkImage } from '../components/ArtworkImage';
import { TrackRow } from '../components/TrackRow';

type LibraryTab = 'all' | 'playlists' | 'liked';

export const LibraryPage: React.FC = () => {
  const {
    playlists,
    likedTrackIds,
    recentTrackIds,
    resolveTrack,
    playPlaylist,
    openPlaylist,
    setCreatePlaylistOpen,
    toggleLike,
    navigateTo,
    exportLibraryData,
    importLibraryData,
    clearCacheAndResetApp,
    showToast,
  } = usePlayer();
  const [tab, setTab] = useState<LibraryTab>('all');
  const [confirmReset, setConfirmReset] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const likedTracks = likedTrackIds
    .map((id) => resolveTrack(id))
    .filter((t): t is Track => Boolean(t));

  const recentTracks = recentTrackIds
    .map((id) => resolveTrack(id))
    .filter((t): t is Track => Boolean(t && !t.id.startsWith('trk-')))
    .slice(0, 10);

  const savedPlaylists = playlists.filter((p) => p.id !== 'pl-liked');

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      importLibraryData(text);
    } catch {
      showToast('Could not read the selected JSON file.');
    }
  };

  const handleReset = async () => {
    setIsResetting(true);
    try {
      await clearCacheAndResetApp();
    } finally {
      setIsResetting(false);
      setConfirmReset(false);
    }
  };

  return (
    <div className="space-y-8 pb-8">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">
            Your Library
          </h1>
          <p className="mt-1 text-sm text-zinc-400 tabular-nums">
            {likedTracks.length} liked songs · {savedPlaylists.length} playlists
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreatePlaylistOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#E11D48] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#FF2E4C] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>New Playlist</span>
        </button>
      </section>

      {/* Filter tabs */}
      <div className="flex items-center gap-2">
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'playlists', label: 'Playlists' },
            { id: 'liked', label: 'Liked Songs' },
          ] as { id: LibraryTab; label: string }[]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === item.id
                ? 'bg-white text-[#09090B]'
                : 'bg-[#18181D] text-zinc-300 border border-white/[0.08] hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Playlists Grid */}
      {(tab === 'all' || tab === 'playlists') && (
        <section>
          {tab === 'playlists' && savedPlaylists.length === 0 ? (
            <div className="rounded-xl border border-white/[0.08] bg-[#121216] px-6 py-12 text-center">
              <p className="text-sm font-medium text-white">
                No playlists yet
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                Create your first playlist or explore live OPM songs to save.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => navigateTo('explore')}
                  className="rounded-lg bg-[#E11D48] px-4 py-2 text-xs font-medium text-white hover:bg-[#FF2E4C] transition-colors"
                >
                  Discover OPM
                </button>
                <button
                  type="button"
                  onClick={() => setCreatePlaylistOpen(true)}
                  className="rounded-lg border border-white/10 bg-[#18181D] px-4 py-2 text-xs font-medium text-zinc-200 hover:text-white hover:bg-white/[0.08] transition-colors"
                >
                  New Playlist
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Highlighted Liked Songs card */}
              {tab === 'all' && (
                <div
                  onClick={() => openPlaylist('pl-liked')}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openPlaylist('pl-liked');
                    }
                  }}
                  className="group relative flex flex-col justify-between rounded-xl border border-[#E11D48]/30 p-5 cursor-pointer overflow-hidden min-h-[168px] transition-colors hover:border-[#E11D48]/60"
                  style={{
                    background:
                      'linear-gradient(135deg, rgba(225,29,72,0.28) 0%, #18181D 60%, #121216 100%)',
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E11D48] text-white shadow-md">
                      <Heart className="h-5 w-5 fill-current" />
                    </span>
                    {likedTracks.length > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          playPlaylist('pl-liked');
                        }}
                        className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#09090B] shadow-lg opacity-0 group-hover:opacity-100 hover:bg-[#FF2E4C] hover:text-white transition-all"
                        aria-label="Play Liked Songs"
                      >
                        <Play className="h-4 w-4 fill-current ml-0.5" />
                      </button>
                    )}
                  </div>

                  <div className="mt-6">
                    <h2 className="text-xl font-bold text-white">Liked Songs</h2>
                    <p className="text-xs text-zinc-300 mt-1 tabular-nums">
                      {likedTracks.length} saved tracks
                    </p>
                  </div>
                </div>
              )}

              {savedPlaylists.map((pl) => (
                <div
                  key={pl.id}
                  onClick={() => openPlaylist(pl.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openPlaylist(pl.id);
                    }
                  }}
                  className="group flex items-center gap-4 rounded-xl bg-[#121216] border border-white/[0.06] p-3.5 hover:bg-[#18181D] hover:border-white/[0.12] transition-colors cursor-pointer"
                >
                  <div className="relative h-20 w-20 shrink-0 rounded-lg overflow-hidden">
                    <ArtworkImage
                      src={pl.cover}
                      alt={pl.title}
                      accentColor={pl.accentColor}
                      className="h-full w-full group-hover:scale-105 transition-transform duration-300"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        playPlaylist(pl.id);
                      }}
                      className="absolute inset-0 flex items-center justify-center bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity"
                      aria-label={`Play ${pl.title}`}
                    >
                      <Play className="h-5 w-5 text-white fill-white ml-0.5" />
                    </button>
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">
                      {pl.title}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-zinc-400">
                      {pl.description}
                    </p>
                    <p className="mt-1.5 text-[11px] text-zinc-500 tabular-nums">
                      {pl.trackIds.length} songs · {pl.curator}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Recently Played */}
      {tab === 'all' && recentTracks.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Clock className="h-4 w-4 text-[#E11D48]" />
            <h2 className="text-xl font-bold tracking-tight text-white">
              Recently Played
            </h2>
            <span className="text-xs text-zinc-500 tabular-nums">
              Last {recentTracks.length}
            </span>
          </div>
          <div className="space-y-1">
            {recentTracks.map((track, idx) => (
              <TrackRow
                key={`recent-${track.id}`}
                track={track}
                index={idx}
                queueContext={recentTracks}
              />
            ))}
          </div>
        </section>
      )}

      {/* Liked Songs Table */}
      {(tab === 'all' || tab === 'liked') && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold tracking-tight text-white">
              Liked Songs
            </h2>
            {likedTracks.length > 0 && (
              <button
                type="button"
                onClick={() => playPlaylist('pl-liked')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FF2E4C] hover:underline"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Play all</span>
              </button>
            )}
          </div>

          {likedTracks.length === 0 ? (
            <div className="rounded-xl border border-white/[0.08] bg-[#121216] px-6 py-12 text-center">
              <p className="text-sm font-medium text-white">
                No liked songs yet
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                Tap the heart icon on any live OPM track to save it here.
              </p>
              <button
                type="button"
                onClick={() => navigateTo('explore')}
                className="mt-4 inline-flex items-center justify-center rounded-lg bg-[#E11D48] px-4 py-2 text-xs font-medium text-white hover:bg-[#FF2E4C] transition-colors"
              >
                Discover OPM
              </button>
            </div>
          ) : (
            <div className="space-y-1">
              {likedTracks.map((track, idx) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  index={idx}
                  queueContext={likedTracks}
                  onRemoveFromPlaylist={() => toggleLike(track.id)}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Data & Diagnostics */}
      <section className="rounded-xl border border-white/[0.08] bg-[#121216] p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-semibold text-white">
                Backup & Diagnostics
              </h2>
              <span className="rounded-md border border-white/[0.1] bg-[#18181D] px-2 py-0.5 text-[11px] font-medium text-zinc-300 tabular-nums">
                {APP_VERSION}
              </span>
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              Export or restore your playlists, likes, and listening history as JSON.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
              aria-hidden="true"
            />
            <button
              type="button"
              onClick={exportLibraryData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#18181D] px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-white/[0.08] hover:text-white transition-colors whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Library (JSON)</span>
            </button>

            <button
              type="button"
              onClick={handleImportClick}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#18181D] px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-white/[0.08] hover:text-white transition-colors whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Import Library (JSON)</span>
            </button>

            {confirmReset ? (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={isResetting}
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#E11D48] px-3 py-2 text-xs font-medium text-white hover:bg-[#FF2E4C] disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{isResetting ? 'Resetting...' : 'Confirm Reset'}</span>
                </button>
                <button
                  type="button"
                  disabled={isResetting}
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg border border-white/[0.1] bg-[#18181D] px-2.5 py-2 text-xs font-medium text-zinc-300 hover:text-white transition-colors"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E11D48]/35 bg-[#E11D48]/10 px-3 py-2 text-xs font-medium text-[#FDA4AF] hover:bg-[#E11D48]/20 hover:text-white transition-colors whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Clear Cache & Reset App</span>
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

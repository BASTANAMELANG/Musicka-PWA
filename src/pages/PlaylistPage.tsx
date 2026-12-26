import React from 'react';
import { Clock, Play, Shuffle, Trash2 } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import type { Track } from '../types/music';
import { formatTotalDuration } from '../utils/format';
import { ArtworkImage } from '../components/ArtworkImage';
import { TrackRow } from '../components/TrackRow';

export const PlaylistPage: React.FC = () => {
  const {
    playlists,
    selectedPlaylistId,
    resolveTrack,
    playPlaylist,
    deletePlaylist,
    removeTrackFromPlaylist,
    toggleShuffle,
    isShuffled,
    navigateTo,
  } = usePlayer();

  const playlist = playlists.find((p) => p.id === selectedPlaylistId);

  if (!playlist) {
    return (
      <div className="py-16 text-center">
        <p className="text-zinc-400 text-sm">Playlist not found.</p>
        <button
          type="button"
          onClick={() => navigateTo('library')}
          className="mt-4 rounded-lg bg-[#18181D] px-4 py-2 text-xs font-medium text-white hover:bg-white/10"
        >
          Go to Library
        </button>
      </div>
    );
  }

  const tracks = playlist.trackIds
    .map((id) => resolveTrack(id))
    .filter((t): t is Track => Boolean(t));

  const totalSeconds = tracks.reduce((sum, t) => sum + t.duration, 0);

  return (
    <div className="space-y-8 pb-8">
      {/* Playlist Header */}
      <section className="flex flex-col sm:flex-row sm:items-end gap-6">
        <div className="h-44 w-44 sm:h-52 sm:w-52 shrink-0 overflow-hidden rounded-2xl border border-white/10 shadow-2xl">
          <ArtworkImage
            src={playlist.cover}
            alt={playlist.title}
            accentColor={playlist.accentColor}
            className="h-full w-full"
            loading="eager"
          />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-zinc-400">Playlist</p>
          <h1 className="mt-1 text-3xl sm:text-5xl font-bold tracking-tight text-white">
            {playlist.title}
          </h1>
          <p className="mt-3 max-w-xl text-sm text-zinc-400 leading-relaxed">
            {playlist.description}
          </p>
          <p className="mt-2.5 text-xs text-zinc-400 tabular-nums">
            {playlist.curator} · {tracks.length}{' '}
            {tracks.length === 1 ? 'song' : 'songs'} ·{' '}
            {formatTotalDuration(totalSeconds)}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => playPlaylist(playlist.id)}
              disabled={tracks.length === 0}
              className="inline-flex items-center gap-2 rounded-full bg-[#E11D48] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#FF2E4C] disabled:opacity-40 transition-colors"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Play</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!isShuffled) toggleShuffle();
                playPlaylist(playlist.id);
              }}
              disabled={tracks.length === 0}
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#18181D] px-5 py-2.5 text-sm font-medium text-zinc-200 hover:text-white hover:bg-white/[0.08] disabled:opacity-40 transition-colors"
            >
              <Shuffle className="h-4 w-4" />
              <span>Shuffle</span>
            </button>

            {playlist.isCustom && (
              <button
                type="button"
                onClick={() => deletePlaylist(playlist.id)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-4 py-2.5 text-xs font-medium text-zinc-400 hover:text-[#FF2E4C] hover:border-[#E11D48]/40 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Tracklist Table */}
      <section>
        {tracks.length === 0 ? (
          <div className="rounded-xl border border-white/[0.08] bg-[#121216] px-6 py-12 text-center">
            <p className="text-sm font-medium text-white">
              {playlist.id === 'pl-liked'
                ? 'No liked songs yet'
                : 'This playlist is empty'}
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              {playlist.id === 'pl-liked'
                ? 'Tap the heart icon on any live OPM track to save it here.'
                : 'Click the + button on any song to add it here.'}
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
          <>
            <div className="flex items-center gap-3 md:gap-4 px-2.5 md:px-3 pb-2.5 border-b border-white/[0.08] text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              <span className="w-7 text-center">#</span>
              <span className="flex-1">Title</span>
              <span className="hidden lg:block w-48">Album</span>
              <span className="flex items-center justify-end w-[112px] pr-1">
                <Clock className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="mt-2 space-y-1">
              {tracks.map((track, idx) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  index={idx}
                  queueContext={tracks}
                  onRemoveFromPlaylist={
                    playlist.isCustom || playlist.id === 'pl-liked'
                      ? () => removeTrackFromPlaylist(playlist.id, track.id)
                      : undefined
                  }
                />
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
};

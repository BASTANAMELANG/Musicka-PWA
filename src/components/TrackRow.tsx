import React from 'react';
import {
  Heart,
  ListPlus,
  Pause,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import type { Track } from '../types/music';
import { formatTime } from '../utils/format';
import { ArtworkImage } from './ArtworkImage';
import { EqualizerBars } from './EqualizerBars';

interface TrackRowProps {
  track: Track;
  index: number;
  queueContext?: Track[];
  showAlbum?: boolean;
  onRemoveFromPlaylist?: () => void;
}

export const TrackRow: React.FC<TrackRowProps> = ({
  track,
  index,
  queueContext,
  showAlbum = true,
  onRemoveFromPlaylist,
}) => {
  const {
    currentTrack,
    isPlaying,
    isLiked,
    playTrack,
    toggleLike,
    addToQueue,
    setAddToPlaylistTrack,
    openArtist,
  } = usePlayer();

  const isCurrent = currentTrack.id === track.id;
  const liked = isLiked(track.id);

  return (
    <div
      className={`group flex items-center gap-3 md:gap-4 rounded-lg px-2.5 md:px-3 py-2 transition-colors ${
        isCurrent
          ? 'bg-[#18181D]'
          : 'hover:bg-white/[0.04]'
      }`}
    >
      {/* Index / Equalizer / Play */}
      <button
        type="button"
        onClick={() => playTrack(track, queueContext)}
        className="flex h-7 w-7 shrink-0 items-center justify-center text-xs tabular-nums text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] rounded"
        aria-label={
          isCurrent && isPlaying
            ? `Pause ${track.title}`
            : `Play ${track.title}`
        }
      >
        {isCurrent ? (
          <>
            <EqualizerBars playing={isPlaying} className="group-hover:hidden" />
            <span className="hidden group-hover:flex text-white">
              {isPlaying ? (
                <Pause className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
              )}
            </span>
          </>
        ) : (
          <>
            <span className="group-hover:hidden">{index + 1}</span>
            <Play className="hidden group-hover:block h-3.5 w-3.5 text-white fill-white ml-0.5" />
          </>
        )}
      </button>

      {/* Cover + Title + Artist */}
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <button
          type="button"
          onClick={() => playTrack(track, queueContext)}
          className="h-10 w-10 rounded-md overflow-hidden shrink-0 border border-white/[0.06]"
          aria-label={`Play ${track.title}`}
        >
          <ArtworkImage
            src={track.cover}
            alt={track.title}
            accentColor={track.accentColor}
            className="h-full w-full"
          />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => playTrack(track, queueContext)}
              className={`block max-w-full truncate text-sm font-medium text-left transition-colors ${
                isCurrent ? 'text-[#FF2E4C]' : 'text-zinc-100 group-hover:text-white'
              }`}
            >
              {track.title}
            </button>
            {isCurrent && (
              <EqualizerBars
                playing={isPlaying}
                className="shrink-0 h-3 w-3"
              />
            )}
          </div>
          {track.artistId === 'live' ? (
            <p className="block max-w-full truncate text-xs text-zinc-400">
              {track.artist}
            </p>
          ) : (
            <button
              type="button"
              onClick={() => openArtist(track.artistId)}
              className="block max-w-full truncate text-xs text-zinc-400 hover:text-zinc-200 hover:underline text-left transition-colors"
            >
              {track.artist}
            </button>
          )}
        </div>
      </div>

      {/* Album (desktop only) */}
      {showAlbum && (
        <span className="hidden lg:block w-48 truncate text-xs text-zinc-400 shrink-0">
          {track.album}
        </span>
      )}

      {/* Actions */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => addToQueue(track)}
          className="hidden sm:flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 opacity-0 group-hover:opacity-100 hover:text-white hover:bg-white/[0.06] transition-all focus-visible:opacity-100"
          aria-label={`Add ${track.title} to queue`}
          title="Add to queue"
        >
          <ListPlus className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setAddToPlaylistTrack(track)}
          className="hidden sm:flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 opacity-0 group-hover:opacity-100 hover:text-white hover:bg-white/[0.06] transition-all focus-visible:opacity-100"
          aria-label={`Add ${track.title} to playlist`}
          title="Add to playlist"
        >
          <Plus className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => toggleLike(track.id, track)}
          className={`flex h-8 w-8 items-center justify-center rounded-md transition-all ${
            liked
              ? 'text-[#E11D48] opacity-100'
              : 'text-zinc-500 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 hover:text-white'
          }`}
          aria-label={liked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
          aria-pressed={liked}
        >
          <Heart className={`h-4 w-4 ${liked ? 'fill-[#E11D48]' : ''}`} />
        </button>

        {onRemoveFromPlaylist && (
          <button
            type="button"
            onClick={onRemoveFromPlaylist}
            className="hidden sm:flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 opacity-0 group-hover:opacity-100 hover:text-[#FF2E4C] hover:bg-white/[0.06] transition-all"
            aria-label={`Remove ${track.title} from playlist`}
            title="Remove from playlist"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}

        <span className="w-10 text-right text-xs tabular-nums text-zinc-500">
          {formatTime(track.duration)}
        </span>
      </div>
    </div>
  );
};

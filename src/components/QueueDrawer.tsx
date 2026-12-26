import React from 'react';
import { Play, Trash2, X } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { formatTime } from '../utils/format';
import { ArtworkImage } from './ArtworkImage';
import { EqualizerBars } from './EqualizerBars';

export const QueueDrawer: React.FC = () => {
  const {
    queue,
    currentTrack,
    isPlaying,
    isQueueOpen,
    setQueueOpen,
    playTrack,
    removeFromQueue,
    clearUpcomingQueue,
  } = usePlayer();

  if (!isQueueOpen) return null;

  const currentIdx = queue.findIndex((t) => t.id === currentTrack.id);
  const upcoming =
    currentIdx === -1
      ? queue.filter((t) => t.id !== currentTrack.id)
      : queue.slice(currentIdx + 1);

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-black/45 backdrop-blur-[2px]"
      onClick={() => setQueueOpen(false)}
    >
      <aside
        className="flex flex-col w-full max-w-xs sm:max-w-sm h-full bg-[#121216] border-l border-white/[0.08] shadow-2xl pb-32 md:pb-24"
        onClick={(e) => e.stopPropagation()}
        aria-label="Playback queue"
      >
        <div className="flex items-center justify-between px-5 h-16 border-b border-white/[0.08] shrink-0">
          <h2 className="text-sm font-semibold text-white">Play Queue</h2>
          <button
            type="button"
            onClick={() => setQueueOpen(false)}
            className="p-1.5 rounded-lg text-zinc-400 hover:bg-white/[0.06] hover:text-white transition-colors"
            aria-label="Close queue"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-subtle p-4 space-y-6">
          {/* Now Playing */}
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500 mb-2.5 px-1">
              Now Playing
            </p>
            <div className="flex items-center gap-3 rounded-lg bg-[#18181D] p-2.5 border border-white/[0.06]">
              <ArtworkImage
                src={currentTrack.cover}
                alt={currentTrack.title}
                accentColor={currentTrack.accentColor}
                className="h-11 w-11 rounded-md shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[#FF2E4C]">
                  {currentTrack.title}
                </p>
                <p className="truncate text-xs text-zinc-400">
                  {currentTrack.artist}
                </p>
              </div>
              <EqualizerBars playing={isPlaying} className="shrink-0 mr-1" />
            </div>
          </div>

          {/* Next Up */}
          <div>
            <div className="flex items-center justify-between mb-2.5 px-1">
              <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                Next Up · {upcoming.length}
              </p>
              {upcoming.length > 0 && (
                <button
                  type="button"
                  onClick={clearUpcomingQueue}
                  className="text-xs text-zinc-400 hover:text-white transition-colors"
                >
                  Clear
                </button>
              )}
            </div>

            {upcoming.length === 0 ? (
              <p className="px-1 py-6 text-center text-xs text-zinc-500">
                Queue is empty. Add songs from any shelf to keep listening.
              </p>
            ) : (
              <div className="space-y-1">
                {upcoming.map((track) => (
                  <div
                    key={track.id}
                    className="group flex items-center gap-3 rounded-lg p-2 hover:bg-white/[0.05] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => playTrack(track)}
                      className="relative h-10 w-10 rounded-md overflow-hidden shrink-0"
                      aria-label={`Play ${track.title}`}
                    >
                      <ArtworkImage
                        src={track.cover}
                        alt={track.title}
                        accentColor={track.accentColor}
                        className="h-full w-full"
                      />
                      <span className="absolute inset-0 flex items-center justify-center bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Play className="h-4 w-4 text-white fill-white ml-0.5" />
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => playTrack(track)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-sm text-zinc-100 group-hover:text-white">
                        {track.title}
                      </p>
                      <p className="truncate text-xs text-zinc-400">
                        {track.artist}
                      </p>
                    </button>

                    <span className="text-[11px] tabular-nums text-zinc-500 group-hover:hidden">
                      {formatTime(track.duration)}
                    </span>

                    <button
                      type="button"
                      onClick={() => removeFromQueue(track.id)}
                      className="hidden group-hover:flex p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-white/[0.08] transition-colors"
                      aria-label={`Remove ${track.title} from queue`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};

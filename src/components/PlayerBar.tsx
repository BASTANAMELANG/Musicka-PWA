import React, { useRef, useState } from 'react';
import {
  Heart,
  ListMusic,
  Mic2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import type { SleepTimerOption } from '../types/music';
import { formatTime } from '../utils/format';
import { ArtworkImage } from './ArtworkImage';

const SLEEP_OPTIONS: { id: SleepTimerOption; label: string }[] = [
  { id: 'off', label: 'Off' },
  { id: '15m', label: '15m' },
  { id: '30m', label: '30m' },
  { id: '1h', label: '1h' },
  { id: 'end-of-track', label: 'End of Track' },
];

export const PlayerBar: React.FC = () => {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    isShuffled,
    repeatMode,
    volume,
    isMuted,
    isLiked,
    isLyricsOpen,
    isQueueOpen,
    sleepTimerMode,
    sleepTimerRemainingSec,
    setSleepTimer,
    togglePlayPause,
    playNext,
    playPrevious,
    seekTo,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    toggleLike,
    setLyricsOpen,
    setQueueOpen,
    openArtist,
  } = usePlayer();

  const progressRef = useRef<HTMLDivElement | null>(null);
  const [hoverPercent, setHoverPercent] = useState<number | null>(null);
  const [sleepMenuOpen, setSleepMenuOpen] = useState(false);

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;
  const liked = isLiked(currentTrack.id);
  const effectiveVolume = isMuted ? 0 : volume;
  const isLiveTrack = !currentTrack.id.startsWith('trk-');

  const seekFromClientX = (clientX: number) => {
    const el = progressRef.current;
    if (!el || duration <= 0) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    seekTo(ratio * duration);
  };

  const handleProgressMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = progressRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverPercent(ratio * 100);
  };

  return (
    <>
      {/* Desktop Sticky Bottom Player Bar */}
      <footer className="hidden md:block relative z-30 shrink-0 bg-[#09090B]/92 backdrop-blur-md border-t border-white/[0.08]">
        {/* Dynamic ambient glow behind bottom player bar */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-14 left-0 right-0 h-20 blur-2xl -z-10 transition-opacity duration-700 ${
            isPlaying ? 'ambient-glow-active opacity-80' : 'opacity-0'
          }`}
          style={{
            background: `radial-gradient(ellipse at 50% 100%, ${currentTrack.accentColor}4D 0%, rgba(225,29,72,0.16) 40%, transparent 72%)`,
          }}
        />
        {/* Ultra-thin 2px Crimson Red seekable progress bar across very top edge */}
        <div
          ref={progressRef}
          onClick={(e) => seekFromClientX(e.clientX)}
          onMouseMove={handleProgressMouseMove}
          onMouseLeave={() => setHoverPercent(null)}
          role="slider"
          tabIndex={0}
          aria-label="Seek playback position"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(currentTime)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') seekTo(currentTime + 5);
            if (e.key === 'ArrowLeft') seekTo(currentTime - 5);
          }}
          className="group absolute -top-[5px] left-0 right-0 h-[10px] flex items-center cursor-pointer z-10 focus-visible:outline-none"
        >
          <div className="relative w-full h-[2px] group-hover:h-[4px] bg-white/[0.09] transition-all duration-150">
            {hoverPercent !== null && (
              <div
                className="absolute inset-y-0 left-0 bg-white/20 pointer-events-none"
                style={{ width: `${hoverPercent}%` }}
              />
            )}
            <div
              className="absolute inset-y-0 left-0 bg-[#E11D48] group-hover:bg-[#FF2E4C] transition-colors"
              style={{ width: `${progressPercent}%` }}
            />
            <span
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3 w-3 rounded-full bg-white shadow-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
              style={{ left: `${progressPercent}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4 h-[78px] px-5">
          {/* Left: Artwork, title, artist, like */}
          <div className="flex items-center gap-3.5 min-w-0">
            <button
              type="button"
              onClick={() => setLyricsOpen(true)}
              className="relative h-12 w-12 shrink-0 rounded-md overflow-hidden border border-white/[0.08] group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
              aria-label="Open Now Playing and lyrics"
            >
              <ArtworkImage
                src={currentTrack.cover}
                alt={currentTrack.title}
                accentColor={currentTrack.accentColor}
                className="h-full w-full transition-transform duration-300 group-hover:scale-105"
                loading="eager"
              />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setLyricsOpen(true)}
                  className="block max-w-full truncate text-sm font-medium text-white hover:underline text-left focus-visible:outline-none"
                >
                  {currentTrack.title}
                </button>
                {isLiveTrack && (
                  <span className="shrink-0 rounded-full bg-[#E11D48]/15 border border-[#E11D48]/40 px-1.5 py-[1px] text-[9px] font-semibold tracking-wider text-[#FF2E4C] uppercase leading-tight">
                    LIVE
                  </span>
                )}
              </div>
              {currentTrack.artistId === 'live' ? (
                <p className="block max-w-full truncate text-xs text-zinc-400">
                  {currentTrack.artist}
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => openArtist(currentTrack.artistId)}
                  className="block max-w-full truncate text-xs text-zinc-400 hover:text-zinc-200 hover:underline text-left transition-colors focus-visible:outline-none"
                >
                  {currentTrack.artist}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => toggleLike(currentTrack.id)}
              className="ml-1 p-2 rounded-full text-zinc-400 hover:text-white transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
              aria-label={liked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
              aria-pressed={liked}
            >
              <Heart
                className={`h-4 w-4 transition-all ${
                  liked ? 'fill-[#E11D48] text-[#E11D48] scale-110' : ''
                }`}
              />
            </button>
          </div>

          {/* Center: Controls + timestamps */}
          <div className="flex flex-col items-center gap-1">
            <div className="flex items-center gap-3.5">
              <button
                type="button"
                onClick={toggleShuffle}
                className={`p-1.5 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] ${
                  isShuffled
                    ? 'text-[#E11D48] hover:text-[#FF2E4C]'
                    : 'text-zinc-400 hover:text-white'
                }`}
                aria-label="Toggle shuffle"
                aria-pressed={isShuffled}
              >
                <Shuffle className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={playPrevious}
                className="p-1.5 rounded-full text-zinc-300 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
                aria-label="Previous track"
              >
                <SkipBack className="h-[18px] w-[18px] fill-current" />
              </button>

              <button
                type="button"
                onClick={togglePlayPause}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#09090B] hover:scale-105 hover:bg-[#FF2E4C] hover:text-white active:scale-95 transition-all shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B]"
                aria-label={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? (
                  <Pause className="h-[18px] w-[18px] fill-current" />
                ) : (
                  <Play className="h-[18px] w-[18px] fill-current ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={playNext}
                className="p-1.5 rounded-full text-zinc-300 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
                aria-label="Next track"
              >
                <SkipForward className="h-[18px] w-[18px] fill-current" />
              </button>

              <button
                type="button"
                onClick={cycleRepeat}
                className={`p-1.5 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] ${
                  repeatMode !== 'off'
                    ? 'text-[#E11D48] hover:text-[#FF2E4C]'
                    : 'text-zinc-400 hover:text-white'
                }`}
                aria-label={`Repeat mode: ${repeatMode}`}
              >
                {repeatMode === 'one' ? (
                  <Repeat1 className="h-4 w-4" />
                ) : (
                  <Repeat className="h-4 w-4" />
                )}
              </button>
            </div>

            <div className="flex items-center gap-2 text-[11px] tabular-nums text-zinc-400 leading-none">
              <span className="w-9 text-right">{formatTime(currentTime)}</span>
              <span className="text-zinc-600" aria-hidden="true">
                /
              </span>
              <span className="w-9 text-left">{formatTime(duration)}</span>
            </div>
          </div>

          {/* Right: Sleep Timer, Lyrics, Queue, Volume */}
          <div className="flex items-center justify-end gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => setSleepMenuOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1 p-2 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] ${
                  sleepTimerMode !== 'off'
                    ? 'text-[#E11D48] bg-[#E11D48]/10'
                    : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
                }`}
                aria-label="Sleep timer"
                title="Sleep timer"
              >
                <Timer className="h-4 w-4" />
                {sleepTimerRemainingSec !== null ? (
                  <span className="text-[10px] font-medium tabular-nums">
                    {formatTime(sleepTimerRemainingSec)}
                  </span>
                ) : sleepTimerMode === 'end-of-track' ? (
                  <span className="text-[10px] font-medium">End</span>
                ) : null}
              </button>

              {sleepMenuOpen && (
                <div
                  role="menu"
                  className="absolute bottom-full right-0 mb-2 w-40 rounded-xl border border-white/10 bg-[#18181D] p-1.5 shadow-2xl z-50"
                >
                  <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    Sleep Timer
                  </p>
                  {SLEEP_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setSleepTimer(opt.id);
                        setSleepMenuOpen(false);
                      }}
                      className={`w-full rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                        sleepTimerMode === opt.id
                          ? 'bg-[#E11D48]/20 text-[#FF2E4C] font-medium'
                          : 'text-zinc-200 hover:bg-white/[0.06]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setLyricsOpen(!isLyricsOpen)}
              className={`p-2 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] ${
                isLyricsOpen
                  ? 'text-[#E11D48] bg-[#E11D48]/10'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
              }`}
              aria-label="Toggle lyrics overlay"
              aria-pressed={isLyricsOpen}
              title="Lyrics"
            >
              <Mic2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setQueueOpen(!isQueueOpen)}
              className={`p-2 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] ${
                isQueueOpen
                  ? 'text-[#E11D48] bg-[#E11D48]/10'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
              }`}
              aria-label="Toggle queue"
              aria-pressed={isQueueOpen}
              title="Queue"
            >
              <ListMusic className="h-4 w-4" />
            </button>

            <div
              className="flex items-center gap-1.5 ml-1"
              title="Scroll mouse wheel to adjust volume"
              onWheel={(e) => {
                e.preventDefault();
                const delta = e.deltaY < 0 ? 0.05 : -0.05;
                setVolume(effectiveVolume + delta);
              }}
            >
              <button
                type="button"
                onClick={toggleMute}
                className="p-2 rounded-lg text-zinc-400 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
                aria-label={isMuted || volume === 0 ? 'Unmute' : 'Mute'}
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>

              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={effectiveVolume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                aria-label="Volume"
                className="musicka-slider w-20 lg:w-24"
                style={{
                  background: `linear-gradient(to right, #E11D48 0%, #E11D48 ${effectiveVolume * 100}%, rgba(255,255,255,0.16) ${effectiveVolume * 100}%, rgba(255,255,255,0.16) 100%)`,
                  height: '3px',
                  borderRadius: '9999px',
                }}
              />
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Mini-Player docked snugly above Bottom Nav */}
      <div className="md:hidden fixed bottom-16 left-0 right-0 z-30 border-t border-white/[0.08] bg-[#121216]/95 backdrop-blur-md">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-8 left-0 right-0 h-10 blur-xl -z-10 transition-opacity duration-700 ${
            isPlaying ? 'ambient-glow-active opacity-75' : 'opacity-0'
          }`}
          style={{
            background: `radial-gradient(ellipse at 50% 100%, ${currentTrack.accentColor}4D 0%, transparent 72%)`,
          }}
        />
        <div className="w-full h-[2px] bg-white/[0.08]">
          <div
            className="h-full bg-[#E11D48]"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <div className="flex items-center gap-3 px-3 h-14">
          <button
            type="button"
            onClick={() => setLyricsOpen(true)}
            className="flex items-center gap-3 min-w-0 flex-1 text-left focus-visible:outline-none"
            aria-label="Open Now Playing"
          >
            <ArtworkImage
              src={currentTrack.cover}
              alt={currentTrack.title}
              accentColor={currentTrack.accentColor}
              className="h-10 w-10 rounded-md shrink-0 border border-white/[0.08]"
              loading="eager"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <p className="truncate text-sm font-medium text-white">
                  {currentTrack.title}
                </p>
                {isLiveTrack && (
                  <span className="shrink-0 rounded-full bg-[#E11D48]/15 border border-[#E11D48]/40 px-1.5 py-[1px] text-[8px] font-semibold tracking-wider text-[#FF2E4C] uppercase leading-tight">
                    LIVE
                  </span>
                )}
              </div>
              <p className="truncate text-xs text-zinc-400">
                {currentTrack.artist}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => toggleLike(currentTrack.id)}
              className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-400 hover:text-white"
              aria-label={liked ? 'Unlike track' : 'Like track'}
            >
              <Heart
                className={`h-4 w-4 ${liked ? 'fill-[#E11D48] text-[#E11D48]' : ''}`}
              />
            </button>
            <button
              type="button"
              onClick={togglePlayPause}
              className="flex h-10 w-10 items-center justify-center rounded-full text-white"
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? (
                <Pause className="h-5 w-5 fill-current" />
              ) : (
                <Play className="h-5 w-5 fill-current ml-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={playNext}
              className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-300"
              aria-label="Next track"
            >
              <SkipForward className="h-4 w-4 fill-current" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

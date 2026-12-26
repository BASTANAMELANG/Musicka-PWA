import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  Disc3,
  Heart,
  Image as ImageIcon,
  ListMusic,
  Loader2,
  Music2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { formatTime } from '../utils/format';
import {
  fetchLiveLyrics,
  type ParsedLyricsResult,
} from '../utils/lyrics';
import { ArtworkImage } from './ArtworkImage';

export const NowPlayingOverlay: React.FC = () => {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    isShuffled,
    repeatMode,
    isLiked,
    isLyricsOpen,
    isVinylMode,
    soundEnabled,
    togglePlayPause,
    playNext,
    playPrevious,
    seekTo,
    toggleShuffle,
    cycleRepeat,
    toggleLike,
    toggleVinylMode,
    toggleSound,
    setLyricsOpen,
    setQueueOpen,
    openArtist,
  } = usePlayer();

  const activeLineRef = useRef<HTMLButtonElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const [lyricsData, setLyricsData] = useState<ParsedLyricsResult>({
    mode: 'none',
    syncedLines: [],
    plainLines: [],
  });
  const [isLoadingLyrics, setIsLoadingLyrics] = useState(false);

  // Fetch live synced lyrics from LRCLIB whenever currentTrack changes
  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    const loadLyrics = async () => {
      if (!currentTrack.title?.trim()) {
        setLyricsData({ mode: 'none', syncedLines: [], plainLines: [] });
        setIsLoadingLyrics(false);
        return;
      }

      setIsLoadingLyrics(true);
      setLyricsData({ mode: 'none', syncedLines: [], plainLines: [] });

      try {
        const result = await fetchLiveLyrics(
          currentTrack.title,
          currentTrack.artist,
          currentTrack.duration,
          controller.signal
        );
        if (!cancelled) {
          setLyricsData(result);
        }
      } catch (err: unknown) {
        if (
          cancelled ||
          (err as { name?: string })?.name === 'AbortError'
        ) {
          return;
        }
        setLyricsData({ mode: 'none', syncedLines: [], plainLines: [] });
      } finally {
        if (!cancelled) {
          setIsLoadingLyrics(false);
        }
      }
    };

    void loadLyrics();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [currentTrack.id, currentTrack.title, currentTrack.artist, currentTrack.duration]);

  // Determine active synced lyric index based on currentTime
  const activeLyricIndex = useMemo(() => {
    if (lyricsData.mode !== 'synced' || lyricsData.syncedLines.length === 0) {
      return -1;
    }
    const lines = lyricsData.syncedLines;
    let idx = -1;
    for (let i = 0; i < lines.length; i++) {
      if (currentTime >= lines[i].time) {
        idx = i;
      } else {
        break;
      }
    }
    return idx;
  }, [lyricsData, currentTime]);

  // Smoothly auto-scroll active lyric line into center view
  useEffect(() => {
    if (!isLyricsOpen || activeLyricIndex < 0 || !activeLineRef.current) {
      return;
    }
    activeLineRef.current.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  }, [activeLyricIndex, isLyricsOpen, currentTrack.id, lyricsData.mode]);

  if (!isLyricsOpen) return null;

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;
  const liked = isLiked(currentTrack.id);

  const handleSeek = (clientX: number) => {
    const el = progressBarRef.current;
    if (!el || duration <= 0) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    seekTo(ratio * duration);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#09090B] overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`Now Playing: ${currentTrack.title} by ${currentTrack.artist}`}
    >
      {/* Subtle radial ambient glow matching album artwork */}
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{
          background: `radial-gradient(circle at 26% 42%, ${currentTrack.accentColor}2E 0%, rgba(9,9,11,0.18) 46%, #09090B 78%)`,
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-25 blur-3xl scale-110 transition-all duration-700"
        style={{
          backgroundImage: `url(${currentTrack.cover})`,
          backgroundPosition: 'center',
          backgroundSize: 'cover',
        }}
      />
      <div className="pointer-events-none absolute inset-0 bg-[#09090B]/70 backdrop-blur-2xl" />

      {/* Top Overlay Header */}
      <div className="relative z-10 flex items-center justify-between px-4 sm:px-8 h-16 shrink-0 border-b border-white/[0.06]">
        <button
          type="button"
          onClick={() => setLyricsOpen(false)}
          className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-300 hover:bg-white/[0.08] hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
          aria-label="Close Now Playing"
        >
          <ChevronDown className="h-5 w-5" />
        </button>

        <div className="text-center min-w-0 px-4">
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-zinc-400">
            Now Playing
          </p>
          <p className="truncate text-xs text-zinc-300 mt-0.5">
            {currentTrack.album}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleVinylMode}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] ${
              isVinylMode
                ? 'border-[#E11D48]/50 bg-[#E11D48]/15 text-white'
                : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:text-white hover:bg-white/[0.08]'
            }`}
            aria-pressed={isVinylMode}
            title="Toggle Vinyl Mode"
          >
            {isVinylMode ? (
              <>
                <ImageIcon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Cover</span>
              </>
            ) : (
              <>
                <Disc3 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Vinyl</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setLyricsOpen(false);
              setQueueOpen(true);
            }}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-300 hover:text-white hover:bg-white/[0.08] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
            aria-label="Open queue"
          >
            <ListMusic className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Split Content */}
      <div className="relative z-10 flex-1 min-h-0 overflow-y-auto lg:overflow-hidden">
        <div className="mx-auto flex flex-col lg:grid lg:grid-cols-2 lg:items-center gap-8 lg:gap-14 h-full max-w-6xl px-6 sm:px-10 py-6 lg:py-8">
          {/* Left: Artwork / Spinning Vinyl + Metadata */}
          <div className="flex flex-col items-center lg:items-start justify-center">
            <div className="relative flex items-center justify-center w-60 h-60 sm:w-72 sm:h-72 lg:w-[340px] lg:h-[340px]">
              {isVinylMode ? (
                <div className="relative w-full h-full flex items-center justify-center">
                  {/* Spinning vinyl record */}
                  <div
                    className={`relative w-full h-full rounded-full shadow-[0_24px_70px_rgba(0,0,0,0.75)] border border-white/10 animate-vinyl-spin ${
                      !isPlaying ? 'animate-vinyl-paused' : ''
                    }`}
                    style={{
                      background:
                        'repeating-radial-gradient(circle at center, #111114 0px, #111114 2px, #19191f 3px, #111114 4px)',
                    }}
                  >
                    {/* Light sheen reflection */}
                    <div
                      className="absolute inset-0 rounded-full pointer-events-none"
                      style={{
                        background:
                          'conic-gradient(from 40deg, transparent 0deg, rgba(255,255,255,0.09) 35deg, transparent 70deg, transparent 210deg, rgba(255,255,255,0.06) 245deg, transparent 280deg)',
                      }}
                    />
                    {/* Center label artwork */}
                    <div className="absolute inset-[29%] rounded-full overflow-hidden border-[3px] border-[#E11D48] shadow-inner">
                      <ArtworkImage
                        src={currentTrack.cover}
                        alt={currentTrack.title}
                        accentColor={currentTrack.accentColor}
                        className="w-full h-full"
                        loading="eager"
                      />
                    </div>
                    {/* Spindle hole */}
                    <div className="absolute inset-[47.5%] rounded-full bg-[#09090B] border border-white/25" />
                  </div>

                  {/* Minimalist tonearm indicator */}
                  <div
                    className={`pointer-events-none absolute -top-2 -right-3 w-20 h-32 origin-top-right transition-transform duration-500 ${
                      isPlaying ? 'rotate-[22deg]' : 'rotate-[4deg]'
                    }`}
                    aria-hidden="true"
                  >
                    <div className="absolute right-1 top-0 h-5 w-5 rounded-full bg-[#24242b] border border-white/15 shadow" />
                    <div className="absolute right-[11px] top-3 h-28 w-[3px] rounded-full bg-zinc-400/90 shadow-md" />
                    <div className="absolute right-[8px] bottom-0 h-5 w-[9px] rounded-sm bg-[#E11D48]" />
                  </div>
                </div>
              ) : (
                <div className="w-full h-full rounded-2xl overflow-hidden border border-white/10 shadow-[0_28px_80px_rgba(0,0,0,0.65)]">
                  <ArtworkImage
                    src={currentTrack.cover}
                    alt={currentTrack.title}
                    accentColor={currentTrack.accentColor}
                    className="w-full h-full"
                    loading="eager"
                  />
                </div>
              )}
            </div>

            {/* Track title, artist, like */}
            <div className="mt-7 w-full max-w-[340px] flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h2 className="truncate text-2xl font-bold tracking-tight text-white">
                  {currentTrack.title}
                </h2>
                <button
                  type="button"
                  onClick={() => openArtist(currentTrack.artistId)}
                  className="mt-1 block truncate text-sm text-zinc-400 hover:text-white transition-colors"
                >
                  {currentTrack.artist} · {currentTrack.year}
                </button>
              </div>
              <button
                type="button"
                onClick={() => toggleLike(currentTrack.id)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08] hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
                aria-label={liked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
                aria-pressed={liked}
              >
                <Heart
                  className={`h-5 w-5 ${liked ? 'fill-[#E11D48] text-[#E11D48]' : ''}`}
                />
              </button>
            </div>
          </div>

          {/* Right: Synced Lyrics View */}
          <div className="flex flex-col lg:h-[440px] min-h-[260px] w-full">
            <div className="flex items-center justify-between mb-3 px-1">
              <span className="text-xs font-medium text-zinc-400">
                {lyricsData.mode === 'synced' ? 'Synced Lyrics' : 'Lyrics'}
              </span>
              {lyricsData.mode === 'synced' && !isLoadingLyrics && (
                <span className="text-[11px] text-zinc-500">
                  Tap any line to jump
                </span>
              )}
              {lyricsData.mode === 'plain' && !isLoadingLyrics && (
                <span className="text-[11px] text-zinc-500">
                  Plain lyrics
                </span>
              )}
            </div>

            {isLoadingLyrics ? (
              <div className="flex-1 flex flex-col justify-center gap-4 px-1 py-6">
                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <Loader2 className="h-4 w-4 animate-spin text-[#E11D48]" />
                  <span>Fetching lyrics...</span>
                </div>
                <div className="space-y-3.5 animate-pulse">
                  <div className="h-6 w-3/4 rounded-md bg-white/[0.08]" />
                  <div className="h-6 w-2/3 rounded-md bg-white/[0.06]" />
                  <div className="h-7 w-4/5 rounded-md bg-white/[0.1]" />
                  <div className="h-6 w-3/5 rounded-md bg-white/[0.06]" />
                  <div className="h-6 w-2/4 rounded-md bg-white/[0.05]" />
                </div>
              </div>
            ) : lyricsData.mode === 'synced' &&
              lyricsData.syncedLines.length > 0 ? (
              <div className="flex-1 overflow-y-auto scrollbar-none py-10 space-y-5 mask-fade-y">
                {lyricsData.syncedLines.map((line, idx) => {
                  const isActive = idx === activeLyricIndex;
                  const isPast =
                    activeLyricIndex >= 0 && idx < activeLyricIndex;
                  return (
                    <button
                      key={`${currentTrack.id}-${idx}-${line.time}`}
                      ref={isActive ? activeLineRef : null}
                      type="button"
                      onClick={() => seekTo(line.time)}
                      className={`block w-full text-left transition-all duration-300 origin-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] rounded-md px-1 cursor-pointer ${
                        isActive
                          ? 'text-2xl sm:text-[28px] leading-snug font-bold text-white scale-[1.02]'
                          : isPast
                            ? 'text-lg sm:text-xl leading-relaxed font-semibold text-zinc-500/60 hover:text-zinc-300'
                            : 'text-lg sm:text-xl leading-relaxed font-semibold text-zinc-500/75 hover:text-zinc-200'
                      }`}
                    >
                      {line.text}
                    </button>
                  );
                })}
              </div>
            ) : lyricsData.mode === 'plain' &&
              lyricsData.plainLines.length > 0 ? (
              <div className="flex-1 overflow-y-auto scrollbar-none py-8 space-y-4 mask-fade-y">
                {lyricsData.plainLines.map((line, idx) => (
                  <p
                    key={`${currentTrack.id}-plain-${idx}`}
                    className="text-lg sm:text-xl leading-relaxed font-medium text-zinc-300 px-1"
                  >
                    {line}
                  </p>
                ))}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center rounded-2xl border border-white/[0.06] bg-white/[0.02] px-6 py-12 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/[0.05] text-zinc-400 mb-3">
                  <Music2 className="h-5 w-5" />
                </div>
                <p className="text-sm font-medium text-zinc-200">
                  Lyrics not available for this track
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Enjoy the music — synced lyrics couldn&apos;t be matched.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Docked Playback Bar */}
      <div className="relative z-10 shrink-0 border-t border-white/[0.06] bg-[#09090B]/70 backdrop-blur-md px-5 sm:px-10 py-4 pb-safe">
        <div className="mx-auto max-w-2xl">
          {/* Interactive Progress bar */}
          <div className="flex items-center gap-3">
            <span className="w-10 text-right text-[11px] tabular-nums text-zinc-400">
              {formatTime(currentTime)}
            </span>
            <div
              ref={progressBarRef}
              onClick={(e) => handleSeek(e.clientX)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') seekTo(currentTime + 5);
                if (e.key === 'ArrowLeft') seekTo(currentTime - 5);
              }}
              role="slider"
              tabIndex={0}
              aria-label="Seek position"
              aria-valuemin={0}
              aria-valuemax={Math.round(duration)}
              aria-valuenow={Math.round(currentTime)}
              className="group relative flex-1 h-6 flex items-center cursor-pointer focus-visible:outline-none"
            >
              <div className="w-full h-[3px] group-hover:h-[5px] rounded-full bg-white/15 transition-all">
                <div
                  className="h-full rounded-full bg-[#E11D48] relative"
                  style={{ width: `${progressPercent}%` }}
                >
                  <span className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 h-3 w-3 rounded-full bg-white shadow-md" />
                </div>
              </div>
            </div>
            <span className="w-10 text-left text-[11px] tabular-nums text-zinc-400">
              {formatTime(duration)}
            </span>
          </div>

          {/* Controls */}
          <div className="mt-2 flex items-center justify-between">
            <button
              type="button"
              onClick={toggleSound}
              className="p-2 rounded-full text-zinc-400 hover:text-white transition-colors"
              aria-label={soundEnabled ? 'Mute ambient audio' : 'Enable ambient audio'}
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )}
            </button>

            <div className="flex items-center gap-4 sm:gap-6">
              <button
                type="button"
                onClick={toggleShuffle}
                className={`p-2 rounded-full transition-colors ${
                  isShuffled ? 'text-[#E11D48]' : 'text-zinc-400 hover:text-white'
                }`}
                aria-label="Toggle shuffle"
              >
                <Shuffle className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={playPrevious}
                className="p-2 rounded-full text-zinc-200 hover:text-white transition-colors"
                aria-label="Previous track"
              >
                <SkipBack className="h-5 w-5 fill-current" />
              </button>

              <button
                type="button"
                onClick={togglePlayPause}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E11D48] text-white hover:bg-[#FF2E4C] hover:scale-105 active:scale-95 transition-all shadow-lg shadow-[#E11D48]/30"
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
                className="p-2 rounded-full text-zinc-200 hover:text-white transition-colors"
                aria-label="Next track"
              >
                <SkipForward className="h-5 w-5 fill-current" />
              </button>

              <button
                type="button"
                onClick={cycleRepeat}
                className={`p-2 rounded-full transition-colors ${
                  repeatMode !== 'off'
                    ? 'text-[#E11D48]'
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

            <div className="w-8" aria-hidden="true" />
          </div>
        </div>
      </div>
    </div>
  );
};

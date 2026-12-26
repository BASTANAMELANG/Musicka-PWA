import React, { useEffect, useMemo, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { TRACKS } from '../data/catalog';
import { usePlayer } from '../context/PlayerContext';
import type { Track } from '../types/music';
import { formatTime, getGreeting } from '../utils/format';
import { ArtworkImage } from '../components/ArtworkImage';
import { EqualizerBars } from '../components/EqualizerBars';

interface LiveSearchItem {
  id?: string | number;
  title?: string;
  artist?: string;
  durationSec?: number;
  cover?: string;
}

function mapApiTrack(t: LiveSearchItem, index: number): Track | null {
  if (!t || (!t.id && !t.title)) return null;
  return {
    id: String(t.id ?? `live-${index}-${t.title}`),
    title: t.title || 'Untitled Track',
    artist: t.artist || 'Unknown Artist',
    duration: t.durationSec || 180,
    cover: t.cover || TRACKS[index % TRACKS.length].cover,
    artistId: 'live',
    album: 'MusickaPH Live',
    accentColor: '#E11D48',
    genre: 'OPM',
    mood: 'Live',
    year: 2026,
    plays: 'Live',
    lyrics: [],
    bpm: 78,
    keyChordFreqs: [],
  };
}

function extractTracks(payload: unknown): LiveSearchItem[] {
  if (Array.isArray(payload)) return payload as LiveSearchItem[];
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    for (const key of ['tracks', 'results', 'items', 'data']) {
      if (Array.isArray(obj[key])) return obj[key] as LiveSearchItem[];
    }
  }
  return [];
}

export const HomePage: React.FC = () => {
  const {
    currentTrack,
    isPlaying,
    playTrack,
    hydrateLiveQueue,
    setSearchQuery,
    navigateTo,
  } = usePlayer();

  const [quickTracks, setQuickTracks] = useState<Track[]>([]);
  const [trendingTracks, setTrendingTracks] = useState<Track[]>([]);
  const [quietTracks, setQuietTracks] = useState<Track[]>([]);
  const [liveArtistPool, setLiveArtistPool] = useState<Track[]>([]);
  const [isLoadingQuick, setIsLoadingQuick] = useState(true);
  const [isLoadingTrending, setIsLoadingTrending] = useState(true);
  const [isLoadingQuiet, setIsLoadingQuiet] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let queueSeeded = false;

    const seedQueueIfLive = (tracks: Track[]) => {
      if (queueSeeded || tracks.length === 0) return;
      queueSeeded = true;
      hydrateLiveQueue(tracks);
    };

    const loadLiveHome = async () => {
      try {
        const res = await fetch('/api/search?q=OPM+hits+2026');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const mapped = extractTracks(json)
          .map((item, i) => mapApiTrack(item, i))
          .filter((t): t is Track => Boolean(t));
        if (!cancelled) {
          setQuickTracks(mapped.length > 0 ? mapped.slice(0, 6) : TRACKS.slice(0, 6));
          if (mapped.length > 0) {
            seedQueueIfLive(mapped);
            setLiveArtistPool((prev) => [...prev, ...mapped]);
          }
        }
      } catch {
        if (!cancelled) {
          setQuickTracks(TRACKS.slice(0, 6));
        }
      } finally {
        if (!cancelled) setIsLoadingQuick(false);
      }
    };

    const loadTrending = async () => {
      try {
        const res = await fetch('/api/search?q=Trending+OPM+Philippines');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const mapped = extractTracks(json)
          .map((item, i) => mapApiTrack(item, i))
          .filter((t): t is Track => Boolean(t));
        if (!cancelled) {
          setTrendingTracks(mapped.length > 0 ? mapped.slice(0, 6) : TRACKS.slice(0, 6));
          if (mapped.length > 0) {
            seedQueueIfLive(mapped);
            setLiveArtistPool((prev) => [...prev, ...mapped]);
          }
        }
      } catch {
        if (!cancelled) {
          setTrendingTracks(TRACKS.slice(0, 6));
        }
      } finally {
        if (!cancelled) setIsLoadingTrending(false);
      }
    };

    const loadQuietHours = async () => {
      try {
        const res = await fetch('/api/search?q=OPM+acoustic+chill+songs');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const mapped = extractTracks(json)
          .map((item, i) => mapApiTrack(item, i))
          .filter((t): t is Track => Boolean(t));
        if (!cancelled) {
          setQuietTracks(mapped.length > 0 ? mapped.slice(0, 8) : TRACKS.slice(0, 4));
          if (mapped.length > 0) {
            seedQueueIfLive(mapped);
            setLiveArtistPool((prev) => [...prev, ...mapped]);
          }
        }
      } catch {
        if (!cancelled) {
          setQuietTracks(TRACKS.slice(0, 4));
        }
      } finally {
        if (!cancelled) setIsLoadingQuiet(false);
      }
    };

    loadLiveHome();
    loadTrending();
    loadQuietHours();

    return () => {
      cancelled = true;
    };
  }, [hydrateLiveQueue]);

  const featuredArtists = useMemo(() => {
    const seen = new Set<string>();
    const result: { name: string; cover: string; accentColor: string; track: Track }[] = [];
    const source = liveArtistPool.length > 0 ? liveArtistPool : [...trendingTracks, ...quietTracks, ...quickTracks];

    for (const track of source) {
      const rawName = track.artist.trim();
      const key = rawName.toLowerCase();
      if (!rawName || key === 'unknown artist' || seen.has(key)) continue;
      seen.add(key);
      result.push({
        name: rawName,
        cover: track.cover,
        accentColor: track.accentColor,
        track,
      });
      if (result.length >= 6) break;
    }

    return result;
  }, [liveArtistPool, trendingTracks, quietTracks, quickTracks]);

  const isLoadingArtists =
    featuredArtists.length === 0 &&
    (isLoadingQuick || isLoadingTrending || isLoadingQuiet);

  return (
    <div className="space-y-10 pb-8">
      {/* Greeting header with dynamic pulsing ambient glow */}
      <section className="relative">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-10 -left-8 -right-8 h-64 rounded-full blur-3xl transition-opacity duration-700 ${
            isPlaying ? 'ambient-glow-active opacity-75' : 'opacity-20'
          }`}
          style={{
            background: `radial-gradient(ellipse at 30% 40%, ${currentTrack.accentColor}40 0%, rgba(225,29,72,0.12) 45%, transparent 75%)`,
          }}
        />

        <div className="relative z-10">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            {getGreeting()}
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Pure music. Zero noise. Pick up where you left off.
          </p>

          {/* Quick-access grid */}
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {isLoadingQuick
              ? Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={`quick-skel-${idx}`}
                    className="flex items-center gap-3.5 rounded-lg overflow-hidden border border-white/[0.06] bg-[#121216] pr-3 animate-pulse"
                  >
                    <div className="h-16 w-16 shrink-0 bg-[#1f1f26]" />
                    <div className="flex-1 space-y-2 py-2">
                      <div className="h-3.5 w-3/4 rounded bg-[#1f1f26]" />
                      <div className="h-3 w-1/2 rounded bg-[#18181D]" />
                    </div>
                  </div>
                ))
              : quickTracks.map((track) => {
                  const isCurrent = currentTrack.id === track.id;
                  return (
                    <div
                      key={track.id}
                      onClick={() => playTrack(track, quickTracks)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          playTrack(track, quickTracks);
                        }
                      }}
                      className={`group flex items-center gap-3.5 rounded-lg overflow-hidden border transition-colors cursor-pointer pr-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] ${
                        isCurrent
                          ? 'bg-[#18181D] border-[#E11D48]/35'
                          : 'bg-[#121216]/90 border-white/[0.06] hover:bg-[#18181D] hover:border-white/[0.12]'
                      }`}
                    >
                      <ArtworkImage
                        src={track.cover}
                        alt={track.title}
                        accentColor={track.accentColor}
                        className="h-16 w-16 shrink-0"
                        loading="eager"
                      />
                      <div className="min-w-0 flex-1">
                        <p
                          className={`truncate text-sm font-semibold ${
                            isCurrent ? 'text-[#FF2E4C]' : 'text-zinc-100'
                          }`}
                        >
                          {track.title}
                        </p>
                        <p className="truncate text-xs text-zinc-400 mt-0.5">
                          {track.artist}
                        </p>
                      </div>

                      {isCurrent && isPlaying ? (
                        <EqualizerBars playing className="shrink-0 mr-1" />
                      ) : (
                        <span
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E11D48] text-white shadow-md opacity-0 translate-y-0.5 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-150"
                          aria-hidden="true"
                        >
                          {isCurrent && isPlaying ? (
                            <Pause className="h-4 w-4 fill-current" />
                          ) : (
                            <Play className="h-4 w-4 fill-current ml-0.5" />
                          )}
                        </span>
                      )}
                    </div>
                  );
                })}
          </div>
        </div>
      </section>

      {/* Trending in PH / OPM */}
      <section>
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              Trending in PH / OPM
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Most-played local indie, acoustic, and midnight tracks this week
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigateTo('explore')}
            className="text-xs font-medium text-zinc-400 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            See all
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {isLoadingTrending
            ? Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={`trend-skel-${idx}`}
                  className="flex flex-col rounded-xl bg-[#121216] border border-white/[0.06] p-3 animate-pulse"
                >
                  <div className="aspect-square w-full rounded-lg bg-[#1f1f26] mb-3" />
                  <div className="h-3.5 w-4/5 rounded bg-[#1f1f26]" />
                  <div className="h-3 w-3/5 rounded bg-[#18181D] mt-2" />
                  <div className="h-2.5 w-1/2 rounded bg-[#18181D] mt-2" />
                </div>
              ))
            : trendingTracks.map((track) => {
                const isCurrent = currentTrack.id === track.id;
                return (
                  <div
                    key={track.id}
                    className={`group flex flex-col rounded-xl bg-[#121216] border p-3 hover:bg-[#18181D] hover:border-white/[0.12] transition-colors ${
                      isCurrent ? 'border-[#E11D48]/35 bg-[#18181D]' : 'border-white/[0.06]'
                    }`}
                  >
                    <div className="relative aspect-square w-full overflow-hidden rounded-lg mb-3">
                      <button
                        type="button"
                        onClick={() => playTrack(track, trendingTracks)}
                        className="block w-full h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
                        aria-label={
                          isCurrent && isPlaying
                            ? `Pause ${track.title}`
                            : `Play ${track.title}`
                        }
                      >
                        <ArtworkImage
                          src={track.cover}
                          alt={track.title}
                          accentColor={track.accentColor}
                          className="h-full w-full transition-transform duration-300 group-hover:scale-105"
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => playTrack(track, trendingTracks)}
                        className={`absolute bottom-2 right-2 flex h-10 w-10 items-center justify-center rounded-full bg-[#E11D48] text-white shadow-lg shadow-black/50 transition-all duration-200 hover:bg-[#FF2E4C] hover:scale-105 ${
                          isCurrent && isPlaying
                            ? 'opacity-100 translate-y-0'
                            : 'opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0'
                        }`}
                        aria-label={
                          isCurrent && isPlaying
                            ? `Pause ${track.title}`
                            : `Play ${track.title}`
                        }
                      >
                        {isCurrent && isPlaying ? (
                          <Pause className="h-4 w-4 fill-current" />
                        ) : (
                          <Play className="h-4 w-4 fill-current ml-0.5" />
                        )}
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 min-w-0">
                      {isCurrent && (
                        <EqualizerBars
                          playing={isPlaying}
                          className="shrink-0 h-3 w-3"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => playTrack(track, trendingTracks)}
                        className={`truncate text-sm font-semibold text-left ${
                          isCurrent ? 'text-[#FF2E4C]' : 'text-zinc-100'
                        }`}
                      >
                        {track.title}
                      </button>
                    </div>

                    <p className="truncate text-xs text-zinc-400 mt-0.5">
                      {track.artist}
                    </p>

                    <p className="text-[11px] text-zinc-500 mt-1 tabular-nums">
                      {formatTime(track.duration)}
                    </p>
                  </div>
                );
              })}
        </div>
      </section>

      {/* Made for Quiet Hours (live OPM acoustic & chill tracks) */}
      <section>
        <div className="mb-5">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Made for Quiet Hours
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Acoustic and chill OPM songs for commutes, rain, and late nights
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {isLoadingQuiet
            ? Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={`quiet-skel-${idx}`}
                  className="flex flex-col rounded-xl bg-[#121216] border border-white/[0.06] p-3.5 animate-pulse"
                >
                  <div className="aspect-square w-full rounded-lg bg-[#1f1f26] mb-3.5" />
                  <div className="h-3.5 w-3/4 rounded bg-[#1f1f26]" />
                  <div className="h-3 w-1/2 rounded bg-[#18181D] mt-2" />
                  <div className="h-2.5 w-1/4 rounded bg-[#18181D] mt-2" />
                </div>
              ))
            : quietTracks.map((track) => {
                const isCurrent = currentTrack.id === track.id;
                return (
                  <div
                    key={track.id}
                    onClick={() => playTrack(track, quietTracks)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        playTrack(track, quietTracks);
                      }
                    }}
                    className={`group flex flex-col rounded-xl bg-[#121216] border p-3.5 hover:bg-[#18181D] hover:border-white/[0.12] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] ${
                      isCurrent ? 'border-[#E11D48]/35 bg-[#18181D]' : 'border-white/[0.06]'
                    }`}
                  >
                    <div className="relative aspect-square w-full overflow-hidden rounded-lg mb-3.5">
                      <ArtworkImage
                        src={track.cover}
                        alt={track.title}
                        accentColor={track.accentColor}
                        className="h-full w-full transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          playTrack(track, quietTracks);
                        }}
                        className={`absolute bottom-2.5 right-2.5 flex h-10 w-10 items-center justify-center rounded-full shadow-lg transition-all ${
                          isCurrent && isPlaying
                            ? 'bg-[#E11D48] text-white opacity-100 translate-y-0'
                            : 'bg-white text-[#09090B] opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 hover:bg-[#E11D48] hover:text-white'
                        }`}
                        aria-label={
                          isCurrent && isPlaying
                            ? `Pause ${track.title}`
                            : `Play ${track.title}`
                        }
                      >
                        {isCurrent && isPlaying ? (
                          <Pause className="h-4 w-4 fill-current" />
                        ) : (
                          <Play className="h-4 w-4 fill-current ml-0.5" />
                        )}
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5 min-w-0">
                      {isCurrent && (
                        <EqualizerBars
                          playing={isPlaying}
                          className="shrink-0 h-3 w-3"
                        />
                      )}
                      <h3
                        className={`truncate text-sm font-semibold ${
                          isCurrent ? 'text-[#FF2E4C]' : 'text-white'
                        }`}
                      >
                        {track.title}
                      </h3>
                    </div>
                    <p className="mt-1 truncate text-xs text-zinc-400">
                      {track.artist}
                    </p>
                    <p className="mt-1.5 text-[11px] text-zinc-500 tabular-nums">
                      {formatTime(track.duration)}
                    </p>
                  </div>
                );
              })}
        </div>
      </section>

      {/* Featured Artists (derived from live OPM tracks) */}
      <section>
        <div className="mb-5">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Featured Artists
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {isLoadingArtists
            ? Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={`artist-skel-${idx}`}
                  className="flex flex-col items-center text-center rounded-xl p-3 animate-pulse"
                >
                  <div className="aspect-square w-full max-w-[140px] rounded-full bg-[#1f1f26] mb-3" />
                  <div className="h-3.5 w-3/4 rounded bg-[#1f1f26]" />
                  <div className="h-2.5 w-1/2 rounded bg-[#18181D] mt-2" />
                </div>
              ))
            : featuredArtists.map((artist) => (
                <button
                  key={artist.name}
                  type="button"
                  onClick={() => {
                    setSearchQuery(artist.name);
                    navigateTo('search');
                  }}
                  className="group flex flex-col items-center text-center rounded-xl p-3 hover:bg-[#121216] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
                >
                  <div className="aspect-square w-full max-w-[140px] overflow-hidden rounded-full border border-white/[0.08] mb-3 shadow-lg">
                    <ArtworkImage
                      src={artist.cover}
                      alt={artist.name}
                      accentColor={artist.accentColor}
                      className="h-full w-full transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <span className="truncate w-full text-sm font-medium text-zinc-100 group-hover:text-white">
                    {artist.name}
                  </span>
                  <span className="text-xs text-zinc-500 mt-0.5">
                    OPM Artist
                  </span>
                </button>
              ))}
        </div>
      </section>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { Mic2, Play } from 'lucide-react';
import { EXPLORE_MOODS } from '../data/catalog';
import { usePlayer } from '../context/PlayerContext';
import type { Track } from '../types/music';
import { ArtworkImage } from '../components/ArtworkImage';
import { TrackRow } from '../components/TrackRow';

const DEFAULT_EXPLORE_QUERY = 'OPM hits Philippines';

const MOOD_QUERIES: Record<string, string> = {
  opm: 'OPM essentials hits Philippines',
  'late-night': 'OPM late night chill songs',
  acoustic: 'OPM acoustic chill songs',
  lofi: 'OPM lofi chill beats',
  rnb: 'OPM R&B soul songs',
  chill: 'OPM indie chill songs',
};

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
    artistId: 'live',
    album: 'MusickaPH Live',
    duration: t.durationSec || 180,
    cover: t.cover || '',
    accentColor: '#E11D48',
    genre: 'OPM',
    mood: 'Live',
    year: new Date().getFullYear(),
    plays: 'Live',
    bpm: 78,
    keyChordFreqs: [],
    lyrics: [],
  };
}

export const ExplorePage: React.FC = () => {
  const { playTrack, setLyricsOpen } = usePlayer();
  const [activeMood, setActiveMood] = useState<string>('all');
  const [tracks, setTracks] = useState<Track[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const query =
      activeMood === 'all'
        ? DEFAULT_EXPLORE_QUERY
        : (MOOD_QUERIES[activeMood] ?? DEFAULT_EXPLORE_QUERY);

    const loadTracks = async () => {
      setIsLoading(true);
      setFetchError(false);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const mapped = Array.isArray(data.tracks)
          ? (data.tracks as LiveSearchItem[])
              .map((t, idx) => mapApiTrack(t, idx))
              .filter((t): t is Track => Boolean(t))
          : [];
        setTracks(mapped);
      } catch (err: unknown) {
        if ((err as { name?: string })?.name !== 'AbortError') {
          setTracks([]);
          setFetchError(true);
        }
      } finally {
        setIsLoading(false);
      }
    };

    loadTracks();
    return () => controller.abort();
  }, [activeMood]);

  const featured = tracks[0] ?? null;

  return (
    <div className="space-y-9 pb-8">
      {/* Live Featured Spotlight Banner */}
      {isLoading && !featured ? (
        <section className="rounded-2xl border border-white/[0.08] bg-[#121216] p-6 sm:p-8 animate-pulse">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            <div className="h-36 w-36 sm:h-44 sm:w-44 shrink-0 rounded-xl bg-[#1f1f26]" />
            <div className="flex-1 space-y-3 max-w-xl">
              <div className="h-3 w-36 rounded bg-[#1f1f26]" />
              <div className="h-9 w-3/4 rounded bg-[#1f1f26]" />
              <div className="h-4 w-1/2 rounded bg-[#18181D]" />
              <div className="flex gap-3 pt-2">
                <div className="h-10 w-28 rounded-full bg-[#1f1f26]" />
                <div className="h-10 w-32 rounded-full bg-[#18181D]" />
              </div>
            </div>
          </div>
        </section>
      ) : featured ? (
        <section className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#121216]">
          <div
            className="absolute inset-0 opacity-35 blur-2xl scale-110 pointer-events-none"
            style={{
              backgroundImage: featured.cover ? `url(${featured.cover})` : undefined,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#09090B]/95 via-[#09090B]/80 to-[#09090B]/40 pointer-events-none" />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-6 p-6 sm:p-8">
            <div className="h-36 w-36 sm:h-44 sm:w-44 shrink-0 overflow-hidden rounded-xl border border-white/10 shadow-2xl">
              <ArtworkImage
                src={featured.cover}
                alt={featured.title}
                accentColor={featured.accentColor}
                className="h-full w-full"
                loading="eager"
              />
            </div>

            <div className="min-w-0 max-w-xl">
              <p className="text-xs font-medium text-[#FF2E4C]">
                {activeMood === 'all'
                  ? 'Featured Live OPM'
                  : `Featured · ${EXPLORE_MOODS.find((m) => m.id === activeMood)?.label ?? 'OPM'}`}
              </p>
              <h1 className="mt-1.5 text-3xl sm:text-4xl font-bold tracking-tight text-white line-clamp-2">
                {featured.title}
              </h1>
              <p className="mt-2 text-sm text-zinc-300 leading-relaxed">
                {featured.artist} · Streaming live on MusickaPH.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => playTrack(featured, tracks)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#E11D48] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#FF2E4C] transition-colors whitespace-nowrap"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Play Now</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playTrack(featured, tracks);
                    setLyricsOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2.5 text-sm font-medium text-white hover:bg-white/[0.12] transition-colors whitespace-nowrap"
                >
                  <Mic2 className="h-4 w-4" />
                  <span>Open Player</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* Mood & Sound Grid */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold tracking-tight text-white">
            Browse by Mood
          </h2>
          {activeMood !== 'all' && (
            <button
              type="button"
              onClick={() => setActiveMood('all')}
              className="text-xs font-medium text-[#FF2E4C] hover:underline"
            >
              Show all
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {EXPLORE_MOODS.map((mood) => {
            const isSelected = activeMood === mood.id;
            return (
              <button
                key={mood.id}
                type="button"
                onClick={() =>
                  setActiveMood((prev) => (prev === mood.id ? 'all' : mood.id))
                }
                className={`group relative aspect-[4/3] overflow-hidden rounded-xl border text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] ${
                  isSelected
                    ? 'border-[#E11D48] ring-1 ring-[#E11D48]/60'
                    : 'border-white/[0.08] hover:border-white/25'
                }`}
              >
                <ArtworkImage
                  src={mood.cover}
                  alt={mood.label}
                  accentColor={mood.accent}
                  className="absolute inset-0 h-full w-full transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/15" />
                <div className="relative z-10 flex h-full flex-col justify-end p-3">
                  <span className="text-sm font-semibold text-white">
                    {mood.label}
                  </span>
                  <span className="text-[11px] text-zinc-300 truncate">
                    {mood.subtitle}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Live Tracks */}
      <section>
        <div className="flex items-baseline justify-between mb-4">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold tracking-tight text-white">
              {activeMood === 'all'
                ? 'Live OPM Tracks'
                : (EXPLORE_MOODS.find((m) => m.id === activeMood)?.label ??
                  'Tracks')}
            </h2>
            <span className="rounded-full bg-[#E11D48]/15 border border-[#E11D48]/40 px-2 py-0.5 text-[10px] font-semibold text-[#FDA4AF]">
              LIVE
            </span>
          </div>
          {!isLoading && (
            <span className="text-xs text-zinc-500 tabular-nums">
              {tracks.length} songs
            </span>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={`explore-skel-${idx}`}
                className="flex items-center gap-3 rounded-lg bg-[#121216] border border-white/[0.06] px-3 py-2.5 animate-pulse"
              >
                <div className="h-10 w-10 rounded-md bg-[#1f1f26] shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-1/3 rounded bg-[#1f1f26]" />
                  <div className="h-3 w-1/4 rounded bg-[#18181D]" />
                </div>
                <div className="h-3 w-10 rounded bg-[#18181D]" />
              </div>
            ))}
          </div>
        ) : fetchError || tracks.length === 0 ? (
          <div className="rounded-xl border border-white/[0.08] bg-[#121216] px-6 py-12 text-center">
            <p className="text-sm font-medium text-white">
              {fetchError
                ? 'Unable to load live tracks right now'
                : 'No tracks found for this mood'}
            </p>
            <button
              type="button"
              onClick={() => setActiveMood('all')}
              className="mt-4 rounded-lg bg-[#E11D48] px-4 py-2 text-xs font-medium text-white hover:bg-[#FF2E4C] transition-colors"
            >
              Try OPM Hits
            </button>
          </div>
        ) : (
          <div className="space-y-1">
            {tracks.map((track, idx) => (
              <TrackRow
                key={track.id}
                track={track}
                index={idx}
                queueContext={tracks}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

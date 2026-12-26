import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, Play, Search, X } from 'lucide-react';
import { EXPLORE_MOODS } from '../data/catalog';
import { usePlayer } from '../context/PlayerContext';
import type { SearchFilter, Track } from '../types/music';
import { ArtworkImage } from '../components/ArtworkImage';
import { TrackRow } from '../components/TrackRow';

const FILTERS: { id: SearchFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'songs', label: 'Songs' },
  { id: 'artists', label: 'Artists' },
  { id: 'playlists', label: 'Playlists' },
];

const MOOD_QUERIES: Record<string, string> = {
  opm: 'OPM essentials hits',
  'late-night': 'OPM late night chill',
  acoustic: 'OPM acoustic songs',
  lofi: 'OPM lofi chill',
  rnb: 'OPM R&B soul',
  chill: 'OPM indie chill',
};

const DEFAULT_QUERY = 'OPM trending 2026';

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

export const SearchPage: React.FC = () => {
  const {
    searchQuery,
    setSearchQuery,
    queue,
    playlists,
    playPlaylist,
    openPlaylist,
  } = usePlayer();
  const [activeFilter, setActiveFilter] = useState<SearchFilter>('all');
  const [defaultLiveTracks, setDefaultLiveTracks] = useState<Track[]>([]);
  const [liveTracks, setLiveTracks] = useState<Track[]>([]);
  const [isSearchingLive, setIsSearchingLive] = useState(false);
  const [isLoadingDefault, setIsLoadingDefault] = useState(true);
  const [searchError, setSearchError] = useState(false);

  const trimmedQuery = searchQuery.trim();
  const q = trimmedQuery.toLowerCase();

  // Load default live OPM tracks when search input is empty
  useEffect(() => {
    const controller = new AbortController();

    const loadDefault = async () => {
      setIsLoadingDefault(true);
      setSearchError(false);
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(DEFAULT_QUERY)}`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error('Live search unavailable');
        const data = await res.json();
        const mapped = Array.isArray(data.tracks)
          ? (data.tracks as LiveSearchItem[])
              .map((t, idx) => mapApiTrack(t, idx))
              .filter((t): t is Track => Boolean(t))
          : [];
        setDefaultLiveTracks(mapped);
      } catch (err: unknown) {
        if ((err as { name?: string })?.name !== 'AbortError') {
          setDefaultLiveTracks([]);
          setSearchError(true);
        }
      } finally {
        setIsLoadingDefault(false);
      }
    };

    loadDefault();
    return () => controller.abort();
  }, []);

  // Debounced live search via /api/search when user enters a query
  useEffect(() => {
    if (!trimmedQuery || trimmedQuery.length < 2) {
      setLiveTracks([]);
      setIsSearchingLive(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearchingLive(true);
      setSearchError(false);
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmedQuery)}`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error('Live search unavailable');
        const data = await res.json();
        const mapped = Array.isArray(data.tracks)
          ? (data.tracks as LiveSearchItem[])
              .map((t, idx) => mapApiTrack(t, idx))
              .filter((t): t is Track => Boolean(t))
          : [];
        setLiveTracks(mapped);
      } catch (err: unknown) {
        if ((err as { name?: string })?.name !== 'AbortError') {
          setLiveTracks([]);
          setSearchError(true);
        }
      } finally {
        setIsSearchingLive(false);
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [trimmedQuery]);

  // Fallback to live queue items only if default API fetch hasn't returned yet
  const fallbackLiveQueue = useMemo(
    () => queue.filter((t) => !t.id.startsWith('trk-')),
    [queue]
  );

  const activeTracks = useMemo(() => {
    if (trimmedQuery.length >= 2) return liveTracks;
    if (defaultLiveTracks.length > 0) return defaultLiveTracks;
    return fallbackLiveQueue;
  }, [trimmedQuery, liveTracks, defaultLiveTracks, fallbackLiveQueue]);

  // Derive real unique artists directly from active live tracks
  const matchingArtists = useMemo(() => {
    const seen = new Set<string>();
    const list: { name: string; cover: string; accentColor: string }[] = [];
    for (const track of activeTracks) {
      const name = track.artist.trim();
      const key = name.toLowerCase();
      if (!name || key === 'unknown artist' || seen.has(key)) continue;
      seen.add(key);
      list.push({
        name,
        cover: track.cover,
        accentColor: track.accentColor,
      });
      if (list.length >= 6) break;
    }
    return list;
  }, [activeTracks]);

  const matchingPlaylists = useMemo(() => {
    const userPlaylists = playlists.filter(
      (p) => p.isCustom || (p.id === 'pl-liked' && p.trackIds.length > 0)
    );
    if (!q) return userPlaylists;
    return userPlaylists.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.curator.toLowerCase().includes(q)
    );
  }, [q, playlists]);

  const showSongs = activeFilter === 'all' || activeFilter === 'songs';
  const showArtists = activeFilter === 'all' || activeFilter === 'artists';
  const showPlaylists = activeFilter === 'all' || activeFilter === 'playlists';

  const isLoading =
    (trimmedQuery.length >= 2 && isSearchingLive) ||
    (trimmedQuery.length < 2 && isLoadingDefault && activeTracks.length === 0);

  const hasAnyResults =
    (showSongs && activeTracks.length > 0) ||
    (showArtists && matchingArtists.length > 0) ||
    (showPlaylists && matchingPlaylists.length > 0);

  return (
    <div className="space-y-7 pb-8">
      <section>
        <h1 className="text-3xl font-bold tracking-tight text-white">Search</h1>
        <div className="relative mt-4 max-w-xl">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search any song, artist, or OPM track..."
            aria-label="Search music catalog"
            className="w-full rounded-xl border border-white/[0.1] bg-[#121216] py-3 pl-10 pr-10 text-sm text-white placeholder:text-zinc-500 focus:border-[#E11D48] focus:outline-none focus:ring-1 focus:ring-[#E11D48]/40 transition-colors"
          />
          {isSearchingLive ? (
            <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#E11D48] animate-spin" />
          ) : searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md text-zinc-400 hover:text-white"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        <div className="mt-4 flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
          {FILTERS.map((f) => {
            const isSelected = activeFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setActiveFilter(f.id)}
                className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] ${
                  isSelected
                    ? 'bg-white text-[#09090B]'
                    : 'bg-[#18181D] text-zinc-300 border border-white/[0.08] hover:bg-white/[0.1] hover:text-white'
                }`}
                aria-pressed={isSelected}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold text-zinc-300 mb-3">
          Quick Search
        </h2>
        <div className="flex flex-wrap gap-2">
          {EXPLORE_MOODS.map((m) => {
            const moodQuery = MOOD_QUERIES[m.id] ?? `OPM ${m.label}`;
            const isSelected =
              trimmedQuery.toLowerCase() === moodQuery.toLowerCase();
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSearchQuery(moodQuery)}
                className={`rounded-lg border px-3 py-1.5 text-xs transition-colors ${
                  isSelected
                    ? 'border-[#E11D48] bg-[#E11D48]/15 text-white'
                    : 'border-white/[0.08] bg-[#121216] text-zinc-300 hover:border-[#E11D48]/50 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </section>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={`search-skel-${idx}`}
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
      ) : !hasAnyResults ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#121216] px-6 py-14 text-center">
          <p className="text-base font-semibold text-white">
            {searchError
              ? 'Unable to load live OPM tracks right now'
              : trimmedQuery
                ? `No results found for “${searchQuery}”`
                : 'No live tracks available'}
          </p>
          <p className="mt-1.5 text-xs text-zinc-400">
            {searchError
              ? 'Please check your connection and try again.'
              : 'Try a Quick Search mood above or search for another OPM artist.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setActiveFilter('all');
            }}
            className="mt-4 rounded-lg bg-[#E11D48] px-4 py-2 text-xs font-medium text-white hover:bg-[#FF2E4C] transition-colors"
          >
            Reset search
          </button>
        </div>
      ) : (
        <div className="space-y-9">
          {showSongs && activeTracks.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-3">
                <h2 className="text-lg font-bold text-white">
                  {trimmedQuery.length >= 2 ? 'Songs' : 'Trending OPM'}
                </h2>
                <span className="rounded-full bg-[#E11D48]/15 border border-[#E11D48]/40 px-2 py-0.5 text-[10px] font-semibold text-[#FDA4AF]">
                  LIVE
                </span>
              </div>
              <div className="space-y-1">
                {(activeFilter === 'all' && trimmedQuery.length < 2
                  ? activeTracks.slice(0, 10)
                  : activeTracks
                ).map((track, idx) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    index={idx}
                    queueContext={activeTracks}
                  />
                ))}
              </div>
            </section>
          )}

          {showArtists && matchingArtists.length > 0 && (
            <section>
              <h2 className="text-lg font-bold text-white mb-4">Artists</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                {matchingArtists.map((artist) => (
                  <button
                    key={artist.name}
                    type="button"
                    onClick={() => setSearchQuery(artist.name)}
                    className="group flex flex-col items-center text-center rounded-xl bg-[#121216] border border-white/[0.06] p-3.5 hover:bg-[#18181D] transition-colors"
                  >
                    <div className="aspect-square w-full max-w-[120px] overflow-hidden rounded-full border border-white/10 mb-3">
                      <ArtworkImage
                        src={artist.cover}
                        alt={artist.name}
                        accentColor={artist.accentColor}
                        className="h-full w-full group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <span className="truncate w-full text-sm font-semibold text-white">
                      {artist.name}
                    </span>
                    <span className="text-xs text-zinc-400 mt-0.5">
                      OPM Artist
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {showPlaylists && matchingPlaylists.length > 0 && (
            <section>
              <h2 className="text-lg font-bold text-white mb-4">
                Your Playlists
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {matchingPlaylists.map((pl) => (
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
                    className="group flex items-center gap-3.5 rounded-xl bg-[#121216] border border-white/[0.06] p-3 hover:bg-[#18181D] transition-colors cursor-pointer"
                  >
                    <div className="relative h-16 w-16 shrink-0 rounded-lg overflow-hidden">
                      <ArtworkImage
                        src={pl.cover}
                        alt={pl.title}
                        accentColor={pl.accentColor}
                        className="h-full w-full"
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
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">
                        {pl.title}
                      </p>
                      <p className="truncate text-xs text-zinc-400 mt-0.5 tabular-nums">
                        {pl.trackIds.length} songs · {pl.curator}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, Play, Search, X } from 'lucide-react';
import { ARTISTS, EXPLORE_MOODS, TRACKS } from '../data/catalog';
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

export const SearchPage: React.FC = () => {
  const {
    searchQuery,
    setSearchQuery,
    playlists,
    playPlaylist,
    openPlaylist,
    openArtist,
  } = usePlayer();
  const [activeFilter, setActiveFilter] = useState<SearchFilter>('all');
  const [liveTracks, setLiveTracks] = useState<Track[]>([]);
  const [isSearchingLive, setIsSearchingLive] = useState(false);

  const q = searchQuery.trim().toLowerCase();

  // Debounced live search via /api/search
  useEffect(() => {
    const query = searchQuery.trim();
    if (!query || query.length < 2) {
      setLiveTracks([]);
      setIsSearchingLive(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearchingLive(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error('Live search unavailable');
        const data = await res.json();
        if (Array.isArray(data.tracks)) {
          const mapped: Track[] = data.tracks.map((t: any) => ({
            id: t.id,
            title: t.title,
            artist: t.artist,
            artistId: 'live',
            album: 'MusickaPH Live',
            duration: t.durationSec || 180,
            cover: t.cover || TRACKS[0].cover,
            accentColor: '#E11D48',
            genre: 'OPM / Stream',
            mood: 'Live',
            year: new Date().getFullYear(),
            plays: 'Live',
            lyrics: [],
          }));
          setLiveTracks(mapped);
        }
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          setLiveTracks([]);
        }
      } finally {
        setIsSearchingLive(false);
      }
    }, 400);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  const matchingTracks = useMemo(() => {
    if (!q) return TRACKS;
    if (liveTracks.length > 0) return liveTracks;
    return TRACKS.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q) ||
        t.genre.toLowerCase().includes(q) ||
        t.mood.toLowerCase().includes(q)
    );
  }, [q, liveTracks]);

  const matchingArtists = useMemo(() => {
    if (!q) return ARTISTS;
    return ARTISTS.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.genre.toLowerCase().includes(q) ||
        a.origin.toLowerCase().includes(q)
    );
  }, [q]);

  const matchingPlaylists = useMemo(() => {
    if (!q) return playlists;
    return playlists.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.curator.toLowerCase().includes(q)
    );
  }, [q, playlists]);

  const showSongs = activeFilter === 'all' || activeFilter === 'songs';
  const showArtists = activeFilter === 'all' || activeFilter === 'artists';
  const showPlaylists = activeFilter === 'all' || activeFilter === 'playlists';

  const hasAnyResults =
    (showSongs && matchingTracks.length > 0) ||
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

      {!q && activeFilter === 'all' && (
        <section>
          <h2 className="text-sm font-semibold text-zinc-300 mb-3">
            Quick Search
          </h2>
          <div className="flex flex-wrap gap-2">
            {EXPLORE_MOODS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSearchQuery(m.label.split(' ')[0])}
                className="rounded-lg border border-white/[0.08] bg-[#121216] px-3 py-1.5 text-xs text-zinc-300 hover:border-[#E11D48]/50 hover:text-white transition-colors"
              >
                {m.label}
              </button>
            ))}
          </div>
        </section>
      )}

      {!hasAnyResults ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#121216] px-6 py-14 text-center">
          <p className="text-base font-semibold text-white">
            No results found for &ldquo;{searchQuery}&rdquo;
          </p>
          <p className="mt-1.5 text-xs text-zinc-400">
            Try searching for &ldquo;OPM&rdquo;, &ldquo;Ulan&rdquo;,
            &ldquo;Kael&rdquo;, or &ldquo;Acoustic&rdquo;.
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
          {showSongs && matchingTracks.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-3">
                <h2 className="text-lg font-bold text-white">Songs</h2>
                {liveTracks.length > 0 && (
                  <span className="rounded-full bg-[#E11D48]/15 border border-[#E11D48]/40 px-2 py-0.5 text-[10px] font-semibold text-[#FDA4AF]">
                    LIVE
                  </span>
                )}
              </div>
              <div className="space-y-1">
                {(activeFilter === 'all' && !q
                  ? matchingTracks.slice(0, 6)
                  : matchingTracks
                ).map((track, idx) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    index={idx}
                    queueContext={matchingTracks}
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
                    key={artist.id}
                    type="button"
                    onClick={() => openArtist(artist.id)}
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
                      {artist.genre}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {showPlaylists && matchingPlaylists.length > 0 && (
            <section>
              <h2 className="text-lg font-bold text-white mb-4">Playlists</h2>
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
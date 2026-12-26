import React from 'react';
import { Pause, Play } from 'lucide-react';
import { ARTISTS, TRACKS, getTrackById } from '../data/catalog';
import { usePlayer } from '../context/PlayerContext';
import type { Track } from '../types/music';
import { getGreeting } from '../utils/format';
import { ArtworkImage } from '../components/ArtworkImage';
import { EqualizerBars } from '../components/EqualizerBars';

export const HomePage: React.FC = () => {
  const {
    currentTrack,
    isPlaying,
    recentTrackIds,
    playlists,
    playTrack,
    playPlaylist,
    openPlaylist,
    openArtist,
    navigateTo,
  } = usePlayer();

  const recentTracks = recentTrackIds
    .map((id) => getTrackById(id))
    .filter((t): t is Track => Boolean(t))
    .slice(0, 6);

  const trendingTracks = TRACKS.slice(0, 6);
  const editorialPlaylists = playlists.filter((p) => !p.isCustom && p.id !== 'pl-liked');

  return (
    <div className="space-y-10 pb-8">
      {/* Greeting header */}
      <section>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
          {getGreeting()}
        </h1>
        <p className="mt-1.5 text-sm text-zinc-400">
          Pure music. Zero noise. Pick up where you left off.
        </p>

        {/* Quick-access grid */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {recentTracks.map((track) => {
            const isCurrent = currentTrack.id === track.id;
            return (
              <div
                key={track.id}
                onClick={() => playTrack(track, TRACKS)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    playTrack(track, TRACKS);
                  }
                }}
                className={`group flex items-center gap-3.5 rounded-lg overflow-hidden border transition-colors cursor-pointer pr-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] ${
                  isCurrent
                    ? 'bg-[#18181D] border-[#E11D48]/35'
                    : 'bg-[#121216] border-white/[0.06] hover:bg-[#18181D] hover:border-white/[0.12]'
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
          {trendingTracks.map((track) => {
            const isCurrent = currentTrack.id === track.id;
            return (
              <div
                key={track.id}
                className="group flex flex-col rounded-xl bg-[#121216] border border-white/[0.06] p-3 hover:bg-[#18181D] hover:border-white/[0.12] transition-colors"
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

                <button
                  type="button"
                  onClick={() => playTrack(track, trendingTracks)}
                  className={`truncate text-sm font-semibold text-left ${
                    isCurrent ? 'text-[#FF2E4C]' : 'text-zinc-100'
                  }`}
                >
                  {track.title}
                </button>
                <button
                  type="button"
                  onClick={() => openArtist(track.artistId)}
                  className="truncate text-xs text-zinc-400 hover:text-zinc-200 text-left mt-0.5 transition-colors"
                >
                  {track.artist}
                </button>
                <p className="text-[11px] text-zinc-500 mt-1 tabular-nums">
                  {track.plays} plays · {track.year}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Curated Playlists */}
      <section>
        <div className="mb-5">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Made for Quiet Hours
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Hand-sequenced playlists for commutes, rain, and late nights
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {editorialPlaylists.map((pl) => (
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
              className="group flex flex-col rounded-xl bg-[#121216] border border-white/[0.06] p-3.5 hover:bg-[#18181D] hover:border-white/[0.12] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
            >
              <div className="relative aspect-square w-full overflow-hidden rounded-lg mb-3.5">
                <ArtworkImage
                  src={pl.cover}
                  alt={pl.title}
                  accentColor={pl.accentColor}
                  className="h-full w-full transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    playPlaylist(pl.id);
                  }}
                  className="absolute bottom-2.5 right-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#09090B] shadow-lg opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 hover:bg-[#E11D48] hover:text-white transition-all"
                  aria-label={`Play ${pl.title}`}
                >
                  <Play className="h-4 w-4 fill-current ml-0.5" />
                </button>
              </div>
              <h3 className="truncate text-sm font-semibold text-white">
                {pl.title}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs text-zinc-400 leading-relaxed">
                {pl.description}
              </p>
              <p className="mt-2 text-[11px] text-zinc-500 tabular-nums">
                {pl.trackIds.length} songs · {pl.curator}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Artists */}
      <section>
        <div className="mb-5">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Featured Artists
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {ARTISTS.map((artist) => (
            <button
              key={artist.id}
              type="button"
              onClick={() => openArtist(artist.id)}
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
                {artist.genre}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};

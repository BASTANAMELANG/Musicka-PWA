import React from 'react';
import { Play, Shuffle } from 'lucide-react';
import { ARTISTS, TRACKS, getArtistById } from '../data/catalog';
import { usePlayer } from '../context/PlayerContext';
import { ArtworkImage } from '../components/ArtworkImage';
import { TrackRow } from '../components/TrackRow';

export const ArtistPage: React.FC = () => {
  const {
    selectedArtistId,
    playTrack,
    openArtist,
    toggleShuffle,
    isShuffled,
    navigateTo,
  } = usePlayer();

  const artist = selectedArtistId ? getArtistById(selectedArtistId) : undefined;

  if (!artist) {
    return (
      <div className="py-16 text-center">
        <p className="text-zinc-400 text-sm">Artist not found.</p>
        <button
          type="button"
          onClick={() => navigateTo('home')}
          className="mt-4 rounded-lg bg-[#18181D] px-4 py-2 text-xs font-medium text-white"
        >
          Back to Home
        </button>
      </div>
    );
  }

  const artistTracks = TRACKS.filter((t) => t.artistId === artist.id);
  const moreArtists = ARTISTS.filter((a) => a.id !== artist.id).slice(0, 5);

  return (
    <div className="space-y-9 pb-8">
      {/* Artist Header */}
      <section className="flex flex-col sm:flex-row sm:items-end gap-6">
        <div className="h-40 w-40 sm:h-48 sm:w-48 shrink-0 overflow-hidden rounded-full border border-white/10 shadow-2xl">
          <ArtworkImage
            src={artist.cover}
            alt={artist.name}
            accentColor={artist.accentColor}
            className="h-full w-full"
            loading="eager"
          />
        </div>

        <div className="min-w-0 max-w-2xl">
          <p className="text-xs font-medium text-[#FF2E4C]">
            {artist.genre} · {artist.origin}
          </p>
          <h1 className="mt-1 text-3xl sm:text-5xl font-bold tracking-tight text-white">
            {artist.name}
          </h1>
          <p className="mt-3 text-sm text-zinc-400 leading-relaxed">
            {artist.bio}
          </p>
          <p className="mt-2 text-xs text-zinc-500 tabular-nums">
            {artist.monthlyListeners} monthly listeners
          </p>

          <div className="mt-5 flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (artistTracks[0]) playTrack(artistTracks[0], artistTracks);
              }}
              className="inline-flex items-center gap-2 rounded-full bg-[#E11D48] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#FF2E4C] transition-colors"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Play</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (!isShuffled) toggleShuffle();
                if (artistTracks[0]) playTrack(artistTracks[0], artistTracks);
              }}
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#18181D] px-5 py-2.5 text-sm font-medium text-zinc-200 hover:text-white transition-colors"
            >
              <Shuffle className="h-4 w-4" />
              <span>Shuffle</span>
            </button>
          </div>
        </div>
      </section>

      {/* Artist Tracks */}
      <section>
        <h2 className="text-xl font-bold tracking-tight text-white mb-4">
          Popular Tracks
        </h2>
        <div className="space-y-1">
          {artistTracks.map((track, idx) => (
            <TrackRow
              key={track.id}
              track={track}
              index={idx}
              queueContext={artistTracks}
            />
          ))}
        </div>
      </section>

      {/* Related Artists */}
      <section>
        <h2 className="text-lg font-bold tracking-tight text-white mb-4">
          Listeners Also Like
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {moreArtists.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => openArtist(a.id)}
              className="group flex flex-col items-center text-center rounded-xl p-3 hover:bg-[#121216] transition-colors"
            >
              <div className="aspect-square w-full max-w-[120px] overflow-hidden rounded-full border border-white/[0.08] mb-2.5">
                <ArtworkImage
                  src={a.cover}
                  alt={a.name}
                  accentColor={a.accentColor}
                  className="h-full w-full group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <span className="truncate w-full text-sm font-medium text-zinc-100 group-hover:text-white">
                {a.name}
              </span>
              <span className="text-xs text-zinc-500 mt-0.5">{a.genre}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};

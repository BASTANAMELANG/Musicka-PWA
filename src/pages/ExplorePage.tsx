import React, { useMemo, useState } from 'react';
import { Mic2, Play } from 'lucide-react';
import { EXPLORE_MOODS, TRACKS } from '../data/catalog';
import { usePlayer } from '../context/PlayerContext';
import { ArtworkImage } from '../components/ArtworkImage';
import { TrackRow } from '../components/TrackRow';

export const ExplorePage: React.FC = () => {
  const { playTrack, setLyricsOpen } = usePlayer();
  const [activeMood, setActiveMood] = useState<string>('all');

  const featured = TRACKS[0];

  const filteredTracks = useMemo(() => {
    if (activeMood === 'all') return TRACKS;
    return TRACKS.filter((t) => t.mood === activeMood);
  }, [activeMood]);

  return (
    <div className="space-y-9 pb-8">
      {/* Editorial Spotlight Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#121216]">
        <div
          className="absolute inset-0 opacity-35 blur-2xl scale-110 pointer-events-none"
          style={{
            backgroundImage: `url(${featured.cover})`,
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
              Featured Single · {featured.genre}
            </p>
            <h1 className="mt-1.5 text-3xl sm:text-4xl font-bold tracking-tight text-white">
              {featured.title}
            </h1>
            <p className="mt-2 text-sm text-zinc-300 leading-relaxed">
              {featured.artist} · {featured.album} · {featured.year}. Warm
              monsoon textures and hushed late-night hooks curated for quiet
              listening.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => playTrack(featured, TRACKS)}
                className="inline-flex items-center gap-2 rounded-full bg-[#E11D48] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#FF2E4C] transition-colors whitespace-nowrap"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Play Now</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playTrack(featured, TRACKS);
                  setLyricsOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2.5 text-sm font-medium text-white hover:bg-white/[0.12] transition-colors whitespace-nowrap"
              >
                <Mic2 className="h-4 w-4" />
                <span>Open Lyrics</span>
              </button>
            </div>
          </div>
        </div>
      </section>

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

      {/* Filtered Tracks */}
      <section>
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="text-xl font-bold tracking-tight text-white">
            {activeMood === 'all'
              ? 'All Tracks'
              : EXPLORE_MOODS.find((m) => m.id === activeMood)?.label ?? 'Tracks'}
          </h2>
          <span className="text-xs text-zinc-500 tabular-nums">
            {filteredTracks.length} songs
          </span>
        </div>

        <div className="space-y-1">
          {filteredTracks.map((track, idx) => (
            <TrackRow
              key={track.id}
              track={track}
              index={idx}
              queueContext={filteredTracks}
            />
          ))}
        </div>
      </section>
    </div>
  );
};

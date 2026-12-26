export interface LyricLine {
  time: number; // seconds
  text: string;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  artistId: string;
  album: string;
  genre: string;
  mood: 'chill' | 'late-night' | 'acoustic' | 'opm' | 'lofi' | 'rnb' | 'Live';
  year: number;
  duration: number; // seconds
  plays: string;
  cover: string;
  accentColor: string; // used for subtle ambient radial glow in Now Playing
  bpm: number;
  keyChordFreqs: number[][]; // soft chord progression for Web Audio ambient synth
  lyrics: LyricLine[];
}

export interface Artist {
  id: string;
  name: string;
  genre: string;
  monthlyListeners: string;
  origin: string;
  bio: string;
  cover: string;
  accentColor: string;
}

export interface Playlist {
  id: string;
  title: string;
  description: string;
  cover: string;
  accentColor: string;
  trackIds: string[];
  isCustom?: boolean;
  curator: string;
}

export type RepeatMode = 'off' | 'all' | 'one';

export type SleepTimerOption = 'off' | '15m' | '30m' | '1h' | 'end-of-track';

export type ViewType =
  | 'home'
  | 'explore'
  | 'search'
  | 'library'
  | 'playlist'
  | 'artist';

export type SearchFilter = 'all' | 'songs' | 'artists' | 'playlists';

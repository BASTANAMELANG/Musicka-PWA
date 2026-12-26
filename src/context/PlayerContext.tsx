import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  INITIAL_PLAYLISTS,
  TRACKS,
  getTrackById,
} from '../data/catalog';
import type {
  Playlist,
  RepeatMode,
  SleepTimerOption,
  Track,
  ViewType,
} from '../types/music';
import { audioEngine } from '../utils/audioEngine';

export const APP_VERSION = 'v2.0.0';
const STORAGE_KEY = 'musickaph_storage_v2';
const LEGACY_STORAGE_KEY = 'musickaph_state_v2';

const LIKED_PLAYLIST_BASE: Playlist =
  INITIAL_PLAYLISTS.find((p) => p.id === 'pl-liked') ?? {
    id: 'pl-liked',
    title: 'Liked Songs',
    description: 'Your personal collection of saved OPM tracks.',
    cover: TRACKS[0].cover,
    accentColor: '#E11D48',
    trackIds: [],
    curator: 'You',
  };

interface PersistedState {
  likedTrackIds: string[];
  recentTrackIds: string[];
  customPlaylists: Playlist[];
  savedTracks: Record<string, Track>;
  volume: number;
  soundEnabled: boolean;
  lastTrackId: string;
}

function safeReadStorage(key: string): string | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function safeWriteStorage(key: string, value: string): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // ignore storage quota or privacy-mode errors
  }
}

function loadPersistedState(): PersistedState {
  try {
    const raw =
      safeReadStorage(STORAGE_KEY) ?? safeReadStorage(LEGACY_STORAGE_KEY);
    if (!raw) throw new Error('empty');
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const savedTracks =
      parsed.savedTracks && typeof parsed.savedTracks === 'object'
        ? parsed.savedTracks
        : {};
    const likedTrackIds = Array.isArray(parsed.likedTrackIds)
      ? parsed.likedTrackIds.filter((id) => typeof id === 'string')
      : [];
    const recentTrackIds = Array.isArray(parsed.recentTrackIds)
      ? parsed.recentTrackIds.filter((id) => typeof id === 'string')
      : [];
    const customPlaylists = Array.isArray(parsed.customPlaylists)
      ? parsed.customPlaylists
      : [];
    return {
      likedTrackIds,
      recentTrackIds,
      customPlaylists,
      savedTracks,
      volume:
        typeof parsed.volume === 'number' &&
        parsed.volume >= 0 &&
        parsed.volume <= 1
          ? parsed.volume
          : 0.72,
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      lastTrackId:
        typeof parsed.lastTrackId === 'string' &&
        (savedTracks[parsed.lastTrackId] || getTrackById(parsed.lastTrackId))
          ? parsed.lastTrackId
          : TRACKS[0].id,
    };
  } catch {
    return {
      likedTrackIds: [],
      recentTrackIds: [],
      customPlaylists: [],
      savedTracks: {},
      volume: 0.72,
      soundEnabled: true,
      lastTrackId: TRACKS[0].id,
    };
  }
}

interface PlayerContextValue {
  // Playback state
  currentTrack: Track;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  queue: Track[];
  isShuffled: boolean;
  repeatMode: RepeatMode;
  volume: number;
  isMuted: boolean;
  soundEnabled: boolean;

  // Sleep timer
  sleepTimerMode: SleepTimerOption;
  sleepTimerRemainingSec: number | null;
  setSleepTimer: (mode: SleepTimerOption) => void;

  // Library & history
  likedTrackIds: string[];
  recentTrackIds: string[];
  playlists: Playlist[];

  // UI & navigation state
  activeView: ViewType;
  selectedPlaylistId: string | null;
  selectedArtistId: string | null;
  searchQuery: string;
  isLyricsOpen: boolean;
  isQueueOpen: boolean;
  isVinylMode: boolean;
  addToPlaylistTrack: Track | null;
  isCreatePlaylistOpen: boolean;
  toastMessage: string | null;

  // Actions
  playTrack: (track: Track, newQueue?: Track[]) => void;
  playPlaylist: (playlistId: string, startIndex?: number) => void;
  setQueue: (tracks: Track[]) => void;
  hydrateLiveQueue: (tracks: Track[]) => void;
  togglePlayPause: () => void;
  playNext: () => void;
  playPrevious: () => void;
  seekTo: (time: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  toggleSound: () => void;

  toggleLike: (trackId: string, track?: Track) => void;
  isLiked: (trackId: string) => boolean;
  resolveTrack: (trackId: string) => Track | undefined;
  addToQueue: (track: Track) => void;
  playNextInQueue: (track: Track) => void;
  moveQueueItem: (trackId: string, direction: 'up' | 'down') => void;
  removeFromQueue: (trackId: string) => void;
  clearUpcomingQueue: () => void;

  createPlaylist: (title: string, description?: string) => Playlist;
  deletePlaylist: (playlistId: string) => void;
  addTrackToPlaylist: (playlistId: string, trackId: string, track?: Track) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;

  exportLibraryData: () => void;
  importLibraryData: (rawJson: string) => boolean;
  clearCacheAndResetApp: () => Promise<void>;

  navigateTo: (view: ViewType) => void;
  openPlaylist: (playlistId: string) => void;
  openArtist: (artistId: string) => void;
  setSearchQuery: (q: string) => void;
  setLyricsOpen: (open: boolean) => void;
  setQueueOpen: (open: boolean) => void;
  toggleVinylMode: () => void;
  setAddToPlaylistTrack: (track: Track | null) => void;
  setCreatePlaylistOpen: (open: boolean) => void;
  showToast: (message: string) => void;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

export const PlayerProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const initial = useMemo(() => loadPersistedState(), []);

  const [currentTrack, setCurrentTrack] = useState<Track>(
    () =>
      initial.savedTracks[initial.lastTrackId] ??
      getTrackById(initial.lastTrackId) ??
      TRACKS[0]
  );
  const [queue, setQueueState] = useState<Track[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isShuffled, setIsShuffled] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('off');
  const [volume, setVolumeState] = useState(initial.volume);
  const [isMuted, setIsMuted] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(initial.soundEnabled);

  const [likedTrackIds, setLikedTrackIds] = useState<string[]>(
    initial.likedTrackIds
  );
  const [recentTrackIds, setRecentTrackIds] = useState<string[]>(
    initial.recentTrackIds
  );
  const [customPlaylists, setCustomPlaylists] = useState<Playlist[]>(
    initial.customPlaylists
  );
  const [savedTracks, setSavedTracks] = useState<Record<string, Track>>(
    initial.savedTracks
  );

  const [activeView, setActiveView] = useState<ViewType>('home');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(
    null
  );
  const [selectedArtistId, setSelectedArtistId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLyricsOpen, setLyricsOpen] = useState(false);
  const [isQueueOpen, setQueueOpen] = useState(false);
  const [isVinylMode, setIsVinylMode] = useState(false);
  const [addToPlaylistTrack, setAddToPlaylistTrack] = useState<Track | null>(
    null
  );
  const [isCreatePlaylistOpen, setCreatePlaylistOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [sleepTimerMode, setSleepTimerMode] =
    useState<SleepTimerOption>('off');
  const [sleepTimerRemainingSec, setSleepTimerRemainingSec] = useState<
    number | null
  >(null);

  const toastTimerRef = useRef<number | null>(null);
  const retryTimerRef = useRef<number | null>(null);
  const currentTimeRef = useRef(currentTime);
  currentTimeRef.current = currentTime;
  const currentTrackRef = useRef(currentTrack);
  currentTrackRef.current = currentTrack;
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;
  const sleepTimerModeRef = useRef(sleepTimerMode);
  sleepTimerModeRef.current = sleepTimerMode;
  const hasUserSelectedRef = useRef(false);

  const setQueue = useCallback((tracks: Track[]) => {
    setQueueState(tracks);
  }, []);

  const hydrateLiveQueue = useCallback((tracks: Track[]) => {
    if (!Array.isArray(tracks) || tracks.length === 0) return;
    const active = currentTrackRef.current;
    const isCurrentLive = !active.id.startsWith('trk-');
    if (isPlayingRef.current && isCurrentLive) return;
    if (hasUserSelectedRef.current) return;

    setQueueState(tracks);
    if (!isCurrentLive && !isPlayingRef.current) {
      setCurrentTrack(tracks[0]);
      setCurrentTime(0);
      currentTimeRef.current = 0;
    }
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  }, []);

  // Build unified playlists (Liked Songs + user custom playlists only — zero mock editorial playlists)
  const playlists = useMemo<Playlist[]>(() => {
    const likedPl: Playlist = {
      ...LIKED_PLAYLIST_BASE,
      trackIds: likedTrackIds,
    };
    return [likedPl, ...customPlaylists];
  }, [likedTrackIds, customPlaylists]);

  const resolveTrack = useCallback(
    (trackId: string): Track | undefined => {
      return (
        savedTracks[trackId] ??
        (currentTrack.id === trackId ? currentTrack : undefined) ??
        (addToPlaylistTrack?.id === trackId ? addToPlaylistTrack : undefined) ??
        queue.find((t) => t.id === trackId) ??
        getTrackById(trackId)
      );
    },
    [savedTracks, currentTrack, addToPlaylistTrack, queue]
  );

  // Persist user preferences & library to localStorage safely
  useEffect(() => {
    const payload: PersistedState = {
      likedTrackIds,
      recentTrackIds,
      customPlaylists,
      savedTracks,
      volume,
      soundEnabled,
      lastTrackId: currentTrack.id,
    };
    safeWriteStorage(STORAGE_KEY, JSON.stringify(payload));
  }, [
    likedTrackIds,
    recentTrackIds,
    customPlaylists,
    savedTracks,
    volume,
    soundEnabled,
    currentTrack.id,
  ]);

  // Sync audio engine properties
  useEffect(() => {
    audioEngine.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    audioEngine.setMuted(isMuted);
  }, [isMuted]);

  useEffect(() => {
    audioEngine.setEnabled(soundEnabled);
  }, [soundEnabled]);

  // Smooth playback helpers
  const getNextTrack = useCallback(
    (fromTrack: Track): Track | null => {
      if (queue.length === 0) return null;
      if (isShuffled && queue.length > 1) {
        const candidates = queue.filter((t) => t.id !== fromTrack.id);
        return candidates[Math.floor(Math.random() * candidates.length)];
      }
      const idx = queue.findIndex((t) => t.id === fromTrack.id);
      if (idx === -1) return queue[0];
      if (idx < queue.length - 1) return queue[idx + 1];
      if (repeatMode === 'all') return queue[0];
      return queue[0];
    },
    [queue, isShuffled, repeatMode]
  );

  const pushRecent = useCallback((track: Track) => {
    setSavedTracks((prev) =>
      prev[track.id] ? prev : { ...prev, [track.id]: track }
    );
    setRecentTrackIds((prev) =>
      [track.id, ...prev.filter((id) => id !== track.id)].slice(0, 10)
    );
  }, []);

  const playNext = useCallback(() => {
    if (repeatMode === 'one') {
      currentTimeRef.current = 0;
      setCurrentTime(0);
      audioEngine.seek(0);
      setIsPlaying(true);
      return;
    }
    const next = getNextTrack(currentTrack);
    if (!next) return;
    setCurrentTrack(next);
    currentTimeRef.current = 0;
    setCurrentTime(0);
    pushRecent(next);
    setIsPlaying(true);
  }, [repeatMode, getNextTrack, currentTrack, pushRecent]);

  const playPrevious = useCallback(() => {
    if (currentTimeRef.current > 4) {
      currentTimeRef.current = 0;
      setCurrentTime(0);
      audioEngine.seek(0);
      return;
    }
    if (queue.length === 0) return;
    const idx = queue.findIndex((t) => t.id === currentTrack.id);
    const prevIdx = idx <= 0 ? queue.length - 1 : idx - 1;
    const prevTrack = queue[prevIdx];
    setCurrentTrack(prevTrack);
    currentTimeRef.current = 0;
    setCurrentTime(0);
    pushRecent(prevTrack);
    setIsPlaying(true);
  }, [queue, currentTrack.id, pushRecent]);

  // Start / pause playback with one automatic retry before skipping unavailable track
  useEffect(() => {
    if (retryTimerRef.current) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }

    if (!isPlaying) {
      try {
        audioEngine.pause();
      } catch {
        // ignore pause errors
      }
      return;
    }

    let cancelled = false;
    const attemptPlay = (attempt: number) => {
      if (cancelled) return;
      try {
        audioEngine.start(currentTrack, currentTimeRef.current);
      } catch {
        if (attempt === 0) {
          retryTimerRef.current = window.setTimeout(() => {
            attemptPlay(1);
          }, 300);
        } else {
          showToast('Track unavailable, skipping...');
          retryTimerRef.current = window.setTimeout(() => {
            if (!cancelled) playNext();
          }, 400);
        }
      }
    };

    attemptPlay(0);

    return () => {
      cancelled = true;
      if (retryTimerRef.current) {
        window.clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
    };
  }, [isPlaying, currentTrack, playNext, showToast]);

  // Sleep timer configuration & countdown
  const setSleepTimer = useCallback(
    (mode: SleepTimerOption) => {
      setSleepTimerMode(mode);
      if (mode === 'off') {
        setSleepTimerRemainingSec(null);
        showToast('Sleep timer off');
      } else if (mode === '15m') {
        setSleepTimerRemainingSec(15 * 60);
        showToast('Sleep timer set for 15 minutes');
      } else if (mode === '30m') {
        setSleepTimerRemainingSec(30 * 60);
        showToast('Sleep timer set for 30 minutes');
      } else if (mode === '1h') {
        setSleepTimerRemainingSec(60 * 60);
        showToast('Sleep timer set for 1 hour');
      } else {
        setSleepTimerRemainingSec(null);
        showToast('Sleep timer: end of current track');
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (
      sleepTimerMode === 'off' ||
      sleepTimerMode === 'end-of-track' ||
      sleepTimerRemainingSec === null
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setSleepTimerRemainingSec((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          setIsPlaying(false);
          setSleepTimerMode('off');
          showToast('Sleep timer ended — playback paused');
          return null;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [sleepTimerMode, sleepTimerRemainingSec !== null, showToast]);

  useEffect(() => {
    if (!isPlaying) return;
    let lastTick = performance.now();
    const interval = window.setInterval(() => {
      const now = performance.now();
      const delta = (now - lastTick) / 1000;
      lastTick = now;
      const next = currentTimeRef.current + delta;

      if (next >= currentTrack.duration) {
        if (sleepTimerModeRef.current === 'end-of-track') {
          currentTimeRef.current = 0;
          setCurrentTime(0);
          setIsPlaying(false);
          setSleepTimerMode('off');
          setSleepTimerRemainingSec(null);
          showToast('Sleep timer ended — playback paused');
          return;
        }
        if (repeatMode === 'one') {
          currentTimeRef.current = 0;
          setCurrentTime(0);
          audioEngine.seek(0);
          return;
        }
        const idx = queue.findIndex((t) => t.id === currentTrack.id);
        const isLast = queue.length > 0 && idx === queue.length - 1;
        if (queue.length === 0 || (isLast && repeatMode === 'off' && !isShuffled)) {
          currentTimeRef.current = 0;
          setCurrentTime(0);
          setIsPlaying(false);
          return;
        }
        const nextTrack = getNextTrack(currentTrack);
        if (nextTrack) {
          currentTimeRef.current = 0;
          setCurrentTrack(nextTrack);
          setCurrentTime(0);
          pushRecent(nextTrack);
          return;
        }
        currentTimeRef.current = 0;
        setCurrentTime(0);
        setIsPlaying(false);
        return;
      }

      currentTimeRef.current = next;
      setCurrentTime(next);
    }, 100);
    return () => window.clearInterval(interval);
  }, [
    isPlaying,
    currentTrack,
    repeatMode,
    queue,
    isShuffled,
    getNextTrack,
    pushRecent,
    showToast,
  ]);

  const playTrack = useCallback(
    (track: Track, newQueue?: Track[]) => {
      hasUserSelectedRef.current = true;
      if (newQueue && newQueue.length > 0) {
        setQueueState(newQueue);
      } else if (!queue.some((t) => t.id === track.id)) {
        setQueueState((prev) => [track, ...prev]);
      }

      if (currentTrack.id === track.id) {
        setIsPlaying((prev) => !prev);
      } else {
        setCurrentTrack(track);
        currentTimeRef.current = 0;
        setCurrentTime(0);
        pushRecent(track);
        setIsPlaying(true);
      }
    },
    [queue, currentTrack.id, pushRecent]
  );

  const playPlaylist = useCallback(
    (playlistId: string, startIndex = 0) => {
      const pl = playlists.find((p) => p.id === playlistId);
      if (!pl) return;
      const tracks = pl.trackIds
        .map((id) => resolveTrack(id))
        .filter((t): t is Track => Boolean(t));
      if (tracks.length === 0) {
        showToast('This playlist is empty');
        return;
      }
      hasUserSelectedRef.current = true;
      const chosen = tracks[startIndex] ?? tracks[0];
      setQueueState(tracks);
      setCurrentTrack(chosen);
      currentTimeRef.current = 0;
      setCurrentTime(0);
      pushRecent(chosen);
      setIsPlaying(true);
    },
    [playlists, resolveTrack, pushRecent, showToast]
  );

  const togglePlayPause = useCallback(() => {
    setIsPlaying((prev) => !prev);
  }, []);

  const seekTo = useCallback(
    (time: number) => {
      const clamped = Math.max(0, Math.min(currentTrack.duration, time));
      setCurrentTime(clamped);
      audioEngine.seek(clamped);
    },
    [currentTrack.duration]
  );

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVolumeState(clamped);
    if (clamped > 0) setIsMuted(false);
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const toggleShuffle = useCallback(() => {
    setIsShuffled((prev) => {
      showToast(!prev ? 'Shuffle enabled' : 'Shuffle off');
      return !prev;
    });
  }, [showToast]);

  const cycleRepeat = useCallback(() => {
    setRepeatMode((prev) => {
      const next = prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off';
      showToast(
        next === 'off'
          ? 'Repeat off'
          : next === 'all'
            ? 'Repeat all'
            : 'Repeat current track'
      );
      return next;
    });
  }, [showToast]);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      showToast(!prev ? 'Ambient audio enabled' : 'Silent timer mode');
      return !prev;
    });
  }, [showToast]);

  const toggleLike = useCallback(
    (trackId: string, explicitTrack?: Track) => {
      const track = explicitTrack ?? resolveTrack(trackId);
      setLikedTrackIds((prev) => {
        const exists = prev.includes(trackId);
        if (exists) {
          showToast(
            track ? `Removed "${track.title}" from Liked Songs` : 'Removed from Liked Songs'
          );
          return prev.filter((id) => id !== trackId);
        }
        if (track) {
          setSavedTracks((cur) => ({ ...cur, [trackId]: track }));
        }
        showToast(
          track ? `Saved "${track.title}" to Liked Songs` : 'Saved to Liked Songs'
        );
        return [trackId, ...prev];
      });
    },
    [resolveTrack, showToast]
  );

  const isLiked = useCallback(
    (trackId: string) => likedTrackIds.includes(trackId),
    [likedTrackIds]
  );

  const addToQueue = useCallback(
    (track: Track) => {
      setQueueState((prev) => {
        const filtered = prev.filter((t) => t.id !== track.id);
        return [...filtered, track];
      });
      showToast(`Added "${track.title}" to queue`);
    },
    [showToast]
  );

  const playNextInQueue = useCallback(
    (track: Track) => {
      setQueueState((prev) => {
        const filtered = prev.filter((t) => t.id !== track.id);
        const curIdx = filtered.findIndex((t) => t.id === currentTrack.id);
        if (curIdx === -1) return [track, ...filtered];
        const copy = [...filtered];
        copy.splice(curIdx + 1, 0, track);
        return copy;
      });
      showToast(`Playing "${track.title}" next`);
    },
    [currentTrack.id, showToast]
  );

  const moveQueueItem = useCallback(
    (trackId: string, direction: 'up' | 'down') => {
      setQueueState((prev) => {
        const idx = prev.findIndex((t) => t.id === trackId);
        if (idx === -1) return prev;
        const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= prev.length) return prev;
        // Keep currentTrack anchored cleanly when moving inside upcoming items
        const copy = [...prev];
        const [item] = copy.splice(idx, 1);
        copy.splice(targetIdx, 0, item);
        return copy;
      });
    },
    []
  );

  const removeFromQueue = useCallback((trackId: string) => {
    setQueueState((prev) => prev.filter((t) => t.id !== trackId));
  }, []);

  const clearUpcomingQueue = useCallback(() => {
    setQueueState([currentTrack]);
    showToast('Cleared upcoming queue');
  }, [currentTrack, showToast]);

  const createPlaylist = useCallback(
    (title: string, description = ''): Playlist => {
      const cleanTitle = title.trim() || 'Untitled Playlist';
      const covers = [
        TRACKS[5].cover,
        TRACKS[0].cover,
        TRACKS[2].cover,
        TRACKS[3].cover,
        TRACKS[4].cover,
      ];
      const newPl: Playlist = {
        id: `pl-custom-${Date.now()}`,
        title: cleanTitle,
        description:
          description.trim() || 'Personal curated playlist on MusickaPH.',
        cover: covers[customPlaylists.length % covers.length],
        accentColor: '#E11D48',
        trackIds: [],
        isCustom: true,
        curator: 'You',
      };
      setCustomPlaylists((prev) => [...prev, newPl]);
      showToast(`Created "${cleanTitle}"`);
      return newPl;
    },
    [customPlaylists.length, showToast]
  );

  const deletePlaylist = useCallback(
    (playlistId: string) => {
      setCustomPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
      if (selectedPlaylistId === playlistId) {
        setActiveView('library');
        setSelectedPlaylistId(null);
      }
      showToast('Playlist deleted');
    },
    [selectedPlaylistId, showToast]
  );

  const addTrackToPlaylist = useCallback(
    (playlistId: string, trackId: string, explicitTrack?: Track) => {
      const trackObj = explicitTrack ?? resolveTrack(trackId);
      if (trackObj) {
        setSavedTracks((cur) => ({ ...cur, [trackId]: trackObj }));
      }
      if (playlistId === 'pl-liked') {
        if (!likedTrackIds.includes(trackId)) toggleLike(trackId, trackObj);
        return;
      }
      const pl = customPlaylists.find((p) => p.id === playlistId);
      if (!pl) return;
      if (pl.trackIds.includes(trackId)) {
        showToast(`Already in "${pl.title}"`);
        return;
      }
      setCustomPlaylists((prev) =>
        prev.map((p) =>
          p.id === playlistId ? { ...p, trackIds: [...p.trackIds, trackId] } : p
        )
      );
      showToast(`Added to "${pl.title}"`);
    },
    [customPlaylists, likedTrackIds, resolveTrack, toggleLike, showToast]
  );

  const removeTrackFromPlaylist = useCallback(
    (playlistId: string, trackId: string) => {
      if (playlistId === 'pl-liked') {
        setLikedTrackIds((prev) => prev.filter((id) => id !== trackId));
        showToast('Removed from Liked Songs');
        return;
      }
      setCustomPlaylists((prev) =>
        prev.map((p) =>
          p.id === playlistId
            ? { ...p, trackIds: p.trackIds.filter((id) => id !== trackId) }
            : p
        )
      );
      showToast('Removed from playlist');
    },
    [showToast]
  );

  const navigateTo = useCallback((view: ViewType) => {
    setActiveView(view);
    if (view !== 'playlist') setSelectedPlaylistId(null);
    if (view !== 'artist') setSelectedArtistId(null);
    setLyricsOpen(false);
  }, []);

  const openPlaylist = useCallback((playlistId: string) => {
    setSelectedPlaylistId(playlistId);
    setActiveView('playlist');
    setLyricsOpen(false);
  }, []);

  const openArtist = useCallback((artistId: string) => {
    setSelectedArtistId(artistId);
    setActiveView('artist');
    setLyricsOpen(false);
  }, []);

  const toggleVinylMode = useCallback(() => {
    setIsVinylMode((prev) => !prev);
  }, []);

  const exportLibraryData = useCallback(() => {
    try {
      const payload = {
        app: 'MusickaPH',
        version: APP_VERSION,
        exportedAt: new Date().toISOString(),
        likedTrackIds,
        recentTrackIds,
        customPlaylists,
        savedTracks,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `musickaph-library-${APP_VERSION}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Library exported as JSON');
    } catch {
      showToast('Unable to export library');
    }
  }, [likedTrackIds, recentTrackIds, customPlaylists, savedTracks, showToast]);

  const importLibraryData = useCallback(
    (rawJson: string): boolean => {
      try {
        const parsed = JSON.parse(rawJson) as Partial<PersistedState>;
        if (!parsed || typeof parsed !== 'object') {
          showToast('Invalid library backup file');
          return false;
        }
        const nextSaved =
          parsed.savedTracks && typeof parsed.savedTracks === 'object'
            ? parsed.savedTracks
            : {};
        const nextLiked = Array.isArray(parsed.likedTrackIds)
          ? parsed.likedTrackIds.filter((id) => typeof id === 'string')
          : [];
        const nextRecent = Array.isArray(parsed.recentTrackIds)
          ? parsed.recentTrackIds
              .filter((id) => typeof id === 'string')
              .slice(0, 10)
          : [];
        const nextPlaylists = Array.isArray(parsed.customPlaylists)
          ? parsed.customPlaylists.filter(
              (p): p is Playlist =>
                Boolean(p && typeof p.id === 'string' && typeof p.title === 'string' && Array.isArray(p.trackIds))
            )
          : [];

        setSavedTracks((prev) => ({ ...prev, ...nextSaved }));
        setLikedTrackIds(nextLiked);
        setRecentTrackIds(nextRecent);
        setCustomPlaylists(nextPlaylists);
        showToast('Library imported successfully');
        return true;
      } catch {
        showToast('Failed to parse library JSON');
        return false;
      }
    },
    [showToast]
  );

  const clearCacheAndResetApp = useCallback(async () => {
    try {
      if (typeof window !== 'undefined' && 'caches' in window) {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((k) => window.caches.delete(k)));
      }
      if (
        typeof navigator !== 'undefined' &&
        'serviceWorker' in navigator
      ) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      try {
        window.localStorage.removeItem(STORAGE_KEY);
        window.localStorage.removeItem(LEGACY_STORAGE_KEY);
        window.localStorage.removeItem('musickaph_state_v1');
      } catch {
        // ignore storage removal errors
      }
      window.location.reload();
    } catch {
      window.location.reload();
    }
  }, []);

  // Global PC desktop keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable ||
          Boolean(target.closest('[contenteditable="true"]')));

      if (e.key === 'Escape') {
        setLyricsOpen(false);
        setQueueOpen(false);
        setAddToPlaylistTrack(null);
        setCreatePlaylistOpen(false);
        return;
      }
      if (isInput) return;

      const lower = e.key.toLowerCase();
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlayPause();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekTo(currentTimeRef.current + 5);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekTo(currentTimeRef.current - 5);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setVolume(volume + 0.1);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setVolume(volume - 0.1);
      } else if (lower === 'l' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setLyricsOpen((prev) => !prev);
      } else if (lower === 'l' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        toggleLike(currentTrackRef.current.id, currentTrackRef.current);
      } else if (lower === 'm' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        toggleMute();
      } else if (lower === 'n' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        playNext();
      } else if (lower === 'p' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        playPrevious();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    togglePlayPause,
    seekTo,
    setVolume,
    volume,
    toggleLike,
    toggleMute,
    playNext,
    playPrevious,
  ]);

  // Update browser tab title when playing
  useEffect(() => {
    if (isPlaying) {
      document.title = `${currentTrack.title} · ${currentTrack.artist} — MusickaPH`;
    } else {
      document.title = 'MusickaPH — Pure music. Zero noise.';
    }
  }, [isPlaying, currentTrack]);

  // Lock screen & notification controls (Media Session API)
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return;
    }

    const session = navigator.mediaSession;
    try {
      const artworkUrl = currentTrack.cover.startsWith('http')
        ? currentTrack.cover
        : new URL(currentTrack.cover, window.location.origin).href;

      session.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: currentTrack.album,
        artwork: [
          {
            src: artworkUrl,
            sizes: '512x512',
            type: 'image/png',
          },
        ],
      });
    } catch {
      // ignore invalid artwork URL or unsupported MediaMetadata environments
    }

    try {
      session.setActionHandler('play', () => setIsPlaying(true));
      session.setActionHandler('pause', () => setIsPlaying(false));
      session.setActionHandler('previoustrack', () => playPrevious());
      session.setActionHandler('nexttrack', () => playNext());
    } catch {
      // ignore unsupported action handlers
    }

    return () => {
      try {
        session.setActionHandler('play', null);
        session.setActionHandler('pause', null);
        session.setActionHandler('previoustrack', null);
        session.setActionHandler('nexttrack', null);
      } catch {
        // ignore cleanup errors
      }
    };
  }, [currentTrack, playNext, playPrevious]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return;
    }
    try {
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
    } catch {
      // ignore
    }
  }, [isPlaying]);

  const value: PlayerContextValue = {
    currentTrack,
    isPlaying,
    currentTime,
    duration: currentTrack.duration,
    queue,
    isShuffled,
    repeatMode,
    volume,
    isMuted,
    soundEnabled,
    sleepTimerMode,
    sleepTimerRemainingSec,
    setSleepTimer,
    likedTrackIds,
    recentTrackIds,
    playlists,
    activeView,
    selectedPlaylistId,
    selectedArtistId,
    searchQuery,
    isLyricsOpen,
    isQueueOpen,
    isVinylMode,
    addToPlaylistTrack,
    isCreatePlaylistOpen,
    toastMessage,
    playTrack,
    playPlaylist,
    setQueue,
    hydrateLiveQueue,
    togglePlayPause,
    playNext,
    playPrevious,
    seekTo,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    toggleSound,
    toggleLike,
    isLiked,
    resolveTrack,
    addToQueue,
    playNextInQueue,
    moveQueueItem,
    removeFromQueue,
    clearUpcomingQueue,
    createPlaylist,
    deletePlaylist,
    addTrackToPlaylist,
    removeTrackFromPlaylist,
    exportLibraryData,
    importLibraryData,
    clearCacheAndResetApp,
    navigateTo,
    openPlaylist,
    openArtist,
    setSearchQuery,
    setLyricsOpen,
    setQueueOpen,
    toggleVinylMode,
    setAddToPlaylistTrack,
    setCreatePlaylistOpen,
    showToast,
  };

  return (
    <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>
  );
};

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used inside PlayerProvider');
  return ctx;
}

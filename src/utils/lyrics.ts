import type { LyricLine } from '../types/music';

export type LyricsMode = 'synced' | 'plain' | 'none';

export interface ParsedLyricsResult {
  mode: LyricsMode;
  syncedLines: LyricLine[];
  plainLines: string[];
  matchedTrack?: string;
  matchedArtist?: string;
}

interface LrcLibSearchItem {
  id: number;
  trackName?: string;
  artistName?: string;
  duration?: number;
  instrumental?: boolean;
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
}

const NOISE_TAG_PATTERN =
  /[\(\[\{]\s*(?:official(?:\s+(?:music|lyric|lyrics|audio|visualizer|video|hd|4k|mv|version))?|music\s+video|lyric(?:s)?(?:\s+video)?|audio(?:\s+only)?|visualizer|live(?:\s+(?:at|from|in|session|performance|version|video))?|mv|hd|4k|hq|explicit|clean(?:\s+version)?|full\s+(?:song|audio|track|video)|prod\.?\s*by\b[^)\]}]*|feat\.?\b[^)\]}]*|ft\.?\b[^)\]}]*|with\s+lyrics|karaoke|instrumental|remastered(?:\s+\d{4})?|original\s+mix|radio\s+edit|studio\s+session|wish\s+107\.5\s+bus|cozy\s+cove)\s*[\)\]\}]/gi;

const TRAILING_NOISE_PATTERN =
  /\s*(?:\||•|—|–|-)\s*(?:official(?:\s+(?:music|lyric|lyrics|audio|visualizer|video|mv))?|lyrics?(?:\s+video)?|audio(?:\s+only)?|visualizer|live(?:\s+(?:at|from|in|session|performance))?|mv|wish\s+107\.5\s+bus|cozy\s+cove|music\s+video|4k|hd).*$/i;

const FEAT_SUFFIX_PATTERN = /\s+(?:feat\.?|ft\.?|featuring)\s+.+$/i;

const ARTIST_NOISE_PATTERN = /\s*(?:-\s*topic|vevo|official(?:\s+channel)?)\s*$/i;

const LRC_TIMESTAMP_PATTERN = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;

export function cleanTrackTitle(rawTitle: string): string {
  let cleaned = (rawTitle || '').trim();
  if (!cleaned) return '';

  // Remove bracketed/parenthesized video/audio noise tags (run twice for nested/adjacent tags)
  cleaned = cleaned.replace(NOISE_TAG_PATTERN, ' ');
  cleaned = cleaned.replace(NOISE_TAG_PATTERN, ' ');

  // Remove trailing pipe/dash suffixes like "| Official Video" or "- Lyrics"
  cleaned = cleaned.replace(TRAILING_NOISE_PATTERN, '');

  // Strip trailing feat./ft. credits
  cleaned = cleaned.replace(FEAT_SUFFIX_PATTERN, '');

  // Collapse whitespace and trim stray surrounding separators
  cleaned = cleaned.replace(/\s+/g, ' ').replace(/^[\s\-–—|•]+|[\s\-–—|•]+$/g, '').trim();

  return cleaned || rawTitle.trim();
}

export function cleanArtistName(rawArtist: string): string {
  let cleaned = (rawArtist || '').trim();
  if (!cleaned) return '';

  if (/^unknown\s+artist$/i.test(cleaned)) return '';

  cleaned = cleaned.replace(ARTIST_NOISE_PATTERN, '');
  cleaned = cleaned.replace(FEAT_SUFFIX_PATTERN, '');

  // If multiple artists are comma-separated (e.g. "Artist A, Artist B"), keep primary
  if (cleaned.includes(',')) {
    cleaned = cleaned.split(',')[0].trim();
  }

  cleaned = cleaned.replace(/\s+/g, ' ').trim();
  return cleaned;
}

export function parseLrc(lrcText: string): LyricLine[] {
  if (!lrcText || !lrcText.trim()) return [];

  const parsed: LyricLine[] = [];
  const rawLines = lrcText.split(/\r?\n/);

  for (const rawLine of rawLines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Collect all timestamps on this line (supports multi-tag lines like [00:12.00][01:02.00] text)
    const timestamps: number[] = [];
    LRC_TIMESTAMP_PATTERN.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = LRC_TIMESTAMP_PATTERN.exec(line)) !== null) {
      const minutes = parseInt(match[1], 10);
      const seconds = parseInt(match[2], 10);
      const fracRaw = match[3] || '';
      const fraction = fracRaw
        ? parseInt(fracRaw, 10) / Math.pow(10, fracRaw.length)
        : 0;
      const totalSeconds = minutes * 60 + seconds + fraction;
      if (Number.isFinite(totalSeconds)) {
        timestamps.push(totalSeconds);
      }
    }

    if (timestamps.length === 0) continue;

    // Strip all timestamp tags to isolate the lyric text
    const text = line.replace(LRC_TIMESTAMP_PATTERN, '').trim();
    if (!text) continue;

    for (const time of timestamps) {
      parsed.push({ time, text });
    }
  }

  parsed.sort((a, b) => a.time - b.time);
  return parsed;
}

export function parsePlainLyrics(plainText: string): string[] {
  if (!plainText || !plainText.trim()) return [];
  return plainText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function pickBestCandidate(
  items: LrcLibSearchItem[],
  targetDurationSec: number
): LrcLibSearchItem | null {
  if (!Array.isArray(items) || items.length === 0) return null;

  const scoreDuration = (item: LrcLibSearchItem) => {
    if (!targetDurationSec || targetDurationSec <= 0 || !item.duration) {
      return Number.MAX_SAFE_INTEGER;
    }
    return Math.abs(item.duration - targetDurationSec);
  };

  const withSynced = items
    .filter((item) => Boolean(item.syncedLyrics && item.syncedLyrics.trim()))
    .sort((a, b) => scoreDuration(a) - scoreDuration(b));

  if (withSynced.length > 0) return withSynced[0];

  const withPlain = items
    .filter((item) => Boolean(item.plainLyrics && item.plainLyrics.trim()))
    .sort((a, b) => scoreDuration(a) - scoreDuration(b));

  if (withPlain.length > 0) return withPlain[0];

  return null;
}

const EMPTY_RESULT: ParsedLyricsResult = {
  mode: 'none',
  syncedLines: [],
  plainLines: [],
};

const lyricsCache = new Map<string, ParsedLyricsResult>();

export async function fetchLiveLyrics(
  title: string,
  artist: string,
  durationSec: number,
  signal: AbortSignal
): Promise<ParsedLyricsResult> {
  const cleanTitle = cleanTrackTitle(title);
  const cleanArtist = cleanArtistName(artist);

  if (!cleanTitle) return EMPTY_RESULT;

  const cacheKey = `${cleanTitle.toLowerCase()}::${cleanArtist.toLowerCase()}`;
  const cached = lyricsCache.get(cacheKey);
  if (cached) return cached;

  const url = `https://lrclib.net/api/search?track_name=${encodeURIComponent(cleanTitle)}&artist_name=${encodeURIComponent(cleanArtist)}`;
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`LRCLIB returned status ${response.status}`);
  }

  const data = (await response.json()) as LrcLibSearchItem[];
  const best = pickBestCandidate(data, durationSec);

  if (!best) {
    lyricsCache.set(cacheKey, EMPTY_RESULT);
    return EMPTY_RESULT;
  }

  if (best.syncedLyrics) {
    const syncedLines = parseLrc(best.syncedLyrics);
    if (syncedLines.length > 0) {
      const result: ParsedLyricsResult = {
        mode: 'synced',
        syncedLines,
        plainLines: [],
        matchedTrack: best.trackName,
        matchedArtist: best.artistName,
      };
      lyricsCache.set(cacheKey, result);
      return result;
    }
  }

  if (best.plainLyrics) {
    const plainLines = parsePlainLyrics(best.plainLyrics);
    if (plainLines.length > 0) {
      const result: ParsedLyricsResult = {
        mode: 'plain',
        syncedLines: [],
        plainLines,
        matchedTrack: best.trackName,
        matchedArtist: best.artistName,
      };
      lyricsCache.set(cacheKey, result);
      return result;
    }
  }

  lyricsCache.set(cacheKey, EMPTY_RESULT);
  return EMPTY_RESULT;
}

// api/search.ts
import type { VercelRequest, VercelResponse } from '@vercel/node';

const MAX_DURATION_SEC = 15 * 60; // 15-min filter

function parseDurationToSeconds(durationStr?: string): number {
  if (!durationStr) return 0;
  const parts = durationStr.split(':').map(Number);
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const q = String(req.query.q || '').trim();
  if (!q) {
    return res.status(400).json({ error: 'Missing query parameter ?q=' });
  }

  try {
    const response = await fetch('https://music.youtube.com/youtubei/v1/search?prettyPrint=false', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Origin: 'https://music.youtube.com',
        Referer: 'https://music.youtube.com/',
      },
      body: JSON.stringify({
        context: {
          client: {
            clientName: 'WEB_REMIX',
            clientVersion: '1.20240724.01.00',
            hl: 'en',
            gl: 'PH',
          },
        },
        query: q,
        params: 'EgWKAQIIAWoKEAMQBBAJEAoQBQ%3D%3D', // Filter: Songs only
      }),
    });

    if (!response.ok) {
      throw new Error(`Upstream error: ${response.status}`);
    }

    const data = await response.json();
    const sections =
      data?.contents?.tabbedSearchResultsRenderer?.tabs?.[0]?.tabRenderer?.content
        ?.sectionListRenderer?.contents || [];

    const tracks: any[] = [];

    for (const section of sections) {
      const items = section?.musicShelfRenderer?.contents || [];
      for (const item of items) {
        const renderer = item?.musicResponsiveListItemRenderer;
        if (!renderer) continue;

        const videoId =
          renderer?.playlistItemData?.videoId ||
          renderer?.overlay?.musicItemThumbnailOverlayRenderer?.content?.musicPlayButtonRenderer
            ?.playNavigationEndpoint?.watchEndpoint?.videoId;

        if (!videoId) continue;

        const title =
          renderer?.flexColumns?.[0]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs?.[0]
            ?.text || 'Unknown Title';

        const secondColRuns =
          renderer?.flexColumns?.[1]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs || [];

        const artist = secondColRuns?.[0]?.text || 'Unknown Artist';
        const durationRun = secondColRuns.find((r: any) => /^\d{1,2}:\d{2}(:\d{2})?$/.test(r.text));
        const durationText = durationRun?.text || '3:00';
        const durationSec = parseDurationToSeconds(durationText);

        // Enforce 15-min music-only filter
        if (durationSec > MAX_DURATION_SEC) continue;

        const thumbnails =
          renderer?.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails || [];
        const rawThumb = thumbnails[thumbnails.length - 1]?.url || '';
        const cover = rawThumb
          ? rawThumb.replace(/=w\d+-h\d+/, '=w512-h512')
          : '';

        tracks.push({
          id: videoId,
          title,
          artist,
          duration: durationText,
          durationSec,
          cover,
        });
      }
    }

    return res.status(200).json({ query: q, count: tracks.length, tracks });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Search failed' });
  }
}
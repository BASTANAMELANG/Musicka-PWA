// api/stream.ts
import type { VercelRequest, VercelResponse } from '@vercel/node';

const PIPED_INSTANCES = [
  'https://pipedapi.kavin.rocks',
  'https://pipedapi.tokhmi.xyz',
  'https://pipedapi.moomoo.me',
  'https://api-piped.mha.fi',
];

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const id = String(req.query.id || '').trim();
  if (!id) {
    return res.status(400).json({ error: 'Missing query parameter ?id=' });
  }

  let lastError = 'All stream instances failed';

  for (const instance of PIPED_INSTANCES) {
    try {
      const response = await fetch(`${instance}/streams/${encodeURIComponent(id)}`, {
        headers: {
          'User-Agent': 'MusickaPH-PWA/1.0',
        },
        signal: AbortSignal.timeout(6000),
      });

      if (!response.ok) {
        lastError = `${instance} returned ${response.status}`;
        continue;
      }

      const data = await response.json();
      const audioStreams: any[] = data?.audioStreams || [];

      // Prefer m4a (audio/mp4) for best browser compatibility (Safari/Chrome/Edge), sorted by bitrate
      const sorted = audioStreams
        .filter((s) => s.url)
        .sort((a, b) => {
          const aM4a = String(a.mimeType || '').includes('mp4') ? 1 : 0;
          const bM4a = String(b.mimeType || '').includes('mp4') ? 1 : 0;
          if (aM4a !== bM4a) return bM4a - aM4a;
          return (b.bitrate || 0) - (a.bitrate || 0);
        });

      const best = sorted[0];
      if (!best?.url) {
        lastError = `No audio stream found on ${instance}`;
        continue;
      }

      return res.status(200).json({
        id,
        title: data?.title || '',
        uploader: data?.uploader || '',
        duration: data?.duration || 0,
        audioUrl: best.url,
        mimeType: best.mimeType || 'audio/mp4',
        bitrate: best.bitrate || 0,
      });
    } catch (err: any) {
      lastError = err?.message || lastError;
    }
  }

  return res.status(502).json({ error: lastError });
}
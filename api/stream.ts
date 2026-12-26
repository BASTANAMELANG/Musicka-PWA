// api/stream.ts
import type { VercelRequest, VercelResponse } from '@vercel/node';

const INVIDIOUS_INSTANCES = [
  'https://inv.nadeko.net',
  'https://invidious.nerdvpn.de',
  'https://yewtu.be',
];

const PIPED_INSTANCES = [
  'https://pipedapi.kavin.rocks',
  'https://pipedapi.adminforge.de',
  'https://pipedapi.in.projectsegfau.lt',
];

async function tryInnerTube(id: string) {
  const res = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'com.google.android.youtube/19.09.37 (Linux; U; Android 11) gzip',
    },
    body: JSON.stringify({
      videoId: id,
      context: {
        client: {
          clientName: 'ANDROID',
          clientVersion: '19.09.37',
          androidSdkVersion: 30,
          hl: 'en',
          gl: 'PH',
        },
      },
    }),
    signal: AbortSignal.timeout(4500),
  });

  if (!res.ok) throw new Error(`InnerTube ${res.status}`);
  const data = await res.json();
  const formats: any[] = data?.streamingData?.adaptiveFormats || [];

  const audio = formats
    .filter((f) => String(f.mimeType || '').startsWith('audio/') && f.url)
    .sort((a, b) => {
      const aM4a = String(a.mimeType).includes('mp4') ? 1 : 0;
      const bM4a = String(b.mimeType).includes('mp4') ? 1 : 0;
      if (aM4a !== bM4a) return bM4a - aM4a;
      return (b.bitrate || 0) - (a.bitrate || 0);
    })[0];

  if (!audio?.url) throw new Error('InnerTube: no direct audio URL');

  return {
    id,
    title: data?.videoDetails?.title || '',
    uploader: data?.videoDetails?.author || '',
    duration: Number(data?.videoDetails?.lengthSeconds || 0),
    audioUrl: audio.url,
    mimeType: String(audio.mimeType).split(';')[0] || 'audio/mp4',
    bitrate: audio.bitrate || 0,
    source: 'innertube',
  };
}

async function tryInvidious(id: string) {
  for (const instance of INVIDIOUS_INSTANCES) {
    try {
      const res = await fetch(`${instance}/api/v1/videos/${encodeURIComponent(id)}`, {
        signal: AbortSignal.timeout(3500),
      });
      if (!res.ok) continue;
      const data = await res.json();
      const formats: any[] = data?.adaptiveFormats || [];
      const audio = formats
        .filter((f) => String(f.type || '').startsWith('audio/') && f.url)
        .sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0))[0];

      if (audio?.url) {
        return {
          id,
          title: data?.title || '',
          uploader: data?.author || '',
          duration: data?.lengthSeconds || 0,
          audioUrl: audio.url,
          mimeType: String(audio.type).split(';')[0] || 'audio/mp4',
          bitrate: audio.bitrate || 0,
          source: instance,
        };
      }
    } catch {
      continue;
    }
  }
  throw new Error('Invidious failed');
}

async function tryPiped(id: string) {
  for (const instance of PIPED_INSTANCES) {
    try {
      const res = await fetch(`${instance}/streams/${encodeURIComponent(id)}`, {
        headers: { 'User-Agent': 'MusickaPH-PWA/1.0' },
        signal: AbortSignal.timeout(3500),
      });
      if (!res.ok) continue;
      const data = await res.json();
      const audio = (data?.audioStreams || [])
        .filter((s: any) => s.url)
        .sort((a: any, b: any) => (b.bitrate || 0) - (a.bitrate || 0))[0];

      if (audio?.url) {
        return {
          id,
          title: data?.title || '',
          uploader: data?.uploader || '',
          duration: data?.duration || 0,
          audioUrl: audio.url,
          mimeType: audio.mimeType || 'audio/mp4',
          bitrate: audio.bitrate || 0,
          source: instance,
        };
      }
    } catch {
      continue;
    }
  }
  throw new Error('Piped failed');
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const id = String(req.query.id || '').trim();
  if (!id) {
    return res.status(400).json({ error: 'Missing query parameter ?id=' });
  }

  try {
    const result = await tryInnerTube(id);
    return res.status(200).json(result);
  } catch {
    // Fallback to Invidious, then Piped
  }

  try {
    const result = await tryInvidious(id);
    return res.status(200).json(result);
  } catch {
    // Fallback to Piped
  }

  try {
    const result = await tryPiped(id);
    return res.status(200).json(result);
  } catch (err: any) {
    return res.status(502).json({ error: err?.message || 'All audio sources failed' });
  }
}

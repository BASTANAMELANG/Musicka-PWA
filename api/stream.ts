// api/stream.ts
import type { VercelRequest, VercelResponse } from '@vercel/node';

const CLIENTS = [
  {
    name: 'IOS',
    userAgent: 'com.google.ios.youtube/19.29.1 (iPhone16,2; U; CPU iOS 17_5_1 like Mac OS X)',
    context: {
      client: {
        clientName: 'IOS',
        clientVersion: '19.29.1',
        deviceMake: 'Apple',
        deviceModel: 'iPhone16,2',
        hl: 'en',
        gl: 'PH',
      },
    },
  },
  {
    name: 'ANDROID_VR',
    userAgent: 'com.google.android.apps.youtube.vr.oculus/1.56.21 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip',
    context: {
      client: {
        clientName: 'ANDROID_VR',
        clientVersion: '1.56.21',
        deviceMake: 'Oculus',
        deviceModel: 'Quest 3',
        androidSdkVersion: 32,
        hl: 'en',
        gl: 'PH',
      },
    },
  },
  {
    name: 'TV_EMBED',
    userAgent: 'Mozilla/5.0 (ChromiumStylePlatform) Cobalt/Version',
    context: {
      client: {
        clientName: 'TVHTML5_SIMPLY_EMBEDDED_PLAYER',
        clientVersion: '2.0',
        hl: 'en',
        gl: 'PH',
      },
      thirdParty: { embedUrl: 'https://www.youtube.com' },
    },
  },
];

async function tryInnerTubeClient(id: string, clientCfg: (typeof CLIENTS)[number]) {
  const res = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': clientCfg.userAgent,
    },
    body: JSON.stringify({
      videoId: id,
      context: clientCfg.context,
    }),
    signal: AbortSignal.timeout(4500),
  });

  if (!res.ok) throw new Error(`${clientCfg.name}: HTTP ${res.status}`);
  const data = await res.json();

  if (data?.playabilityStatus?.status !== 'OK') {
    throw new Error(`${clientCfg.name}: ${data?.playabilityStatus?.status} - ${data?.playabilityStatus?.reason || 'blocked'}`);
  }

  const formats: any[] = data?.streamingData?.adaptiveFormats || [];
  const audio = formats
    .filter((f) => String(f.mimeType || '').startsWith('audio/') && f.url)
    .sort((a, b) => {
      const aM4a = String(a.mimeType).includes('mp4') ? 1 : 0;
      const bM4a = String(b.mimeType).includes('mp4') ? 1 : 0;
      if (aM4a !== bM4a) return bM4a - aM4a;
      return (b.bitrate || 0) - (a.bitrate || 0);
    })[0];

  if (!audio?.url) {
    throw new Error(`${clientCfg.name}: no direct audio url`);
  }

  return {
    id,
    title: data?.videoDetails?.title || '',
    uploader: data?.videoDetails?.author || '',
    duration: Number(data?.videoDetails?.lengthSeconds || 0),
    audioUrl: audio.url,
    mimeType: String(audio.mimeType).split(';')[0] || 'audio/mp4',
    bitrate: audio.bitrate || 0,
    source: clientCfg.name,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const id = String(req.query.id || '').trim();
  if (!id) {
    return res.status(400).json({ error: 'Missing query parameter ?id=' });
  }

  const errors: string[] = [];

  for (const clientCfg of CLIENTS) {
    try {
      const result = await tryInnerTubeClient(id, clientCfg);
      return res.status(200).json(result);
    } catch (err: any) {
      errors.push(err?.message || `${clientCfg.name} failed`);
    }
  }

  return res.status(502).json({
    error: 'All InnerTube clients failed',
    details: errors,
  });
}

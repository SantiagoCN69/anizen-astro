import type { APIRoute } from 'astro';
import { getEnv, json } from '../../lib/api';

// Proxy a MyAnimeList API v2 (anime/ranking), equivalente a
// netlify/functions/mal-proxy-v3.js. La Client ID solo existe en el servidor.

const CACHE_TTL = 5 * 60 * 1000;
const cache = new Map<string, { data: unknown; timestamp: number }>();

export const GET: APIRoute = async (context) => {
  const clientId = getEnv(context, 'MAL_CLIENT_ID');
  if (!clientId) return json({ error: 'MAL_CLIENT_ID no configurada' }, 500);

  const params = new URL(context.request.url).searchParams;
  const rankingType = params.get('ranking_type') ?? 'bypopularity';
  const limit = Math.min(parseInt(params.get('limit') ?? '20', 10) || 20, 100);
  const offset = parseInt(params.get('offset') ?? '0', 10) || 0;
  const fields =
    params.get('fields') ?? 'id,title,main_picture,mean,num_episodes,status,genres,synopsis';

  const cacheKey = `${rankingType}_${limit}_${offset}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return json(cached.data, 200, { 'Cache-Control': 'public, max-age=300' });
  }

  const upstream =
    `https://api.myanimelist.net/v2/anime/ranking` +
    `?ranking_type=${encodeURIComponent(rankingType)}` +
    `&limit=${limit}&offset=${offset}&fields=${encodeURIComponent(fields)}`;

  try {
    const res = await fetch(upstream, {
      headers: { 'X-MAL-CLIENT-ID': clientId, Accept: 'application/json' },
      signal: AbortSignal.timeout(20000),
    });
    const text = await res.text();
    if (!res.ok) {
      return json({ error: `Error en API de MyAnimeList: ${res.status}` }, res.status === 429 ? 429 : res.status);
    }
    const data = JSON.parse(text);
    cache.set(cacheKey, { data, timestamp: Date.now() });
    return new Response(text, {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600',
      },
    });
  } catch {
    return json({ error: 'MAL no disponible' }, 502);
  }
};

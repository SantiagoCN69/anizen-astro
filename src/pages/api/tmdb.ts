import type { APIRoute } from 'astro';
import { getEnv, json } from '../../lib/api';

// Proxy a TMDB. La API key solo existe en el servidor.
// Rutas permitidas (whitelist): search/tv, search/multi, tv/{id}/season/{n}.

const RUTAS_PERMITIDAS = [
  /^search\/(tv|multi)$/,
  /^tv\/\d+\/season\/\d+$/,
];

export const GET: APIRoute = async (context) => {
  const apiKey = getEnv(context, 'TMDB_API_KEY');
  if (!apiKey) return json({ error: 'TMDB_API_KEY no configurada' }, 500);

  const params = new URL(context.request.url).searchParams;
  const ruta = params.get('path') ?? '';
  if (!RUTAS_PERMITIDAS.some((re) => re.test(ruta))) {
    return json({ error: 'Ruta TMDB no permitida' }, 400);
  }

  params.delete('path');
  params.set('api_key', apiKey);
  if (!params.has('language')) params.set('language', 'en-US');

  try {
    const res = await fetch(`https://api.themoviedb.org/3/${ruta}?${params.toString()}`, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(15000),
    });
    const text = await res.text();
    return new Response(text, {
      status: res.status,
      headers: {
        'Content-Type': res.headers.get('content-type') ?? 'application/json',
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    });
  } catch {
    return json({ error: 'TMDB no disponible' }, 502);
  }
};

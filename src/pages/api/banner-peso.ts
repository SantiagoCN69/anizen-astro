import type { APIRoute } from 'astro';

// Equivalente a netlify/functions/banner-peso.js: comprueba el peso real de
// una imagen remota (sirve para elegir banners ligeros en dispositivos
// lentos). Solo se permiten hosts conocidos para evitar SSRF.

const ALLOWED_HOSTS = new Set([
  'anime.av1-mx.lat',
  'www.anime.av1-mx.lat',
  's4.anilist.co',
  'img.youtube.com',
]);

export const GET: APIRoute = async ({ url }) => {
  const imageUrl = url.searchParams.get('url');
  if (!imageUrl) return new Response('Falta parámetro url', { status: 400 });

  let parsed: URL;
  try {
    parsed = new URL(imageUrl);
  } catch {
    return new Response('URL inválida', { status: 400 });
  }
  if (parsed.protocol !== 'https:' || !ALLOWED_HOSTS.has(parsed.hostname)) {
    return new Response('Host no permitido', { status: 403 });
  }

  try {
    const res = await fetch(imageUrl, {
      method: 'HEAD',
      signal: AbortSignal.timeout(10000),
      headers: { 'User-Agent': 'AniZen/1.0' },
    });
    const len = res.headers.get('content-length');
    const bytes = len ? parseInt(len, 10) : null;
    return new Response(JSON.stringify({ bytes }), {
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600' },
    });
  } catch {
    return new Response(JSON.stringify({ bytes: null }), {
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

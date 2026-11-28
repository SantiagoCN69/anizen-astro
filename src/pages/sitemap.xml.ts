import type { APIRoute } from 'astro';
import { getEnv } from '../lib/api';

// sitemap.xml dinámico: rutas estáticas + catálogo completo (vía /api/browse,
// el slug sale del último segmento de `url`) + episodios recientes de /api/latest.
const SITE = 'https://ani.zenlite.workers.dev';
const MAX_PAGINAS = 60;

function slugDesdeUrl(url?: string): string | null {
  if (!url) return null;
  try {
    const path = new URL(url).pathname.replace(/\/+$/, '');
    const slug = path.split('/').pop();
    return slug || null;
  } catch {
    return null;
  }
}

async function fetchBackend(context: Parameters<APIRoute>[0], path: string) {
  const base = getEnv(context, 'BACKEND_API_URL');
  if (!base) return null;
  const res = await fetch(`${base}/api/${path}`, { signal: AbortSignal.timeout(20000) });
  return res.ok ? res.json() : null;
}

export const GET: APIRoute = async (context) => {
  const urls: string[] = [];

  // Rutas estáticas
  const estaticas = ['', '/directorio', '/directorio-jk', '/populares', '/horarios', '/lista', '/preferencias', '/contacto', '/recomendaciones'];
  for (const r of estaticas) urls.push(`${SITE}${r}`);

  // Episodios recientes -> /ver/slug/cap
  try {
    const latest = await fetchBackend(context, 'latest');
    if (Array.isArray(latest)) {
      const vistos = new Set<string>();
      for (const ep of latest) {
        const slug = ep?.id;
        const cap = ep?.chapter;
        if (!slug || cap == null) continue;
        const key = `${slug}/${cap}`;
        if (vistos.has(key)) continue;
        vistos.add(key);
        urls.push(`${SITE}/ver/${encodeURIComponent(slug)}/${encodeURIComponent(cap)}`);
      }
    }
  } catch { /* latest es best-effort */ }

  // Catálogo completo de animes -> /slug
  try {
    const primera = await fetchBackend(context, 'browse?page=1');
    const totalPaginas = Math.min(parseInt(primera?.PaginasTotales ?? '1', 10) || 1, MAX_PAGINAS);
    const paginas = await Promise.all(
      Array.from({ length: totalPaginas }, (_, i) =>
        i === 0 ? Promise.resolve(primera) : fetchBackend(context, `browse?page=${i + 1}`)
      )
    );
    const slugs = new Set<string>();
    for (const pagina of paginas) {
      for (const anime of pagina?.animes ?? []) {
        const slug = slugDesdeUrl(anime?.url);
        if (slug && !slugs.has(slug)) {
          slugs.add(slug);
          urls.push(`${SITE}/${encodeURIComponent(slug)}`);
        }
      }
    }
  } catch { /* catálogo es best-effort */ }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}
</urlset>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800',
    },
  });
};

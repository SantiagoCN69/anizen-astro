import type { APIContext } from 'astro';
// cloudflare:workers solo existe en runtime Workers; en build/dev se
// resuelve vía el adaptador. Se importa de forma perezosa para no romper tsc.
// @ts-expect-error módulo virtual de Cloudflare
import { env as cfEnv } from 'cloudflare:workers';

// Secrets de servidor: en Cloudflare llegan por cloudflare:workers env
// (wrangler secret / vars); en dev también se acepta import.meta.env (.env).
export function getEnv(context: APIContext, key: string): string | undefined {
  // cloudflare:workers primero (produccion); si la clave no esta, cae a
  // import.meta.env (.env de desarrollo).
  return (cfEnv as Record<string, string | undefined>)?.[key]
    ?? (import.meta.env as Record<string, string | undefined>)[key];
}

export function json(data: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

interface ProxyOptions {
  /** Segundos de caché en el edge (s-maxage). */
  cacheSeconds?: number;
  timeoutMs?: number;
  method?: string;
  body?: BodyInit | null;
}

// Proxy genérico con timeout y cabeceras de caché de edge.
export async function proxy(context: APIContext, upstream: string, options: ProxyOptions = {}) {
  const { cacheSeconds = 300, timeoutMs = 20000, method, body } = options;
  try {
    const res = await fetch(upstream, {
      method: method ?? context.request.method,
      headers: { 'Content-Type': 'application/json' },
      body,
      signal: AbortSignal.timeout(timeoutMs),
    });
    const text = await res.text();
    return new Response(text, {
      status: res.status,
      headers: {
        'Content-Type': res.headers.get('content-type') ?? 'application/json',
        'Cache-Control': `public, s-maxage=${cacheSeconds}, stale-while-revalidate=86400`,
      },
    });
  } catch {
    return json({ error: 'Backend no disponible' }, 502);
  }
}

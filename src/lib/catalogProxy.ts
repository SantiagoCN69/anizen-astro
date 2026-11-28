import type { APIRoute } from 'astro';
import { getEnv, json, proxy } from './api';

// Proxy al backend de catálogo (Render). El cliente solo ve /api/*.
export function catalogProxy(path: string, cacheSeconds = 300): APIRoute {
  return async (context) => {
    const base = getEnv(context, 'BACKEND_API_URL');
    if (!base) return json({ error: 'BACKEND_API_URL no configurada' }, 500);
    const search = new URL(context.request.url).search;
    return proxy(context, `${base}/api/${path}${search}`, { cacheSeconds });
  };
}

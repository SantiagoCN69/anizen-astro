import type { APIRoute } from 'astro';
import { getEnv, json, proxy } from '../../lib/api';

export const GET: APIRoute = async (context) => {
  const base = getEnv(context, 'BACKEND_NOTICIAS_URL');
  if (!base) return json({ error: 'BACKEND_NOTICIAS_URL no configurada' }, 500);
  return proxy(context, `${base}/api/noticias${new URL(context.request.url).search}`, { cacheSeconds: 600 });
};

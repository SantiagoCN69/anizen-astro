import type { APIRoute } from 'astro';
import { getEnv, json, proxy } from '../../lib/api';

// Proxy al backend de IA (Render). Solo POST.
export const POST: APIRoute = async (context) => {
  const base = getEnv(context, 'BACKEND_IA_URL');
  if (!base) return json({ error: 'BACKEND_IA_URL no configurada' }, 500);
  const body = await context.request.text();
  return proxy(context, `${base}/api/chat`, {
    method: 'POST',
    body,
    cacheSeconds: 0,
    timeoutMs: 60000,
  });
};

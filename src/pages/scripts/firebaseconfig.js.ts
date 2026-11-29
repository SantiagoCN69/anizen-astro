import type { APIRoute } from 'astro';
import { getEnv } from '../../lib/api';

// Genera /scripts/firebaseconfig.js en runtime desde variables de entorno.
// La config web de Firebase es publica por diseno, pero se mantiene fuera
// del repo: en produccion definir las vars FIREBASE_* en Cloudflare
// (Workers > Settings > Variables and Secrets) o `wrangler secret put`.
export const GET: APIRoute = (context) => {
  const cfg = {
    apiKey: getEnv(context, 'FIREBASE_API_KEY'),
    authDomain: getEnv(context, 'FIREBASE_AUTH_DOMAIN'),
    projectId: getEnv(context, 'FIREBASE_PROJECT_ID'),
    storageBucket: getEnv(context, 'FIREBASE_STORAGE_BUCKET'),
    messagingSenderId: getEnv(context, 'FIREBASE_MESSAGING_SENDER_ID'),
    appId: getEnv(context, 'FIREBASE_APP_ID'),
    measurementId: getEnv(context, 'FIREBASE_MEASUREMENT_ID'),
  };

  // Si faltan vars (p.ej. no definidas en Cloudflare) fallar explicitamente:
  // un config vacio llega al navegador como {} y Firebase tira
  // auth/invalid-api-key sin pista del motivo real.
  if (!cfg.apiKey) {
    return new Response(
      `// ERROR: variables FIREBASE_* no definidas en el entorno del worker.\n`,
      { status: 500, headers: { 'Content-Type': 'text/javascript; charset=utf-8' } },
    );
  }

  return new Response(`export const firebaseConfig = ${JSON.stringify(cfg)};\n`, {
    headers: {
      'Content-Type': 'text/javascript; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};

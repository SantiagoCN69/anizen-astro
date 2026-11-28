import type { APIRoute } from 'astro';

// Genera /scripts/firebaseconfig.js en runtime desde variables de entorno.
// La config web de Firebase es publica por diseno, pero se mantiene fuera
// del repo: en produccion definir las vars FIREBASE_* en Cloudflare
// (Workers > Settings > Variables and Secrets) o `wrangler secret put`.
export const GET: APIRoute = (context) => {
  // En Cloudflare Workers con Astro, usar context.locals.runtime.env
  const env = (context as any).locals?.runtime?.env;

  const cfg = {
    apiKey: env?.FIREBASE_API_KEY,
    authDomain: env?.FIREBASE_AUTH_DOMAIN,
    projectId: env?.FIREBASE_PROJECT_ID,
    storageBucket: env?.FIREBASE_STORAGE_BUCKET,
    messagingSenderId: env?.FIREBASE_MESSAGING_SENDER_ID,
    appId: env?.FIREBASE_APP_ID,
    measurementId: env?.FIREBASE_MEASUREMENT_ID,
  };

  // Verificar que todas las variables estén presentes
  const missingVars = Object.entries(cfg)
    .filter(([_, value]) => !value)
    .map(([key]) => key);

  if (missingVars.length > 0) {
    console.error('Variables de Firebase faltantes:', missingVars);
    console.error('Env disponible:', env);
    return new Response(
      `console.error('Error: Variables de Firebase faltantes: ${missingVars.join(', ')}');\n` +
      `export const firebaseConfig = ${JSON.stringify(cfg)};\n`,
      {
        status: 500,
        headers: {
          'Content-Type': 'text/javascript; charset=utf-8',
          'Cache-Control': 'no-cache',
        },
      }
    );
  }

  return new Response(`export const firebaseConfig = ${JSON.stringify(cfg)};\n`, {
    headers: {
      'Content-Type': 'text/javascript; charset=utf-8',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
    },
  });
};

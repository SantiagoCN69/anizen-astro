export interface Env {
  // Variables de servidor
  TMDB_API_KEY: string;
  MAL_CLIENT_ID: string;
  MAL_CLIENT_SECRET: string;
  BACKEND_API_URL: string;
  BACKEND_IA_URL: string;
  BACKEND_NOTICIAS_URL: string;

  // Firebase web config (pública por diseño)
  FIREBASE_API_KEY: string;
  FIREBASE_AUTH_DOMAIN: string;
  FIREBASE_PROJECT_ID: string;
  FIREBASE_STORAGE_BUCKET: string;
  FIREBASE_MESSAGING_SENDER_ID: string;
  FIREBASE_APP_ID: string;
  FIREBASE_MEASUREMENT_ID: string;
}

// Genera páginas Astro a partir del <main> de los HTML vanilla.
// Uso: node scripts/gen-pages.mjs   (solo Fase 2, script temporal)
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const VANILLA = join(dirname(fileURLToPath(import.meta.url)), '../../anizen');
const PAGES = join(dirname(fileURLToPath(import.meta.url)), '../src/pages');

const SECTIONS = [
  { src: 'directorioav1.html', out: 'directorio.astro', css: '/styles/style_directorioav1.css', js: '/scripts/directorioav1.js',
    title: 'Directorio de Anime - AniZen', description: 'Explora el directorio completo de anime: filtra por letra, género, año, tipo, estado y orden. Miles de series y películas en español.' },
  { src: 'directoriojk.html', out: 'directorio-jk.astro', css: '/styles/style_directoriojk.css', js: '/scripts/directoriojk.js',
    title: 'Directorio JK - AniZen', description: 'Directorio alternativo de anime con filtros avanzados.' },
  { src: 'populares.html', out: 'populares.astro', css: '/styles/style_populares.css', js: '/scripts/populares.js',
    title: 'Anime Populares - AniZen', description: 'Ranking de los animes más populares, top valorados, en emisión y próximos estrenos.' },
  { src: 'horarios.html', out: 'horarios.astro', css: '/styles/style_horarios.css', js: '/scripts/horarios.js',
    title: 'Horarios de Emisión - AniZen', description: 'Consulta los horarios de emisión de tus animes favoritos por día de la semana.' },
  { src: 'lista.html', out: 'lista.astro', css: '/styles/style_lista.css', js: '/scripts/lista.js',
    title: 'Mi Lista - AniZen', description: 'Organiza tus animes por estado: viendo, pendientes, favoritos y vistos.' },
  { src: 'preferencias.html', out: 'preferencias.astro', css: '/styles/style_preferencias.css', js: '/scripts/preferencias.js',
    title: 'Preferencias - AniZen', description: 'Configura tu experiencia en AniZen: tema, animaciones, navegación y más.' },
  { src: 'contacto.html', out: 'contacto.astro', css: '/styles/style_contacto.css', js: '/scripts/contacto.js',
    title: 'Contacto - AniZen', description: 'Contacta con el equipo de AniZen para reportar errores o enviar sugerencias.' },
  { src: 'recomendaciones.html', out: 'recomendaciones.astro', css: '/styles/style_recomendaciones.css', js: '/scripts/recomendaciones.js',
    title: 'Recomendaciones con IA - AniZen', description: 'Recibe recomendaciones de anime personalizadas generadas por inteligencia artificial según tus favoritos.' },
  { src: 'anime.html', out: 'anime.astro', css: '/styles/style_anime.css', js: '/scripts/anime.js',
    title: 'Anime - AniZen', description: 'Ficha del anime: sinopsis, capítulos, capítulos relacionados y recomendaciones.' },
  { src: 'ver.html', out: 'ver.astro', css: '/styles/style_ver.css', js: '/scripts/ver.js',
    title: 'Ver Anime Online - AniZen', description: 'Mira tu anime favorito online gratis en HD sin anuncios.' },
];

function extractMain(html) {
  const start = html.search(/<main[\s>]/);
  if (start === -1) throw new Error('no <main>');
  const end = html.lastIndexOf('</main>');
  if (end === -1 || end < start) throw new Error('no </main>');
  return html.slice(start, end + '</main>'.length);
}

for (const s of SECTIONS) {
  const html = readFileSync(join(VANILLA, s.src), 'utf8');
  let main = extractMain(html);
  // Los <script> dentro del markup deben quedar inline para que Astro no los bundlee.
  main = main.replace(/<script(?![^>]*is:inline)(?=[\s>])/g, '<script is:inline');
  const route = '/' + s.out.replace(/\.astro$/, '').replace(/\.astro$/, '');
  const canonical = `https://ani.zenlite.workers.dev${s.out === 'index.astro' ? '/' : '/' + s.out.replace('.astro', '')}`;
  const content = `---
import Page from '../layouts/Page.astro';
---

<Page
  title="${s.title}"
  description="${s.description}"
  canonical="${canonical}"
  styles={['${s.css}']}
  script="${s.js}"
>
${main}
</Page>
`;
  writeFileSync(join(PAGES, s.out), content);
  console.log('OK', s.out);
}

// ============================================================================
// CONFIGURACIÓN GLOBAL
// ============================================================================
const SIDEBAR_CONFIG = {
  THRESHOLD: 1,
  MIN_WIDTH: 600,
  SWIPE_THRESHOLD: 50,
  VERTICAL_THRESHOLD: 50,
  HOVER_DELAY: 200
};

// ============================================================================
// MÓDULO SIDEBAR
// ============================================================================
/**
 * Inicializa el comportamiento del sidebar encapsulando su propio estado.
 * @param {string} sidebarSelector - Selector CSS para el sidebar (ej. '.sidebar')
 * @param {string} toggleId - ID del botón del menú (sin el '#')
 */
// Con <ClientRouter /> el body se reemplaza en cada navegación: los listeners
// globales (window/document) se ligan una sola vez y re-resuelven los
// elementos; los listeners de sidebar/menuToggle se ligan por página.
let sidebarGlobalsBound = false;

function inicializarSidebar(sidebarSelector = '.sidebar', toggleId = 'menu-toggle') {
  const sidebar = document.querySelector(sidebarSelector);
  const menuToggle = document.getElementById(toggleId);

  if (!sidebar || !menuToggle) {
    console.error(`Error: Elementos no encontrados. Verifica que exista un elemento con el selector '${sidebarSelector}' y un ID '${toggleId}'.`);
    return;
  }

  // Estado encapsulado (Closure). Evita colisiones globales y problemas de "shadowing".
  let rafPending = false;
  let touchStartX = 0;
  let touchStartY = 0;
  let touchEndX = 0;
  let touchEndY = 0;
  let touchStartedOnRestrictedArea = false;
  let hoverTimer = null;

  const clearHoverTimer = () => {
    if (hoverTimer) {
      clearTimeout(hoverTimer);
      hoverTimer = null;
    }
  };

  // Set para búsquedas en O(1) de los elementos excluidos del gesto swipe
  const idsRestringidos = new Set([
    'noticias_container', 'capitulos', 'animes-relacionados',
    'anime-grid-sin-resultados', 'controles', 
    'sugerencias-sin-resultados', 'anime-grid-ia-busqueda',
    'anime-grid-sugerencias', 'generos', 'pildora-temporal'
  ]);

  // Manejadores de eventos internos (re-resuelven elementos por si el DOM cambió)
  const sidebarActual = () => document.querySelector(sidebarSelector);
  const toggleActual = () => document.getElementById(toggleId);

  const handleMouseMove = (event) => {
    const sb = sidebarActual();
    const tg = toggleActual();
    if (!sb || !tg) return;
    if (window.innerWidth <= SIDEBAR_CONFIG.MIN_WIDTH || sb.classList.contains('active')) {
      clearHoverTimer();
      return;
    }

    if (!rafPending) {
      rafPending = true;
      requestAnimationFrame(() => {
        if (event.clientX < SIDEBAR_CONFIG.THRESHOLD) {
          if (!hoverTimer) {
            hoverTimer = setTimeout(() => {
              sb.classList.add('active');
              tg.classList.add('active');
              hoverTimer = null;
            }, SIDEBAR_CONFIG.HOVER_DELAY);
          }
        } else {
          clearHoverTimer();
        }
        rafPending = false;
      });
    }
  };

  const handleSwipeGesture = () => {
    const sb = sidebarActual();
    const tg = toggleActual();
    if (!sb || !tg) return;
    const swipeDistanceX = touchEndX - touchStartX;
    const swipeDistanceY = Math.abs(touchEndY - touchStartY);
    const isSwipeRight = swipeDistanceX > SIDEBAR_CONFIG.SWIPE_THRESHOLD;
    const isSwipeLeft = swipeDistanceX < -SIDEBAR_CONFIG.SWIPE_THRESHOLD;
    const isValidVertical = swipeDistanceY < SIDEBAR_CONFIG.VERTICAL_THRESHOLD;

    if (isSwipeRight && !sb.classList.contains('active') && isValidVertical && !touchStartedOnRestrictedArea) {
      sb.classList.add('active');
      tg.classList.add('active');
    } else if (isSwipeLeft && sb.classList.contains('active') && isValidVertical) {
      sb.classList.remove('active');
      tg.classList.remove('active');
    }
  };

  // Listeners globales: una sola vez por sesión (los elementos se re-resuelven).
  if (!sidebarGlobalsBound) {
    sidebarGlobalsBound = true;
    window.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseleave', clearHoverTimer);

    document.addEventListener('click', (event) => {
      const sb = sidebarActual();
      const tg = toggleActual();
      if (!sb || !tg) return;
      const isClickInsideSidebar = sb.contains(event.target);
      const isClickOnMenuToggle = tg.contains(event.target);

      if (!isClickInsideSidebar && !isClickOnMenuToggle && sb.classList.contains('active')) {
        sb.classList.remove('active');
        tg.classList.remove('active');
      }
    });

    document.addEventListener('touchstart', (event) => {
      touchStartX = event.changedTouches[0].screenX;
      touchStartY = event.changedTouches[0].screenY;

      let currentElement = event.target;
      touchStartedOnRestrictedArea = false;

      // Subir por el árbol DOM para verificar si el toque inició en un área restringida
      while (currentElement && currentElement !== document) {
        if (currentElement.id && idsRestringidos.has(currentElement.id)) {
          touchStartedOnRestrictedArea = true;
          break;
        }
        currentElement = currentElement.parentNode;
      }
    }, { passive: true });

    document.addEventListener('touchend', (event) => {
      touchEndX = event.changedTouches[0].screenX;
      touchEndY = event.changedTouches[0].screenY;
      handleSwipeGesture();
      touchStartedOnRestrictedArea = false;
    }, { passive: true });
  }

  // Listeners de elemento: se ligan en cada página (el DOM es nuevo).
  sidebar.addEventListener('mouseleave', () => {
    sidebar.classList.remove('active');
    menuToggle.classList.remove('active');
  });

  menuToggle.addEventListener('click', () => {
    sidebar.classList.toggle('active');
    menuToggle.classList.toggle('active');
  });
}

// ============================================================================
// MÓDULO DE CAPÍTULOS
// ============================================================================
/**
 * Crea un elemento DOM para el siguiente capítulo.
 * Utiliza textContent en lugar de innerHTML para prevenir vulnerabilidades XSS.
 */
function crearElementoSiguienteCapitulo({ portada, titulo, siguienteCapitulo, id, totalCapitulos }) {
  const btn = document.createElement('a');
  btn.className = 'btn-siguiente-episodio';
  btn.href = `/ver/${id}/${siguienteCapitulo}`; btn.setAttribute("data-astro-reload", "");

  const img = document.createElement('img');
  img.src = portada;
  img.alt = titulo; 
  img.className = 'portada-anime';
  img.onerror = () => {
    img.src = '/icons/poster.png';
  };

  const contenedorTexto = document.createElement('div');
  contenedorTexto.className = 'contenedor-texto-episodio';

  // Inyección segura de datos dinámicos
  const spanTitulo = document.createElement('span');
  spanTitulo.className = 'texto-2-lineas';
  spanTitulo.textContent = titulo;

  const spanEpisodio = document.createElement('span');
  spanEpisodio.className = 'texto-episodio';
  spanEpisodio.textContent = `Ver Ep ${siguienteCapitulo} / ${totalCapitulos || 'X'}`;

  contenedorTexto.append(spanTitulo, spanEpisodio);
  btn.append(img, contenedorTexto);

  return btn;
}

/**
 * Carga y renderiza los últimos capítulos vistos desde el almacenamiento local.
 */
async function cargarUltimosCapsVistos() {
  const container = document.getElementById('ultimos-caps-viendo');
  if (!container) return;
  const cvSidebar = document.getElementById('continuar-viendo-sidebar');

  const renderizar = (datos) => {
    container.innerHTML = '';
    if (!datos?.length) {
      if (cvSidebar) cvSidebar.classList.add('hidden');
      return;
    }
    if (cvSidebar) cvSidebar.classList.remove('hidden');
    const fragment = document.createDocumentFragment();
    datos.forEach(data => {
      const elemento = crearElementoSiguienteCapitulo(data);
      if (elemento) fragment.appendChild(elemento);
    });
    container.appendChild(fragment);
  };

  const userID = localStorage.getItem('userID') || 'null';
  const cacheKey = `ultimosCapsVistosCache_${userID}`;
  
  try {
    const cache = localStorage.getItem(cacheKey);
    if (cache) {
      const cachedData = JSON.parse(cache);
      if (Array.isArray(cachedData)) {
        renderizar(cachedData);
      } else {
        localStorage.removeItem(cacheKey);
      }
    } else {
      if (cvSidebar) cvSidebar.classList.add('hidden');
      container.innerHTML = '<p>No hay datos en caché. Actualiza desde la página principal.</p>';
    }
  } catch (e) {
    console.error('Error al leer caché:', e);
    localStorage.removeItem(cacheKey);
    container.innerHTML = '<p>Error al cargar datos locales</p>';
  }
}

// ============================================================================
// INICIALIZACIÓN
// ============================================================================
// astro:page-load cubre la carga inicial y cada view transition de Astro.
document.addEventListener('astro:page-load', () => {
  // Restaurar estado de sidebar colapsada (el <body> se reemplaza en cada
  // swap). Solo en páginas con sidebar permanente (.content-section): en
  // anime/ver el sidebar es un drawer y la clase activaría estilos de
  // colapsado que no aplican (p.ej. margin-left del footer).
  const esSidebarPermanente = !!document.querySelector('.content-section');
  document.body.classList.toggle('sidebar-Colapsard',
    esSidebarPermanente && localStorage.getItem('sidebarColapsard') === 'true');
  // Ocultar "Continuar viendo" si no hay datos para el usuario actual.
  const userID = localStorage.getItem('userID') || 'null';
  const cvSidebar = document.getElementById('continuar-viendo-sidebar');
  if (cvSidebar && !localStorage.getItem(`ultimosCapsVistosCache_${userID}`)) {
    cvSidebar.classList.add('hidden');
  }
  inicializarSidebar('.sidebar', 'menu-toggle');
  cargarUltimosCapsVistos();
});

// Misma carrera que en index.js: el page-load corre antes de que Firebase
// resuelva la sesión. Al llegar authStateReady hay que repintar el sidebar
// con la identidad real (logout/expiración dejaban datos del usuario viejo).
document.addEventListener('authStateReady', () => {
  const userID = localStorage.getItem('userID') || 'null';
  const cvSidebar = document.getElementById('continuar-viendo-sidebar');
  if (cvSidebar && !localStorage.getItem(`ultimosCapsVistosCache_${userID}`)) {
    cvSidebar.classList.add('hidden');
  }
  cargarUltimosCapsVistos();
});
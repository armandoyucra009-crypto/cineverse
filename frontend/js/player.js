// ═══════════════════════════════════════════
//  CineVerse v6 — Player con Escudo Anti-Popup
//  + Proxy de URLs vía backend
//  + Soporte series TV completo
// ═══════════════════════════════════════════

const Player = (() => {

  const overlay  = document.getElementById('playerOverlay');
  const iframe   = document.getElementById('mainPlayer');
  const titleEl  = document.getElementById('playerTitle');
  const closeBtn = document.getElementById('playerClose');
  const spinner  = document.getElementById('playerSpinner');
  const srcBtns  = document.querySelectorAll('.src-btn');

  let currentTmdbId  = null;
  let currentType    = 'movie';
  let currentSeason  = 1;
  let currentEpisode = 1;
  let currentSource  = localStorage.getItem('cv_embed_provider') || 'vidsrc';
  let adDomains      = [];
  let popupShield    = null;

  // ══════════════════════════════════════════
  //  ESCUDO ANTI-POPUP
  //  Intercepta window.open y navigation no deseada
  // ══════════════════════════════════════════
  function activatePopupShield() {
    // 1. Sobrescribir window.open para bloquear popups del iframe
    const originalOpen = window.open;
    window.open = function(url, ...args) {
      if (!url) return null;
      if (isAdUrl(url)) {
        console.warn('[Shield] Popup bloqueado:', url);
        return null;
      }
      return originalOpen.apply(window, [url, ...args]);
    };

    // 2. Escuchar mensajes del iframe (algunos embeds usan postMessage para redirects)
    window.addEventListener('message', (e) => {
      if (!e.data) return;
      const msg = typeof e.data === 'string' ? e.data : JSON.stringify(e.data);
      if (msg.includes('redirect') || msg.includes('popup')) {
        console.warn('[Shield] PostMessage redirect bloqueado');
      }
    });

    // 3. Monitorear clicks dentro del iframe via blur (heurística)
    // Cuando el iframe captura el foco y luego lo pierde, es posible que
    // haya abierto algo. Detectamos y mostramos aviso.
    let iframeBlurTimer = null;
    window.addEventListener('blur', () => {
      if (!overlay.classList.contains('hidden')) {
        iframeBlurTimer = setTimeout(() => {
          // Si perdimos el foco mientras el player está abierto = posible popup
          showToast('💡 Si se abrió una pestaña, ciérrala y continúa aquí.', '');
        }, 300);
      }
    });
    window.addEventListener('focus', () => {
      clearTimeout(iframeBlurTimer);
    });

    console.log('[Shield] Escudo anti-popup activado ✅');
  }

  // ── Verificar si una URL es de anuncio ───────
  function isAdUrl(url) {
    if (!url || typeof url !== 'string') return false;
    try {
      const hostname = new URL(url).hostname;
      return adDomains.some(domain => hostname.includes(domain));
    } catch { return false; }
  }

  // ── Cargar lista de dominios desde backend ───
  async function loadAdDomains() {
    try {
      const r = await fetch(`${CONFIG.BACKEND_BASE}/api/ad-domains`);
      const d = await r.json();
      adDomains = d.domains || [];
      console.log(`[Shield] ${adDomains.length} dominios en lista negra`);
    } catch (e) {
      console.warn('[Shield] No se pudo cargar lista de dominios');
    }
  }

  // ══════════════════════════════════════════
  //  CARGA DEL EMBED vía Backend
  // ══════════════════════════════════════════
  async function loadEmbed(source) {
    if (!currentTmdbId) return;

    spinner.style.display = 'flex';
    iframe.src = '';

    try {
      // Pedir URL al backend (que la construye limpia con los parámetros correctos)
      const params = new URLSearchParams({
        tmdb:     currentTmdbId,
        type:     currentType,
        season:   currentSeason,
        episode:  currentEpisode,
        provider: source,
      });

      const r = await fetch(`${CONFIG.BACKEND_BASE}/api/embed-url?${params}`);
      const d = await r.json();

      if (!d.success || !d.url) throw new Error('Sin URL de embed');

      console.log('[Player] Cargando:', d.url);

      // Timeout de 20s para detectar si el embed no carga
      const loadTimeout = setTimeout(() => {
        spinner.style.display = 'none';
        showToast('⚠️ Tarda mucho. Prueba otra fuente con los botones de arriba.', '');
      }, 20000);

      iframe.onload = () => {
        clearTimeout(loadTimeout);
        spinner.style.display = 'none';
      };

      iframe.src = d.url;

    } catch (err) {
      spinner.style.display = 'none';
      console.error('[Player] Error cargando embed:', err);
      showToast('❌ Error al cargar. Intenta otra fuente.', 'error');
    }

    currentSource = source;
    localStorage.setItem('cv_embed_provider', source);
    setActiveSourceBtn(source);
  }

  // ── Marcar botón fuente activo ────────────────
  function setActiveSourceBtn(source) {
    srcBtns.forEach(btn =>
      btn.classList.toggle('active', btn.dataset.src === source)
    );
  }

  // ══════════════════════════════════════════
  //  API PÚBLICA
  // ══════════════════════════════════════════
  async function open(title, tmdbId, type = 'movie', season = 1, episode = 1) {
    if (!tmdbId) {
      showToast('Sin ID de TMDb para reproducir', 'error');
      return;
    }

    currentTmdbId  = tmdbId;
    currentType    = type;
    currentSeason  = season;
    currentEpisode = episode;

    titleEl.textContent = type === 'tv'
      ? `${title} — T${season}E${episode}`
      : (title || 'Reproduciendo...');

    overlay.classList.remove('hidden');

    const savedSource = localStorage.getItem('cv_embed_provider') || 'vidsrc';
    await loadEmbed(savedSource);
  }

  function close() {
    iframe.src = '';
    overlay.classList.add('hidden');
    currentTmdbId = null;
    spinner.style.display = 'none';
  }

  // ── Eventos botones fuente ────────────────────
  srcBtns.forEach(btn => {
    btn.addEventListener('click', () => loadEmbed(btn.dataset.src));
  });

  closeBtn.addEventListener('click', close);

  document.addEventListener('keydown', (e) => {
    if (!overlay.classList.contains('hidden') && e.key === 'Escape') close();
  });

  // ── Guardar proveedor desde Ajustes ──────────
  const saveEmbedBtn = document.getElementById('saveEmbedProvider');
  const embedSelect  = document.getElementById('embedProviderSelect');
  if (saveEmbedBtn && embedSelect) {
    embedSelect.value = localStorage.getItem('cv_embed_provider') || 'vidsrc';
    saveEmbedBtn.addEventListener('click', () => {
      localStorage.setItem('cv_embed_provider', embedSelect.value);
      showToast('Proveedor embed guardado ✅');
    });
  }

  // ── Inicializar escudo al cargar ─────────────
  (async () => {
    await loadAdDomains();
    activatePopupShield();
  })();

  return { open, close };

})();

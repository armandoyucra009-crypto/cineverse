// ═══════════════════════════════════════════
//  CineVerse v5 — Main App
//  FIX: buscador, series TV, selector temporadas
// ═══════════════════════════════════════════

const App = (() => {

  let heroItems     = [];
  let heroIndex     = 0;
  let currentDetail = null; // item actual en el modal

  // ── INIT ─────────────────────────────────────
  async function init() {
    Navigation.init();
    await ProvidersModule.init();

    const apiKey = getApiKey();
    if (apiKey) {
      loadHome();
    } else {
      showNoApiKey();
    }

    initSettingsEvents();
    initModalEvents();
    initSearch();
  }

  // ── SIN API KEY ───────────────────────────────
  function showNoApiKey() {
    document.querySelector('.content-rows').innerHTML = `
      <div class="empty-state" style="padding:80px 40px">
        <i class="fa fa-key" style="color:#e50914;font-size:48px;margin-bottom:16px"></i>
        <p style="font-size:20px;font-weight:700;margin-bottom:12px">Configura tu API Key de TMDb</p>
        <p style="color:#888">Ve a <b>Ajustes</b> e ingresa tu API Key para ver el catálogo</p>
      </div>`;
    document.getElementById('heroBanner').style.background = '#111';
    document.getElementById('heroTitle').textContent = 'CineVerse';
    document.getElementById('heroDesc').textContent  = 'Tu plataforma de streaming inteligente';
  }

  // ── HOME ─────────────────────────────────────
  async function loadHome() {
    renderSkeletons();
    const [trending, popular, nowPlaying] = await Promise.all([
      TMDB.getTrending(),
      TMDB.getPopularMovies(),
      TMDB.getNowPlaying(),
    ]);

    if (trending.length) {
      heroItems = trending.slice(0, 5);
      setHero(heroItems[0]);
      startHeroRotation();
    }

    renderRow('rowTrending', trending.slice(0, 20));
    renderRow('rowPopular',  popular.slice(0, 20));
    renderRow('rowLatest',   nowPlaying.slice(0, 20));
  }

  // ── HERO ─────────────────────────────────────
  function setHero(item) {
    if (!item) return;
    const bg = TMDB.backdropUrl(item.backdrop_path);
    const banner = document.getElementById('heroBanner');
    if (bg) banner.style.backgroundImage = `url(${bg})`;

    document.getElementById('heroTitle').textContent = TMDB.getTitle(item);
    document.getElementById('heroDesc').textContent  = item.overview || '';
    document.getElementById('heroMeta').innerHTML    = `
      <span class="rating">⭐ ${TMDB.getRating(item)}</span>
      <span>${TMDB.getYear(item)}</span>
      <span>${TMDB.getType(item) === 'tv' ? 'Serie' : 'Película'}</span>`;

    document.getElementById('heroBtnPlay').onclick = () => openDetail(item);
    document.getElementById('heroBtnInfo').onclick = () => openDetail(item);
    currentDetail = item;
  }

  function startHeroRotation() {
    setInterval(() => {
      heroIndex = (heroIndex + 1) % heroItems.length;
      setHero(heroItems[heroIndex]);
    }, 8000);
  }

  // ── REPRODUCIR item ───────────────────────────
  function playItem(item, season = 1, episode = 1) {
    if (!item) return;
    const type = TMDB.getType(item);
    Player.open(TMDB.getTitle(item), item.id, type, season, episode);
  }

  // ── SKELETONS ────────────────────────────────
  function renderSkeletons() {
    ['rowTrending', 'rowPopular', 'rowLatest'].forEach(id => {
      document.getElementById(id).innerHTML =
        Array(8).fill('<div class="skeleton skeleton-card"></div>').join('');
    });
  }

  // ── RENDER ROW ───────────────────────────────
  function renderRow(containerId, items) {
    const container = document.getElementById(containerId);
    if (!items || !items.length) {
      container.innerHTML = `<div class="empty-state"><p>Sin resultados</p></div>`;
      return;
    }
    container.innerHTML = '';
    items.forEach(item => container.appendChild(buildCard(item)));
  }

  function buildCard(item) {
    const card = document.createElement('div');
    card.className  = 'card';
    card.tabIndex   = 0;
    card.dataset.id = item.id;

    const type = TMDB.getType(item);
    const badge = type === 'tv' ? '<div class="card-type-badge">📺 Serie</div>' : '';

    card.innerHTML = `
      <img class="card-poster"
           src="${TMDB.posterUrl(item.poster_path)}"
           alt="${TMDB.getTitle(item)}"
           loading="lazy" />
      ${badge}
      <div class="card-info">
        <div class="card-title">${TMDB.getTitle(item)}</div>
        <div class="card-rating">⭐ ${TMDB.getRating(item)}</div>
      </div>`;

    // FIX #3: tanto click como keydown abren el detalle correctamente
    const handler = () => openDetail(item);
    card.addEventListener('click', handler);
    card.addEventListener('keydown', e => { if (e.key === 'Enter') handler(); });

    return card;
  }

  // ── DETAIL MODAL ─────────────────────────────
  async function openDetail(item) {
    currentDetail = item;
    const modal   = document.getElementById('detailModal');
    const type    = TMDB.getType(item);

    // Fondo y poster
    const bg = TMDB.backdropUrl(item.backdrop_path);
    if (bg) document.getElementById('modalBg').style.backgroundImage = `url(${bg})`;
    document.getElementById('modalPoster').innerHTML =
      `<img src="${TMDB.posterUrl(item.poster_path)}" alt="${TMDB.getTitle(item)}" />`;

    // Info
    document.getElementById('modalTitle').textContent = TMDB.getTitle(item);
    document.getElementById('modalDesc').textContent  = item.overview || 'Sin descripción disponible.';
    document.getElementById('modalMeta').innerHTML    = `
      <span class="rating">⭐ ${TMDB.getRating(item)}</span>
      <span>${TMDB.getYear(item)}</span>
      <span class="genre">${type === 'tv' ? '📺 Serie' : '🎬 Película'}</span>
      <span style="color:#555;font-size:12px">ID: ${item.id}</span>`;

    const playBtn  = document.getElementById('modalBtnPlay');
    const tvSel    = document.getElementById('tvSelector');
    const lockMsg  = document.getElementById('lockMessage');

    lockMsg.classList.add('hidden');

    if (type === 'tv') {
      // ── SERIE: mostrar selector temporada/episodio ──
      playBtn.style.display = 'none';
      tvSel.classList.remove('hidden');
      await loadTvSelector(item);
    } else {
      // ── PELÍCULA: botón directo ──
      tvSel.classList.add('hidden');
      playBtn.style.display = '';
      playBtn.disabled      = false;
      playBtn.innerHTML     = '<i class="fa fa-play"></i> Reproducir';
      playBtn.onclick = () => {
        modal.classList.add('hidden');
        playItem(item);
      };
    }

    modal.classList.remove('hidden');
    document.getElementById('modalClose').focus();
  }

  // ── FIX #4: Selector de Temporadas y Episodios ──
  async function loadTvSelector(item) {
    const seasonSelect  = document.getElementById('seasonSelect');
    const episodeSelect = document.getElementById('episodeSelect');
    const tvBtnPlay     = document.getElementById('tvBtnPlay');

    seasonSelect.innerHTML  = '<option>Cargando...</option>';
    episodeSelect.innerHTML = '<option>—</option>';

    const seasons = await TMDB.getTvSeasons(item.id);
    if (!seasons.length) {
      seasonSelect.innerHTML = '<option>Sin datos</option>';
      return;
    }

    // Llenar temporadas
    seasonSelect.innerHTML = seasons.map(s =>
      `<option value="${s.season_number}">Temporada ${s.season_number} (${s.episode_count} ep.)</option>`
    ).join('');

    // Cargar episodios de la temporada seleccionada
    async function loadEpisodes() {
      const sNum = parseInt(seasonSelect.value);
      episodeSelect.innerHTML = '<option>Cargando...</option>';
      const episodes = await TMDB.getSeasonEpisodes(item.id, sNum);
      if (!episodes.length) {
        episodeSelect.innerHTML = '<option>Sin episodios</option>';
        return;
      }
      episodeSelect.innerHTML = episodes.map(ep =>
        `<option value="${ep.episode_number}">
          ${ep.episode_number}. ${ep.name || 'Episodio ' + ep.episode_number}
        </option>`
      ).join('');
    }

    await loadEpisodes();
    seasonSelect.addEventListener('change', loadEpisodes);

    // Botón Ver Episodio
    tvBtnPlay.onclick = () => {
      const season  = parseInt(seasonSelect.value);
      const episode = parseInt(episodeSelect.value);
      document.getElementById('detailModal').classList.add('hidden');
      playItem(item, season, episode);
    };
  }

  // ── MODAL EVENTOS ─────────────────────────────
  function initModalEvents() {
    document.getElementById('modalClose').addEventListener('click', () =>
      document.getElementById('detailModal').classList.add('hidden')
    );
    document.getElementById('modalBackdrop').addEventListener('click', () =>
      document.getElementById('detailModal').classList.add('hidden')
    );
    document.getElementById('modalBtnInfo').addEventListener('click', () =>
      showToast('💚 Añadido a tu lista', 'success')
    );
    // ESC cierra modal
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        document.getElementById('detailModal').classList.add('hidden');
      }
    });
  }

  // ── FIX #3: BUSCADOR ─────────────────────────
  // Ahora usa openDetail() exactamente igual que el catálogo
  function initSearch() {
    let timer;
    const input   = document.getElementById('searchInput');
    const results = document.getElementById('searchResults');

    input.addEventListener('input', () => {
      clearTimeout(timer);
      const q = input.value.trim();
      if (!q) { results.innerHTML = ''; return; }

      timer = setTimeout(async () => {
        results.innerHTML =
          `<div class="skeleton skeleton-card" style="height:200px"></div>`.repeat(4);

        const items = await TMDB.searchMulti(q);
        results.innerHTML = '';

        if (!items.length) {
          results.innerHTML = `
            <div class="empty-state" style="grid-column:1/-1">
              <i class="fa fa-search"></i>
              <p>Sin resultados para "${q}"</p>
            </div>`;
          return;
        }

        items
          .filter(item => item.media_type !== 'person')
          .slice(0, 20)
          .forEach(item => {
            const card = buildCard(item); // usa el mismo buildCard del catálogo
            results.appendChild(card);
          });
      }, 500);
    });
  }

  // ── SETTINGS ─────────────────────────────────
  function initSettingsEvents() {
    const input = document.getElementById('tmdbApiKeyInput');
    const saved = getApiKey();
    if (saved) input.value = saved;

    document.getElementById('saveApiKey').addEventListener('click', () => {
      const key = input.value.trim();
      if (!key) { showToast('Ingresa una API Key válida', 'error'); return; }
      localStorage.setItem(CONFIG.LS_API_KEY, key);
      showToast('✅ API Key guardada. Cargando catálogo...', 'success');
      setTimeout(() => loadHome(), 500);
    });

    const activeEl = document.getElementById('settingsActiveProvider');
    const active   = getActiveProvider();
    if (active && activeEl) activeEl.textContent = active.name;

    document.getElementById('clearProvider')?.addEventListener('click', () => {
      setActiveProvider(null);
      if (activeEl) activeEl.textContent = 'Ninguno';
      showToast('Proveedor desactivado');
    });
  }

  return { init };
})();

// ── Bootstrap ─────────────────────────────────
document.addEventListener('DOMContentLoaded', () => App.init());

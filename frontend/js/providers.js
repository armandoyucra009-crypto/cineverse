// ═══════════════════════════════════════════
//  CineVerse — Providers Module
// ═══════════════════════════════════════════

const ProvidersModule = (() => {
  let allProviders = [];
  let currentTab = 'latino';

  const ICONS = {
    movies: '🎬', series: '📺', anime: '⚡', multi: '🌐',
  };

  const REGION_KEYWORDS = {
    latino: ['es-419', 'es-la', 'es-mx', 'es-ar', 'es-co', 'es'],
    english: ['en', 'ja'],
  };

  // ── Clasificar región ───────────────────────
  function classifyRegion(provider) {
    if (provider.region) return provider.region;
    const lang = (provider.language || '').toLowerCase();
    if (REGION_KEYWORDS.latino.some(k => lang.startsWith(k))) return 'latino';
    if (REGION_KEYWORDS.english.some(k => lang.startsWith(k))) return 'english';
    return 'all';
  }

  // ── Verificar si un título está disponible ──
  function isAvailable(title, provider) {
    if (!provider) return false;
    const t = title.toLowerCase();
    const cat = provider.categories || [];

    // Lógica heurística por tipo de proveedor
    if (provider.name === 'LatAnime') {
      return t.includes('anime') || cat.includes('anime');
    }
    if (provider.name === 'AnimeFire') {
      return cat.includes('anime');
    }
    // Por defecto: películas y series disponibles si el proveedor las tiene
    if (cat.includes('movies') || cat.includes('series')) return true;
    return false;
  }

  // ── Verificar disponibilidad por tipo ───────
  function checkAvailabilityForItem(item, provider) {
    if (!provider) return false;
    const type = TMDB.getType(item);
    const cat = provider.categories || [];
    if (type === 'movie' && cat.includes('movies')) return true;
    if (type === 'tv' && cat.includes('series')) return true;
    return false;
  }

  // ── Renderizar cards de proveedores ─────────
  function renderProviders(filter = 'latino') {
    const list = document.getElementById('providersList');
    currentTab = filter;

    const filtered = filter === 'all'
      ? allProviders
      : allProviders.filter(p => classifyRegion(p) === filter);

    if (!filtered.length) {
      list.innerHTML = `<div class="empty-state"><i class="fa fa-plug"></i><p>No hay proveedores en esta categoría</p></div>`;
      return;
    }

    list.innerHTML = filtered.map(p => buildProviderCard(p)).join('');

    // Eventos
    list.querySelectorAll('.btn-install').forEach(btn => {
      btn.addEventListener('click', () => handleInstall(btn.dataset.name));
    });
  }

  function buildProviderCard(p) {
    const installed = isInstalled(p.name);
    const active = getActiveProvider();
    const isActive = active && active.name === p.name;
    const icon = p.categories ? ICONS[p.categories[0]] || '📦' : '📦';
    const tags = (p.categories || []).map(c => `<span class="provider-tag">${c}</span>`).join('');

    return `
      <div class="provider-card ${installed ? 'installed' : ''}" data-name="${p.name}">
        ${isActive ? '<div class="provider-active-tag">ACTIVO</div>' : ''}
        <div class="provider-header">
          <div class="provider-icon">${icon}</div>
          <div>
            <div class="provider-name">${p.name}</div>
            <div class="provider-version">v${p.version || '1.0.0'}</div>
          </div>
        </div>
        <p class="provider-desc">${p.description || 'Proveedor de contenido'}</p>
        <div class="provider-tags">${tags}</div>
        <div class="provider-footer">
          <span class="provider-size">${p.fileSize || '~40KB'}</span>
          <button class="btn-install ${installed ? 'installed-state' : ''}" data-name="${p.name}">
            ${installed
              ? '<i class="fa fa-check"></i> Instalado'
              : '<i class="fa fa-download"></i> Instalar'}
          </button>
        </div>
      </div>
    `;
  }

  // ── Instalar proveedor ───────────────────────
  async function handleInstall(name) {
    const provider = allProviders.find(p => p.name === name);
    if (!provider) return;

    installProvider(name);
    setActiveProvider(provider);

    showToast(`✅ ${name} instalado y activado`, 'success');
    renderProviders(currentTab);
    updateBadge();
    updateLocks();
  }

  // ── Badge en sidebar ─────────────────────────
  function updateBadge() {
    const active = getActiveProvider();
    const badge = document.getElementById('activeBadge');
    const text = document.getElementById('activeBadgeText');
    if (active) {
      badge.style.display = 'flex';
      text.textContent = active.name;
    } else {
      badge.style.display = 'none';
    }

    // Settings
    const sp = document.getElementById('settingsActiveProvider');
    if (sp) sp.textContent = active ? active.name : 'Ninguno seleccionado';
  }

  // ── Actualizar candados en tarjetas ─────────
  function updateLocks() {
    document.querySelectorAll('.card[data-id]').forEach(card => {
      const itemData = card._itemData;
      if (!itemData) return;

      const lock = card.querySelector('.card-lock');
      const active = getActiveProvider();
      const available = active ? checkAvailabilityForItem(itemData, active) : false;

      if (lock) {
        lock.style.display = available || !active ? 'none' : 'flex';
      }
    });
  }

  // ── Init ─────────────────────────────────────
  async function init() {
    allProviders = await BackendAPI.getProviders();

    // Tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderProviders(btn.dataset.tab);
      });
    });

    renderProviders('latino');
    updateBadge();

    // Clear provider
    document.getElementById('clearProvider')?.addEventListener('click', () => {
      setActiveProvider(null);
      showToast('Proveedor desactivado', '');
      updateBadge();
      updateLocks();
    });
  }

  return { init, updateBadge, updateLocks, checkAvailabilityForItem, allProviders: () => allProviders };
})();

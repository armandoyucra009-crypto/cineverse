// ═══════════════════════════════════════════
//  CineVerse — Configuration
// ═══════════════════════════════════════════

const CONFIG = {
  // TMDb
  TMDB_BASE:       'https://api.themoviedb.org/3',
  TMDB_IMG_BASE:   'https://image.tmdb.org/t/p',
  TMDB_IMG_W500:   'https://image.tmdb.org/t/p/w500',
  TMDB_IMG_ORIG:   'https://image.tmdb.org/t/p/original',
  TMDB_LANG:       'es-ES',

  // Backend
  BACKEND_BASE: window.location.hostname === 'localhost'
    ? 'http://localhost:3000'
    : '',

  // ✅ Streams de prueba garantizados y online
  // HLS (M3U8) — Mux test stream, siempre disponible
  TEST_STREAM_M3U8: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
  // MP4 fallback — archivo pequeño de dominio público
  TEST_STREAM_MP4:  'https://www.w3schools.com/html/mov_bbb.mp4',
  // Stream principal que usar
  TEST_STREAM:      'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',

  // localStorage keys
  LS_API_KEY:    'cv_tmdb_api_key',
  LS_PROVIDER:   'cv_active_provider',
  LS_INSTALLED:  'cv_installed_providers',
};

// ─── Helpers ───────────────────────────────

function getApiKey() {
  return localStorage.getItem(CONFIG.LS_API_KEY) || '';
}

function getActiveProvider() {
  try {
    const raw = localStorage.getItem(CONFIG.LS_PROVIDER);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function setActiveProvider(provider) {
  if (provider) {
    localStorage.setItem(CONFIG.LS_PROVIDER, JSON.stringify(provider));
    localStorage.setItem('extension_activa', 'true');
  } else {
    localStorage.removeItem(CONFIG.LS_PROVIDER);
    localStorage.removeItem('extension_activa');
  }
}

function getInstalledProviders() {
  try {
    return JSON.parse(localStorage.getItem(CONFIG.LS_INSTALLED) || '[]');
  } catch { return []; }
}

function installProvider(name) {
  const list = getInstalledProviders();
  if (!list.includes(name)) {
    list.push(name);
    localStorage.setItem(CONFIG.LS_INSTALLED, JSON.stringify(list));
  }
}

function isInstalled(name) {
  return getInstalledProviders().includes(name);
}

// ─── Show Toast ────────────────────────────
function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.className = `toast ${type}`;
  setTimeout(() => t.classList.add('hidden'), 3200);
}

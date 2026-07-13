// ═══════════════════════════════════════════
//  CineVerse v5 — TMDb API Module
// ═══════════════════════════════════════════

const TMDB = {

  async _fetch(endpoint, extra = '') {
    const key = getApiKey();
    if (!key) return null;
    const url = `${CONFIG.TMDB_BASE}${endpoint}?api_key=${key}&language=${CONFIG.TMDB_LANG}${extra}`;
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(r.status);
      return await r.json();
    } catch (e) {
      console.error('[TMDB]', e);
      return null;
    }
  },

  async getTrending() {
    const d = await this._fetch('/trending/all/week');
    return d ? d.results : [];
  },

  async getPopularMovies() {
    const d = await this._fetch('/movie/popular');
    return d ? d.results : [];
  },

  async getNowPlaying() {
    const d = await this._fetch('/movie/now_playing');
    return d ? d.results : [];
  },

  async searchMulti(query) {
    const d = await this._fetch('/search/multi', `&query=${encodeURIComponent(query)}`);
    return d ? d.results : [];
  },

  async getDetails(id, type = 'movie') {
    const d = await this._fetch(`/${type}/${id}`, '&append_to_response=credits');
    return d;
  },

  // ── FIX #4: obtener temporadas de una serie ──
  async getTvSeasons(tvId) {
    const d = await this._fetch(`/tv/${tvId}`);
    if (!d || !d.seasons) return [];
    // Filtramos "Especiales" (season 0) — opcional
    return d.seasons.filter(s => s.season_number > 0);
  },

  // ── Obtener episodios de una temporada ────────
  async getSeasonEpisodes(tvId, seasonNumber) {
    const d = await this._fetch(`/tv/${tvId}/season/${seasonNumber}`);
    return d ? d.episodes : [];
  },

  posterUrl(path) {
    if (!path) return 'https://via.placeholder.com/300x450/111/555?text=Sin+Poster';
    return `https://image.tmdb.org/t/p/w500${path}`;
  },

  backdropUrl(path) {
    if (!path) return '';
    return `https://image.tmdb.org/t/p/original${path}`;
  },

  getTitle(item) {
    return item.title || item.name || 'Sin título';
  },

  getType(item) {
    if (item.media_type && item.media_type !== 'person') return item.media_type;
    return item.first_air_date ? 'tv' : 'movie';
  },

  getYear(item) {
    const d = item.release_date || item.first_air_date || '';
    return d.split('-')[0] || '—';
  },

  getRating(item) {
    return item.vote_average ? item.vote_average.toFixed(1) : '—';
  },
};

// ── Backend API ──────────────────────────────
const BackendAPI = {
  async getProviders() {
    try {
      const r = await fetch(`${CONFIG.BACKEND_BASE}/api/proveedores`);
      const d = await r.json();
      return d.success ? d.plugins : [];
    } catch (e) {
      console.error('[BackendAPI]', e);
      return [];
    }
  }
};

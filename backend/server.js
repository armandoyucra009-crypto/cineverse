// ═══════════════════════════════════════════
//  CineVerse v6 — Backend con Proxy VidSrc
//  + Bloqueador de popups/redirects
//  + Soporte series TV + buscador
// ═══════════════════════════════════════════

const express = require('express');
const cors    = require('cors');
const path    = require('path');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// ── Headers que imitan un navegador real ─────
const BROWSER_HEADERS = {
  'User-Agent':      'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
  'Accept':          'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'es-419,es;q=0.9,en;q=0.8',
  'Accept-Encoding': 'gzip, deflate, br',
  'DNT':             '1',
  'Connection':      'keep-alive',
  'Upgrade-Insecure-Requests': '1',
};

// ── Lista de dominios de anuncios bloqueados ──
// El frontend los usará para interceptar redirects
const AD_DOMAINS = [
  'doubleclick.net', 'googlesyndication.com', 'adnxs.com',
  'adsrvr.org', 'moatads.com', 'amazon-adsystem.com',
  'openx.net', 'rubiconproject.com', 'pubmatic.com',
  'exoclick.com', 'trafficjunky.net', 'popads.net',
  'popcash.net', 'propellerads.com', 'adcash.com',
  'hilltopads.net', 'juicyads.com', 'plugrush.com',
  'revcontent.com', 'mgid.com', 'taboola.com',
  'outbrain.com', 'zedo.com', 'adhese.com',
  'smartadserver.com', 'appnexus.com', 'criteo.com',
];

// ════════════════════════════════════════════
//  GET /api/embed-url
//  Devuelve la URL del iframe para el frontend
//  con el proveedor seleccionado
// ════════════════════════════════════════════
app.get('/api/embed-url', (req, res) => {
  const { tmdb, type = 'movie', season = 1, episode = 1, provider = 'vidsrc' } = req.query;

  if (!tmdb) return res.status(400).json({ error: 'Falta tmdb id' });

  const urls = buildEmbedUrls(tmdb, type, season, episode);
  const primary = urls[provider] || urls.vidsrc;

  res.json({
    success:  true,
    provider: provider,
    url:      primary,
    fallbacks: Object.entries(urls)
      .filter(([k]) => k !== provider)
      .map(([k, v]) => ({ name: k, url: v })),
    ad_domains: AD_DOMAINS,
  });
});

// ── Construir URLs de embed por proveedor ────
function buildEmbedUrls(tmdb, type, season, episode) {
  const isTV = type === 'tv';
  return {
    vidsrc: isTV
      ? `https://vidsrc.me/embed/tv?tmdb=${tmdb}&season=${season}&episode=${episode}`
      : `https://vidsrc.me/embed/movie?tmdb=${tmdb}`,
    vidsrc2: isTV
      ? `https://vidsrc.to/embed/tv/${tmdb}/${season}/${episode}`
      : `https://vidsrc.to/embed/movie/${tmdb}`,
    multiembed: isTV
      ? `https://multiembed.mov/directstream.php?video_id=${tmdb}&tmdb=1&s=${season}&e=${episode}&lang=es`
      : `https://multiembed.mov/directstream.php?video_id=${tmdb}&tmdb=1&lang=es`,
    '2embed': isTV
      ? `https://www.2embed.cc/embedtv/${tmdb}&s=${season}&e=${episode}`
      : `https://www.2embed.cc/embed/${tmdb}`,
    smashystream: isTV
      ? `https://player.smashystream.com/tv/${tmdb}/${season}/${episode}?lang=es`
      : `https://player.smashystream.com/movie/${tmdb}?lang=es`,
  };
}

// ════════════════════════════════════════════
//  GET /api/ad-domains
//  Lista de dominios bloqueados para el frontend
// ════════════════════════════════════════════
app.get('/api/ad-domains', (req, res) => {
  res.json({ domains: AD_DOMAINS });
});

// ════════════════════════════════════════════
//  GET /api/proveedores
//  Lista de fuentes embed disponibles
// ════════════════════════════════════════════
app.get('/api/proveedores', (req, res) => {
  res.json({
    success: true,
    plugins: [
      {
        name: 'VidSrc',
        id: 'vidsrc',
        description: 'Fuente principal. Mejor compatibilidad. Audio Latino disponible.',
        language: 'multi',
        categories: ['movies', 'series'],
        region: 'latino',
        recommended: true,
      },
      {
        name: 'VidSrc 2',
        id: 'vidsrc2',
        description: 'Servidor espejo de VidSrc. Usar si el principal falla.',
        language: 'multi',
        categories: ['movies', 'series'],
        region: 'latino',
      },
      {
        name: 'MultiEmbed',
        id: 'multiembed',
        description: 'Múltiples fuentes por película. Forzado en Español Latino.',
        language: 'es-419',
        categories: ['movies', 'series'],
        region: 'latino',
      },
      {
        name: '2Embed',
        id: '2embed',
        description: 'Fuente alternativa con buen catálogo de series.',
        language: 'multi',
        categories: ['movies', 'series'],
        region: 'english',
      },
      {
        name: 'SmashyStream',
        id: 'smashystream',
        description: 'Streams en español forzado. Puede tener popups.',
        language: 'es',
        categories: ['movies', 'series'],
        region: 'latino',
      },
    ]
  });
});

// ════════════════════════════════════════════
//  Servir frontend
// ════════════════════════════════════════════
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.listen(PORT, () => {
  console.log(`🎬 CineVerse v6 corriendo en http://localhost:${PORT}`);
  console.log(`🛡️  Bloqueador de anuncios: ${AD_DOMAINS.length} dominios en lista negra`);
});

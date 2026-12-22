const CACHE_NAME = 'risoterapia-terrassa-v5';

const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './assets/icon.svg',
  './js/app.js',
  './js/config.js',
  './js/state.js',
  './js/services/geminiService.js',
  './js/services/sheetsService.js',
  './js/services/instagramService.js',
  './js/services/canvaService.js',
  './js/utils/charts.js',
  './js/utils/ui.js',
  './js/views/dashboardView.js',
  './js/views/radarView.js',
  './js/views/ideesView.js',
  './js/views/estudiView.js',
  './js/views/calendariView.js',
  './js/views/analiticaView.js',
  './js/views/cervellView.js',
  './js/views/manualView.js',
  './js/views/configView.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Mai cachejar crides a APIs externes (Gemini, Google Apps Script)
  if (
    url.hostname.includes('googleapis.com') ||
    url.hostname.includes('script.google.com') ||
    url.hostname.includes('googleusercontent.com')
  ) {
    return;
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      })
      .catch(() => caches.match(request).then((cached) => cached || caches.match('./index.html')))
  );
});

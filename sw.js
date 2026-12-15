const CACHE_NAME = 'naqsha-studio-v6';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './styles/theme.css',
  './styles/studio.css',
  './assets/logo-naqsha.png',
  './assets/icons/naqsha-192.png',
  './assets/icons/naqsha-512.png',
  './assets/icons/favicon-64.png',
  './src/main.js',
  './src/state/store.js',
  './src/state/storage.js',
  './src/state/i18n.js',
  './src/brushes/brushCatalog.js',
  './src/brushes/brushRenderer.js',
  './src/brushes/tashkeelVectors.js',
  './src/engine/canvasEngine.js',
  './src/engine/colorDrop.js',
  './src/engine/drawingGuides.js',
  './src/engine/adjustments.js',
  './src/engine/exporter.js',
  './src/engine/imageProcessor.js',
  './src/ui/icons.js',
  './src/ui/galleryView.js',
  './src/ui/brushLibraryUI.js',
  './src/ui/layersUI.js',
  './src/ui/colorStudioUI.js',
  './src/ui/calligraphyBarUI.js',
  './src/ui/actionsUI.js',
  './src/ui/imageProcessorUI.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});

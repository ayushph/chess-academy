/* ============================================================
   sw.js — Service worker for offline play.
   Precaches the whole app so it works with no internet after the
   first load. Bump CACHE when you change any file.
   ============================================================ */
const CACHE = 'chess-academy-v1';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/engine.js',
  './js/pieces.js',
  './js/storage.js',
  './js/coach.js',
  './js/board.js',
  './js/lessons-data.js',
  './js/learn.js',
  './js/play.js',
  './js/puzzles.js',
  './js/minigames.js',
  './js/app.js',
  './js/ai-worker.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable.png',
  './icons/apple-touch-icon.png',
  './icons/icon.svg',
  './icons/launch.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  e.respondWith(
    caches.match(req).then(cached => {
      if (cached) return cached;
      return fetch(req).then(res => {
        // cache new same-origin GETs for next time
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      }).catch(() => caches.match('./index.html'));
    })
  );
});

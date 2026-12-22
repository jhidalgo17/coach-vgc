// Offline support for the installed app. Page, scripts and data.json: network first (always the latest version); images and icons: cache first.
const CACHE = 'coach-vgc-v44';   // keep APP_V in js/main.js equal: a different value here tells open apps there is a new version
const CORE = ['./', 'index.html', 'app.html', 'app.css', 'js/core.js', 'js/preview.js', 'js/play.js', 'js/calc.js', 'js/teams.js', 'js/replays.js', 'js/log.js', 'js/tour.js', 'js/team.js', 'js/live.js', 'js/share.js', 'js/main.js', 'engine.js', 'replay.js', 'calc.js', 'data.json', 'sample.txt', 'i18n.js', 'i18n/en.json', 'sprites-ani.js', 'manifest.webmanifest', 'icons/icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.endsWith('.json') || url.pathname.endsWith('sprites.webp') || /\.(html|js|css)$/.test(url.pathname) || url.pathname.endsWith('/')) {
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request)));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })));
});

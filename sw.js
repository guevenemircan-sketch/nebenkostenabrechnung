const CACHE = 'nebenkosten-v34';
// Bausteine zum Auslesen der Belege: erst beim ersten Beleg laden, dann dauerhaft behalten (Nummer nur erhöhen, wenn sich lib ändert)
const LIB = 'nebenkosten-lib-1';
const FILES = ['./', './index.html', './manifest.json', './icon-180.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './favicon.ico',
  './jspdf.umd.min.js', './jspdf.plugin.autotable.min.js'];
self.addEventListener('install', e => {
  // beim Installieren immer frisch vom Server holen, nie aus dem Browser-Zwischenspeicher
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('nebenkosten-') && k !== CACHE && k !== LIB).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Netzwerk zuerst (damit Updates ankommen), offline aus dem Cache.
// Die Seite selbst mit Zeitstempel laden: umgeht den Zwischenspeicher des Browsers UND der GitHub-Server (bis 10 Min.).
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  const u = new URL(e.request.url);
  if (u.pathname.includes('/lib/')) {
    e.respondWith(caches.open(LIB).then(c => c.match(e.request).then(m => m || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }))));
    return;
  }
  if (e.request.mode === 'navigate') u.searchParams.set('_', Date.now());
  e.respondWith(
    fetch(u.href, { cache: e.request.mode === 'navigate' ? 'no-store' : 'no-cache', credentials: 'same-origin' }).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request).then(m => m || caches.match('./index.html')))
  );
});

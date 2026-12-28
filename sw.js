// Network first, so updates arrive; the saved copy opens the app offline.
// V is the app's version: raise it together with the numbers in index.html (see README.md).
const V = 24, CACHE = 'munchie-v' + V;
const FILES = ['./', ...['styles.css', 'words.js', 'pictures.js', 'parse.js', 'pal.js', 'core.js', 'hear.js', 'list.js', 'smart.js', 'findphoto.js', 'sheets.js', 'stores.js', 'basket.js', 'start.js'].map((f) => f + '?v=' + V), 'cal.html', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('munchie-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.searchParams.has('check')) return;
  if (url.origin === location.origin && url.pathname.endsWith('/reminder.ics')) { // an alert on its way to iPhone Calendar
    e.respondWith(new Response(url.searchParams.get('d') || '', { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'inline; filename="munchie.ics"' } }));
    return;
  }
  // A page load skips the browser's own cache, so tapping Update gets the new version
  e.respondWith(
    (e.request.mode === 'navigate' ? fetch(e.request.url, { cache: 'no-cache' }) : fetch(e.request)).then((r) => {
      if (r.ok || r.type === 'opaque') { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); }
      return r;
    }).catch(async () => (await caches.match(e.request)) || Response.error())
  );
});

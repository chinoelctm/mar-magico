// Red primero (para recibir actualizaciones); si no hay internet, usa la copia guardada.
// Al publicar: subir VER aquí y APPV en index.html. La página muestra "Hay una versión nueva" y activa este SW con un mensaje.
const VER = 11;
const CACHE = 'marmagico-v' + VER;
const MCACHE = 'marmagico-music-v1'; // la música va aparte: no se vuelve a bajar en cada versión
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
const MUSIC = ['music/aquatic-1.mp3', 'music/aquatic-2.mp3'];
self.addEventListener('install', e => {
  e.waitUntil(Promise.all([
    caches.open(CACHE).then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'reload' })))),
    // Solo baja los mp3 que no estén ya guardados (en esta caché o en la caché vieja de la versión anterior).
    caches.open(MCACHE).then(c => Promise.all(MUSIC.map(async u => {
      if (await c.match(u)) return;
      const old = await caches.match(u);
      return old ? c.put(u, old) : c.add(u);
    })))
  ]));
});
self.addEventListener('message', e => {
  if (e.data === 'skip') self.skipWaiting();
  else if (e.data === 'ver' && e.ports[0]) e.ports[0].postMessage(VER);
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== MCACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // La música no cambia: se sirve desde la caché (el audio pide rangos, que no se pueden guardar).
  if (e.request.url.includes('/music/')) {
    e.respondWith(caches.match(e.request.url).then(r => r || fetch(e.request)));
    return;
  }
  e.respondWith(fetch(e.request).then(r => {
    if (r.status === 200) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});

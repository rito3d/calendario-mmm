// Trabaja en segundo plano: guarda la aplicación para usarla sin internet y muestra los avisos.
const CACHE = 'agenda-v12';   // al cambiar el número se borran las copias anteriores
const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
const FILES = ['./', 'index.html', 'fechas.html', 'doctrina.html', 'qr.html', 'qr.png', 'qr-fechas.png', 'avisos.js', 'firebase-config.js', 'versiculos.js',
  'manifest.webmanifest', 'fechas.webmanifest',
  ...['icon-192', 'icon-512', 'icon-maskable-512', 'apple-touch-icon'].map(n => `icons/${n}.png`),
  ...['culto', 'cena', 'vigilia', 'misionero', 'jovenes', 'damas', 'caballeros', 'aniversario', 'oracion', 'evento'].map(n => `icons/3d-${n}.webp`),
  ...['sedan', 'suv', 'van', 'hatch'].map(n => `icons/autos/${n}.jpg`),
  ...['urbanist-500', 'urbanist-600', 'urbanist-700', 'urbanist-800', 'jakarta-400', 'jakarta-500', 'jakarta-600', 'jakarta-700', 'jakarta-800'].map(n => `fonts/${n}.woff2`)];
const LIBS = ['app', 'auth', 'firestore', 'messaging'].map(n => `${SDK}firebase-${n}.js`);

self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  // Uno a uno: si falta un archivo, lo demás queda guardado igualmente.
  await Promise.allSettled([...FILES, ...LIBS].map(url => cache.add(new Request(url, {cache:'reload'}))));
  await self.skipWaiting();
})()));

self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith('agenda-') && key !== CACHE) await caches.delete(key);
  await self.clients.claim();
})()));

const NO_NET = '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sin conexión</title><body style="font:20px/1.4 system-ui;padding:32px;text-align:center"><h1>Sin conexión</h1><p>Esta página todavía no está guardada en este teléfono. Vuelve a abrirla cuando tengas internet.</p></body></html>';

// Páginas y datos propios: primero la red (así llegan las novedades) y, si no responde, la copia.
async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(request, {ignoreSearch:true});
  const network = fetch(request.url, {cache:'no-cache', credentials:'same-origin'}).then(async response => {
    if (response.ok && !response.redirected) {
      const url = new URL(request.url); url.search = '';
      await cache.put(url.href, response.clone());
    }
    return response;
  });
  if (!saved) {
    try { return await network; }
    catch (_) {
      return request.mode === 'navigate' ? new Response(NO_NET, {headers:{'content-type':'text/html; charset=utf-8'}}) : Response.error();
    }
  }
  const slow = new Promise(done => setTimeout(done, 4000));
  const response = await Promise.race([network.catch(() => null), slow]);
  return response && response.status < 500 ? response : saved;
}
// Bibliotecas con versión en la dirección: no cambian.
async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(request.url);
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok) await cache.put(request.url, response.clone());
  return response;
}

self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method !== 'GET') return;
  if (request.url.startsWith(SDK)) event.respondWith(cacheFirst(request));
  else if (request.url.startsWith(self.registration.scope)) event.respondWith(networkFirst(request));
});

/* ---------- Avisos ---------- */
self.addEventListener('push', event => {
  let data = {};
  try { data = event.data.json().data || {}; } catch (_) {}
  // Siempre se muestra algo: el iPhone lo exige.
  event.waitUntil(self.registration.showNotification(data.title || 'Agenda MMM Ginebra', {
    body:data.body || 'Hay novedades en el calendario.', tag:data.tag, icon:'icons/icon-192.png', lang:'es'
  }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({type:'window', includeUncontrolled:true});
    const mine = open.find(c => c.url.startsWith(self.registration.scope));
    if (mine) return mine.focus();
    // Se abre la página desde la que se activaron los avisos.
    const saved = await (await caches.open('avisos-destino')).match('destino');
    const page = saved && await saved.text() === 'fechas' ? 'fechas.html' : './';
    return self.clients.openWindow(new URL(page, self.registration.scope).href);
  })());
});

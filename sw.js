// Abre al instante con lo guardado en el teléfono y busca lo nuevo por detrás, como WhatsApp.
// La primera vez, o si no hay nada guardado, se espera a la red. Cuando llegan precios nuevos, avisa a la página.
const C = 'cubacomida-v49', BASE = ['./', 'estilo.css', 'app.js', 'manifest.webmanifest', 'icono.svg'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'no-cache' }))))) });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('cubacomida') && x !== C).map(x => caches.delete(x)))).then(() => clients.claim())));
const firma = r => r.headers.get('etag') || r.headers.get('last-modified') || r.headers.get('content-length');
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/api/') || url.pathname.endsWith('.apk')) return;
  e.respondWith((async () => {
    const guardado = await caches.match(e.request, { ignoreSearch: true });
    const red = fetch(e.request, { cache: 'no-cache' }).then(async r => {
      if (r.ok) {
        await (await caches.open(C)).put(e.request, r.clone());
        const tipo = /datos-\d+\.json$/.test(url.pathname) ? 'datos' : /\/(app\.js|estilo\.css)$/.test(url.pathname) ? 'app' : '';
        if (guardado && tipo && firma(guardado) !== firma(r))
          (await self.clients.matchAll()).forEach(c => c.postMessage({ tipo, url: url.pathname }));
      }
      return r;
    });
    if (!guardado) return red;
    e.waitUntil(red.catch(() => {}));
    return guardado;
  })());
});

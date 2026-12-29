// Guarda o laboratório inteiro na primeira visita para abrir sem internet.
// VERSION e FILES são preenchidos no build (vite.config.ts).
const CACHE = `lacor-${VERSION}`;
// Servidores com "Vary: Origin" fariam o cache ignorar os próprios scripts da página.
const MATCH = { cacheName: CACHE, ignoreVary: true };

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(names.filter((n) => n.startsWith('lacor-') && n !== CACHE).map((n) => caches.delete(n))),
      ),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  // Vídeo é só enfeite e o Safari o pede em pedaços: vai direto para a internet
  if (new URL(request.url).pathname.endsWith('.mp4')) return;
  if (request.mode === 'navigate') {
    // Os estudos precisam de internet para abrir; a tela do laboratório no lugar deles confundiria.
    if (new URL(request.url).pathname.startsWith('/estudos')) return;
    // Com internet, sempre a versão mais nova; sem ela, a guardada.
    event.respondWith(fetch(request).catch(() => caches.match('./', MATCH)));
    return;
  }
  event.respondWith(caches.match(request, MATCH).then((hit) => hit ?? fetch(request)));
});

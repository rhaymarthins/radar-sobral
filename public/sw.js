// Service Worker do Radar Sobral: estratégia Network-First (rede primeiro, cache na falha).
// Com internet, sempre baixa a versão nova e guarda uma cópia; sem internet, abre a cópia guardada.

const CACHE_NAME = "radar-sobral-v1";
const ARQUIVOS_INICIAIS = ["/", "/perto", "/registrar", "/ocorrencias", "/manifest.json", "/icons/icon.svg", "/dados/unidades.geojson", "/dados/limite-sobral.geojson"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ARQUIVOS_INICIAIS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((chaves) => Promise.all(chaves.filter((c) => c !== CACHE_NAME).map((c) => caches.delete(c))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(self.location.origin)) return; // não mexe em mapas e APIs externas

  event.respondWith(
    fetch(request)
      .then((resposta) => {
        const copia = resposta.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, copia));
        return resposta;
      })
      .catch(() => caches.match(request).then((emCache) => emCache || caches.match("/")))
  );
});

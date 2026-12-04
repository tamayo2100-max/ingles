// Service worker: guarda la app en el dispositivo para que funcione sin internet.
// Cuando cambies cualquier archivo, sube el número de versión para que los celulares se actualicen.
const VERSION = "v12";
const CACHE = "ingles-familia-" + VERSION;
const FILES = [
  "./",
  "index.html",
  "styles.css",
  "data.js",
  "grammar.js",
  "config.js",
  "app.js",
  "manifest.json",
  "icons/icon-192.png",
  "icons/icon-512.png",
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Primero intenta la red (para tener siempre la última versión); si no hay internet, usa la copia guardada.
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  if (new URL(e.request.url).origin !== self.location.origin) return; // solo archivos de la propia app
  // "no-cache": pregunta siempre al servidor si hay versión nueva (evita mostrar archivos viejos).
  const req = e.request.mode === "navigate" ? e.request : new Request(e.request, { cache: "no-cache" });
  e.respondWith(
    fetch(req)
      .then(res => {
        if (!res.ok) return res;
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});

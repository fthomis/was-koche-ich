// sw.js – Service Worker: macht die App offline nutzbar.
// Strategie "network first": Ist Internet da, wird immer die neuste Version
// geladen (und zwischengespeichert). Nur offline kommt die gespeicherte Kopie.
// Vorteil beim Entwickeln: keine veralteten Dateien aus dem Cache.

const CACHE = "was-koche-ich-v12";
const APP_DATEIEN = [
  "./", "./index.html", "./style.css", "./app.js", "./logic.js", "./storage.js",
  "./config.js", "./data.js", "./manifest.json", "./koch.jpg", "./icons/karten-ziehen.png", "./icons/neu-ziehen.png",
  "./icons/tab-karten.png", "./icons/tab-gerichte.png", "./icons/tab-backup.png", "./icon-192.png", "./icon-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(APP_DATEIEN)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  // Alte Cache-Versionen aufräumen
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request)
      .then((antwort) => {
        const kopie = antwort.clone();
        caches.open(CACHE).then((c) => c.put(e.request, kopie));
        return antwort;
      })
      .catch(() => caches.match(e.request))
  );
});

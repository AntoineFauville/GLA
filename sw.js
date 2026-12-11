// Offline cache. Bump VERSION whenever you change files so phones pick up the update.
const VERSION = "kartuli-v4";
const FILES = ["./", "index.html", "css/style.css", "js/i18n.js", "js/alphabet.js", "js/course/course-1.js", "js/course/course-2.js", "js/course/course-3.js", "js/course/course-4.js", "js/reader-data.js", "js/phrases-data.js", "js/firebase-config.js", "js/cloud.js", "js/app.js", "manifest.webmanifest", "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Network first (so updates show up), cache as offline fallback.
// Only the app's own files and the Firebase SDK are cached: sign-in and database traffic
// (other Google hosts, and Firebase Hosting's reserved /__/ paths) always goes to the network.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  const own = url.origin === self.location.origin && !url.pathname.startsWith("/__/");
  const sdk = url.origin === "https://www.gstatic.com" && url.pathname.startsWith("/firebasejs/");
  if (!own && !sdk) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); return res; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});

// يخلي الصفحة تشتغل من غير نت بعد أول فتحة، ويجيب أحدث نسخة لما النت يبقى موجود
const CACHE = "southmed-lookup-v4";
const FILES = ["./", "index.html", "data.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "logo-cp.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  // نخزّن الملف من غير الـ query string، عشان data.js?t=... مايعملش نسخ كتير
  const url = new URL(e.request.url);
  const sameOrigin = url.origin === self.location.origin;
  const key = sameOrigin ? url.origin + url.pathname : e.request;
  e.respondWith(
    fetch(e.request, { cache: "no-store" })
      .then((res) => {
        if (res.ok && sameOrigin) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(key, copy));
        }
        return res;
      })
      .catch(() => caches.match(key).then((r) => r || caches.match("index.html")))
  );
});

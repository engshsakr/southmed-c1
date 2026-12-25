// يخلي الصفحة تشتغل من غير نت بعد أول فتحة، ويجيب أحدث نسخة لما النت يبقى موجود
// كل التطبيقات اللي على نفس حساب GitHub بتشارك مساحة تخزين واحدة. الصفحة دي بتتعامل بس مع اللي اسمه بيبدأ بـ PREFIX
// مع كل إصدار جديد: غيّر رقم CACHE. ومع كل تطبيق جديد: اختار PREFIX مختلف
const PREFIX = "southmed-lookup-";
const CACHE = PREFIX + "v5";
const FILES = ["./", "index.html", "data.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "logo-cp.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// القراءة من مخزن الصفحة دي بس، مش من مخازن التطبيقات التانية
function fromStore(key) {
  return caches.open(CACHE).then((c) => c.match(key).then((r) => r || c.match("index.html")));
}

// علامة إن الرد ده جه من النت فعلاً. النسخة المتخزنة عمرها ما بتاخد العلامة دي
function markFresh(res) {
  return new Response(res.body, {
    status: res.status,
    headers: { "Content-Type": res.headers.get("Content-Type") || "text/javascript; charset=utf-8", "X-SM-Source": "network" }
  });
}

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  // نخزّن الملف من غير الـ query string، عشان data.js?t=... مايعملش نسخ كتير
  const url = new URL(e.request.url);
  const sameOrigin = url.origin === self.location.origin;
  const key = sameOrigin ? url.origin + url.pathname : e.request;
  const isDataCheck = sameOrigin && url.pathname.endsWith("/data.js") && url.searchParams.has("t");
  e.respondWith(
    fetch(e.request, { cache: "no-store" })
      .then((res) => {
        if (res.ok && sameOrigin) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(key, copy));
          if (isDataCheck) return markFresh(res);
        }
        return res;
      })
      .catch(() => fromStore(key))
  );
});

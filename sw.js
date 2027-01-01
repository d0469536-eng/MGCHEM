/* Service Worker — MGCHEM (PWA)
   - صفحات النظام و CSS/JS: الشبكة أولًا (دائمًا أحدث نسخة) وعند انقطاع الإنترنت من الكاش.
   - الأيقونات: الكاش أولًا.  مكتبات CDN والخطوط (jsdelivr / cdnjs / Google Fonts): كاش فوري + تحديث بالخلفية.
   - لا يعترض أي طلب لقاعدة البيانات (Supabase) أو أي دومين آخر ← البيانات دائمًا مباشرة من السيرفر.
   عند تعديل هذا الملف غيّر VERSION. */
const VERSION = "mgchem-v62";
const STATIC = VERSION + "-static";
const RUNTIME = VERSION + "-runtime";
const PRECACHE = [
  "offline.html",
  "manifest.webmanifest",
  "favicon.ico",
  "assets/img/icon-192.png",
  "assets/img/icon-512.png",
  "latin-digits.js",
  "theme.css",
  "sidebar.css",
];
const LIB_HOSTS = ["cdn.jsdelivr.net", "cdnjs.cloudflare.com", "fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(STATIC);
    await Promise.all(PRECACHE.map((u) => c.add(u).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.indexOf(VERSION) !== 0).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", (e) => {
  if (e.data === "SKIP_WAITING") self.skipWaiting();
});

async function putRuntime(req, res) {
  if (res && res.ok && res.type !== "opaque") {
    const c = await caches.open(RUNTIME);
    c.put(req, res.clone());
  }
  return res;
}

async function networkFirst(req) {
  try {
    return await putRuntime(req, await fetch(req));
  } catch (err) {
    const hit = await caches.match(req);
    if (hit) return hit;
    throw err;
  }
}

async function cacheFirst(req) {
  const hit = await caches.match(req);
  if (hit) return hit;
  return putRuntime(req, await fetch(req));
}

async function staleWhileRevalidate(req) {
  const c = await caches.open(RUNTIME);
  const hit = await c.match(req);
  const net = fetch(req).then((res) => {
    if (res && (res.ok || res.type === "opaque")) c.put(req, res.clone());
    return res;
  }).catch(() => null);
  return hit || (await net) || Response.error();
}

async function navigate(req) {
  try {
    return await putRuntime(req, await fetch(req));
  } catch (err) {
    const hit = await caches.match(req, { ignoreSearch: true });
    return hit || (await caches.match("offline.html")) || Response.error();
  }
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  const lib = LIB_HOSTS.indexOf(url.hostname) !== -1;
  if (!same && !lib) return;                       // Supabase وغيره: مباشرة بدون تدخل
  if (same && url.pathname.endsWith("/sw.js")) return;

  if (req.mode === "navigate") { e.respondWith(navigate(req)); return; }
  if (lib) { e.respondWith(staleWhileRevalidate(req)); return; }
  if (same && /\/assets\//.test(url.pathname)) { e.respondWith(cacheFirst(req)); return; }
  e.respondWith(networkFirst(req));
});

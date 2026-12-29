// The Five-Day app without internet, and its daily reminder. Served at /five-day-plan/sw.js, so it only sees this study.
// The newest page always wins: the saved copy is used only when the network fails or takes over 3 seconds.
const CACHE = "five-day-plan-app-1", HOME = "/five-day-plan/", FONTS = ["https://fonts.googleapis.com", "https://fonts.gstatic.com"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.add(HOME)).catch(() => {}).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("five-day-plan-app-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

const good = r => r && (r.ok || r.type === "opaque") && !r.redirected;
async function fresh(e, key) {
  const c = await caches.open(CACHE), net = fetch(e.request).then(async r => { if (good(r)) await c.put(key, r.clone()); return r; });
  e.waitUntil(net.catch(() => {}));
  const old = await c.match(key); if (!old) return net;
  return Promise.race([net.catch(() => old), new Promise(ok => setTimeout(ok, 3000, old))]);
}
async function saved(e) { // fonts never change at their address
  const c = await caches.open(CACHE), old = await c.match(e.request); if (old) return old;
  const r = await fetch(e.request); if (good(r)) e.waitUntil(c.put(e.request, r.clone())); return r;
}
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET") return;
  if (FONTS.includes(u.origin)) return e.respondWith(saved(e));
  if (u.origin !== location.origin || !u.pathname.startsWith(HOME)) return; // never the plan, notes or sign-in under /api
  if (u.pathname === HOME || u.pathname === HOME + "index.html") return e.respondWith(fresh(e, HOME));
  if (/\.(js|png|webmanifest)$/.test(u.pathname)) e.respondWith(fresh(e, u.pathname));
});

self.addEventListener("push", e => {
  let m = {}; try { m = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(m.title || "Five-Day", { body: m.body || "", lang: m.lang || "en", dir: m.lang === "ar" ? "rtl" : "ltr", tag: "five-day-plan", icon: HOME + "icon-192.png?v=2" }));
});
// An open app is only brought forward, never reloaded: a recording may be running in it.
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => { const w = ws.find(w => new URL(w.url).pathname.startsWith(HOME)); return w ? w.focus() : self.clients.openWindow(HOME); }));
});

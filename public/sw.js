/* გარსი ოფლაინ მოსმენისთვის. ხმას service worker არ ეხება: ის Cache Storage-დან blob-ად უკრავს (lib/offline.ts) */
const SHELL = "shell-v1";
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(caches.open(SHELL).then((c) => Promise.allSettled(["/darbazi", "/icons/icon-192.png", "/icons/icon-512.png", "/sound/hush.m4a"].map((u) => c.add(u))))); });
self.addEventListener("activate", (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith("shell-") && k !== SHELL) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/") || e.request.headers.has("range")) return;
  if (u.pathname.startsWith("/_next/static/")) { e.respondWith(caches.open(SHELL).then(async (c) => (await c.match(e.request)) || fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }))); return; }
  // გვერდები ყოველთვის ქსელიდან მოდის, რომ თარიღი ახალი იყოს; ქსელის გარეშე კი შენახული დარბაზი იხსნება
  if (e.request.mode === "navigate") e.respondWith(fetch(e.request).then((r) => { if (r.ok && u.pathname === "/darbazi") { const copy = r.clone(); caches.open(SHELL).then((c) => c.put("/darbazi", copy)); } return r; }).catch(async () => (await caches.match("/darbazi")) || Response.error()));
});

"use client";
import type { Mix, Timeline } from "./release";
/** ოფლაინ ასლი: მთელი სპექტაკლი ერთ ფაილად Cache Storage-ში. ერთნაირად მუშაობს iPhone-სა და Android-ზე */
const NAME = "offline-plays", SHELL = "shell-v2";
const dir = (play: string) => `/offline/${play}/`, key = (play: string, b: string, mix: Mix) => `${dir(play)}${b}/${mix}.m4a`, tl = (play: string, b: string) => `${dir(play)}${b}/timeline.json`;
const has = () => typeof caches !== "undefined";
const urls = new Map<string, string>();
export async function offlineUrl(play: string, b: string, mix: Mix) {
  if (!has()) return null; const k = key(play, b, mix); if (urls.has(k)) return urls.get(k)!;
  try { const r = await (await caches.open(NAME)).match(k); if (!r) return null; const u = URL.createObjectURL(await r.blob()); urls.set(k, u); return u; } catch { return null; }
}
export async function hasOffline(play: string, b: string, mix: Mix) { if (!has()) return false; try { return !!(await (await caches.open(NAME)).match(key(play, b, mix))); } catch { return false; } }
export async function offlineTimeline(play: string, b: string): Promise<Timeline | null> { if (!has()) return null; try { const r = await (await caches.open(NAME)).match(tl(play, b)); return r ? await r.json() : null; } catch { return null; } }
/** ამ სპექტაკლის ყველა შენახული ასლი, ან ყველა, გარდა ერთი აწყობისა */
async function clear(play: string, except?: string) { const c = await caches.open(NAME); for (const r of await c.keys()) { const p = new URL(r.url).pathname; if (p.startsWith(dir(play)) && !(except && p.startsWith(dir(play) + except))) await c.delete(r); } }
export async function download(play: string, b: string, mix: Mix, onProgress: (p: number) => void) {
  const r = await fetch(`/api/plays/${play}/audio/${b}/download/${mix}.m4a`); if (!r.ok || !r.body) throw new Error(String(r.status));
  const total = Number(r.headers.get("x-size") ?? r.headers.get("content-length")) || 0, parts: BlobPart[] = []; let n = 0; const rd = r.body.getReader();
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value as BlobPart); n += value.length; onProgress(total ? Math.min(99, Math.round((n / total) * 100)) : 0); }
  if (total && n !== total) throw new Error("incomplete");
  const c = await caches.open(NAME), t = await fetch(`/api/plays/${play}/timeline`); if (!t.ok) throw new Error("timeline");
  // დარბაზის გვერდი და მისი კოდიც უნდა შეინახოს: პირველ სტუმრობაზე service worker მათ ჯერ ვერ ხედავს
  const shell = await caches.open(SHELL), code = performance.getEntriesByType("resource").map((e) => new URL(e.name)).filter((u) => u.origin === location.origin && u.pathname.startsWith("/_next/static/")).map((u) => u.pathname + u.search);
  await shell.add(`/${play}/darbazi`); await Promise.allSettled([...new Set(code)].map(async (u) => (await shell.match(u)) ?? shell.add(u)));
  await c.put(tl(play, b), t); await c.put(key(play, b, mix), new Response(new Blob(parts, { type: "audio/mp4" }), { headers: { "Content-Type": "audio/mp4", "Content-Length": String(n) } }));
  await clear(play, b); void navigator.storage?.persist?.(); onProgress(100);
}
export async function removeOffline(play: string) { for (const [k, u] of urls) if (k.startsWith(dir(play))) { URL.revokeObjectURL(u); urls.delete(k); } await clear(play); }

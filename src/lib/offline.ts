"use client";
import type { Mix, Timeline } from "./release";
/** ოფლაინ ასლი: მთელი სპექტაკლი ერთ ფაილად Cache Storage-ში. ერთნაირად მუშაობს iPhone-სა და Android-ზე */
const NAME = "darispani-offline";
const key = (b: string, mix: Mix) => `/offline/${b}/${mix}.m4a`, tl = (b: string) => `/offline/${b}/timeline.json`;
const has = () => typeof caches !== "undefined";
const urls = new Map<string, string>();
export async function offlineUrl(b: string, mix: Mix) {
  if (!has()) return null; const k = key(b, mix); if (urls.has(k)) return urls.get(k)!;
  try { const r = await (await caches.open(NAME)).match(k); if (!r) return null; const u = URL.createObjectURL(await r.blob()); urls.set(k, u); return u; } catch { return null; }
}
export async function hasOffline(b: string, mix: Mix) { if (!has()) return false; try { return !!(await (await caches.open(NAME)).match(key(b, mix))); } catch { return false; } }
export async function offlineTimeline(b: string): Promise<Timeline | null> { if (!has()) return null; try { const r = await (await caches.open(NAME)).match(tl(b)); return r ? await r.json() : null; } catch { return null; } }
export async function download(b: string, mix: Mix, onProgress: (p: number) => void) {
  const r = await fetch(`/api/audio/${b}/download/${mix}.m4a`); if (!r.ok || !r.body) throw new Error(String(r.status));
  const total = Number(r.headers.get("x-size") ?? r.headers.get("content-length")) || 0, parts: BlobPart[] = []; let n = 0; const rd = r.body.getReader();
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value as BlobPart); n += value.length; onProgress(total ? Math.min(99, Math.round((n / total) * 100)) : 0); }
  if (total && n !== total) throw new Error("incomplete");
  const c = await caches.open(NAME), t = await fetch("/api/timeline"); if (!t.ok) throw new Error("timeline");
  await c.put(tl(b), t); await c.put(key(b, mix), new Response(new Blob(parts, { type: "audio/mp4" }), { headers: { "Content-Type": "audio/mp4", "Content-Length": String(n) } }));
  void navigator.storage?.persist?.(); onProgress(100);
}
export async function removeOffline() { for (const u of urls.values()) URL.revokeObjectURL(u); urls.clear(); await caches.delete(NAME); }

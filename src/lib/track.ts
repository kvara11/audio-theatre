"use client";
type Ev = { play?: string; type: "here" | "enter" | "progress" | "leave" | "complete" | "share"; place?: "afisha" | "foyer" | "hall" | "finale"; pos?: number; stalls?: number; mix?: "binaural" | "stereo" };
let first: Promise<unknown> | null = null;
/** პირველი სიგნალი cookie-ს იღებს; სანამ ის დაბრუნდება, დანარჩენი ელოდება. თორემ ერთი მსმენელი ორად დაითვლებოდა */
export async function track(e: Ev): Promise<number | null> {
  const send = async () => { try { const r = await fetch("/api/events", { method: "POST", body: JSON.stringify(e), keepalive: true }); return r.ok ? ((await r.json()) as { n: number | null }).n : null; } catch { return null; } };
  if (!first) { const p = send(); first = p; return p; }
  await first; return send();
}
export const trackLeave = (e: Ev) => navigator.sendBeacon("/api/events", JSON.stringify(e));

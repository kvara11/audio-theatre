"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { clockOffset, phaseAt, type ClockSample, type Phase, type Show } from "./phase";

/**
 * ერთიანი საათი. მოწყობილობის თარიღს საერთოდ არ ვეკითხებით: სერვერის დრო + performance.now(),
 * ამიტომ არასწორად დაყენებული ტელეფონი დარბაზს არ აცდება.
 */
export interface Hall extends Show { ready: boolean; synced: boolean; online: boolean }
let base: number | null = null;
let hall: Hall = { premiereAt: null, durationMs: 0, ready: false, synced: false, online: true };
const subs = new Set<() => void>();
const set = (p: Partial<Hall>) => { const n = { ...hall, ...p }; if (JSON.stringify(n) !== JSON.stringify(hall)) { hall = n; subs.forEach((f) => f()); } };

export const seed = (serverNow: number, show: Show & { ready: boolean }) => { if (base === null) { base = serverNow - performance.now(); hall = { ...hall, ...show }; } };
export const serverNow = () => (base === null ? Date.now() : base + performance.now());
export const getHall = () => hall;

export async function sync(rounds = 5) {
  const samples: ClockSample[] = [];
  for (let i = 0; i < rounds; i++) {
    const sent = performance.now();
    try {
      const r = await fetch("/api/clock", { cache: "no-store", signal: AbortSignal.timeout(6000) });
      const received = performance.now(); if (!r.ok) throw 0;
      const j = (await r.json()) as { t: number; at: number | null; d: number; r: boolean };
      samples.push({ sent, received, server: j.t }); set({ premiereAt: j.at, durationMs: j.d, ready: j.r, online: true });
    } catch { set({ online: false }); break; }
    await new Promise((f) => setTimeout(f, 120));
  }
  if (samples.length) { base = clockOffset(samples).offset; set({ synced: true }); }
  return samples.length > 0;
}
let started = false;
function start() {
  if (started) return; started = true;
  void sync();
  setInterval(() => void sync(2), 60_000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) void sync(3); }); // ძილის შემდეგ performance.now() შეიძლება ჩამორჩეს
  addEventListener("online", () => void sync(3));
}

export interface Initial { serverNow: number; show: Show & { ready: boolean } }
export function useHall(initial: Initial, everyMs = 1000): { now: number; phase: Phase; hall: Hall } {
  const h = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => hall, () => hall);
  const [now, setNow] = useState(initial.serverNow);
  useEffect(() => { seed(initial.serverNow, initial.show); start(); setNow(serverNow()); const t = setInterval(() => setNow(serverNow()), everyMs); return () => clearInterval(t); }, [everyMs]); // eslint-disable-line
  const show = h.durationMs ? h : { ...h, ...initial.show };
  return { now, phase: phaseAt(now, show), hall: show };
}

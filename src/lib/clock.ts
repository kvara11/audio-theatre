"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { clockOffset, phaseAt, type ClockSample, type Phase, type Show } from "./phase";

/**
 * ერთიანი საათი. მოწყობილობის თარიღს საერთოდ არ ვეკითხებით: სერვერის დრო + performance.now(),
 * ამიტომ არასწორად დაყენებული ტელეფონი დარბაზს არ აცდება.
 */
export interface Hall extends Show { play: string; ready: boolean; synced: boolean; online: boolean }
let base: number | null = null;
let hall: Hall = { play: "", premiereAt: null, durationMs: 0, ready: false, synced: false, online: true };
const subs = new Set<() => void>();
const set = (p: Partial<Hall>) => { const n = { ...hall, ...p }; if (JSON.stringify(n) !== JSON.stringify(hall)) { hall = n; subs.forEach((f) => f()); } };

/** გვერდის სპექტაკლი. სხვა სპექტაკლზე გადასვლისას საათი იგივე რჩება, დარბაზის დრო კი იცვლება */
export const seed = (i: Initial) => { base ??= i.serverNow - performance.now(); if (hall.play !== i.play) set({ play: i.play, premiereAt: i.show.premiereAt, always: i.show.always, durationMs: i.show.durationMs, ready: i.show.ready }); };
export const serverNow = () => (base === null ? Date.now() : base + performance.now());
export const getHall = () => hall;

export async function sync(rounds = 5) {
  const samples: ClockSample[] = [], play = hall.play; if (!play) return false;
  for (let i = 0; i < rounds; i++) {
    const sent = performance.now();
    try {
      const r = await fetch(`/api/plays/${play}/clock`, { cache: "no-store", signal: AbortSignal.timeout(6000) });
      const received = performance.now(); if (!r.ok) throw 0;
      const j = (await r.json()) as { t: number; at: number | null; d: number; r: boolean; a: boolean };
      samples.push({ sent, received, server: j.t }); if (hall.play === play) set({ premiereAt: j.at, always: j.a, durationMs: j.d, ready: j.r, online: true });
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

export interface Initial { play: string; serverNow: number; show: Show & { ready: boolean } }
export function useHall(initial: Initial, everyMs = 1000): { now: number; phase: Phase; hall: Hall } {
  const h = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => hall, () => hall);
  const [now, setNow] = useState(initial.serverNow);
  useEffect(() => { seed(initial); start(); setNow(serverNow()); const t = setInterval(() => setNow(serverNow()), everyMs); return () => clearInterval(t); }, [everyMs, initial.play]); // eslint-disable-line
  const show = h.play === initial.play ? h : { ...h, ...initial.show, play: initial.play };
  return { now, phase: phaseAt(now, show), hall: show };
}

"use client";
import { countdown } from "@/lib/phase";
import { m } from "@/lib/text";
const two = (n: number) => String(n).padStart(2, "0");
export function Countdown({ ms, label }: { ms: number; label: string }) {
  const c = countdown(ms), u = m.units;
  const parts = c.days > 0 ? [[c.days, u.days], [c.hours, u.hours], [c.minutes, u.minutes]] as const : c.hours > 0 ? [[c.hours, u.hours], [two(c.minutes), u.minutes], [two(c.seconds), u.seconds]] as const : [[c.minutes, u.minutes], [two(c.seconds), u.seconds]] as const;
  return <div className="countdown" role="timer" aria-live="off"><span className="countdown-label">{label}</span><span className="countdown-parts">{parts.map(([n, l]) => <span key={l}><b suppressHydrationWarning>{n}</b> {l}</span>)}</span></div>;
}

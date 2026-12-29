"use client";
import { useMemo } from "react";
import type { Cue, Timeline } from "@/lib/release";
import { MOTIFS } from "@/design/motifs";
import { m, type Who } from "@/lib/text";
/** მსმენელი ბოლოში ზის. ჭიქა იქ დგას, საიდანაც ხმა მოდის: კუთხე და მანძილი პირდაპირ მიქსიდანაა */
const place = (az: number, dist: number) => { const a = (az * Math.PI) / 180, r = 10 + 17 * Math.min(dist, 3.6) ** 0.6; let x = 50 - r * Math.sin(a), y = 60 - r * Math.cos(a); const k = Math.hypot((x - 50) / 32, (y - 44) / 21); if (k > 1) { x = 50 + (x - 50) / k; y = 44 + (y - 44) / k; } return { x, y }; }; // სუფრის კიდეს არავინ სცდება
export function Table({ tl, scene, time, speaking }: { tl: Timeline | null; scene: number; time: number; speaking: Cue[] }) {
  const inScene = useMemo(() => { const map = new Map<string, Cue[]>(); for (const c of tl?.cues ?? []) if (c.scene === scene) map.set(c.who, [...(map.get(c.who) ?? []), c]); return map; }, [tl, scene]);
  const broken = !!tl?.marks.some((k) => k.name === "cup-break" && k.at <= time);
  return (
    <svg className="table" viewBox="0 0 100 86" role="img" aria-label={`${m.hall.seatLabel}: ${speaking.map((c) => m.cast[c.who as Who].name).join(", ") || "სიჩუმე"}`}>
      <ellipse cx="50" cy="44" rx="40" ry="31" className="table-cloth" />
      <ellipse cx="50" cy="44" rx="37.5" ry="28.6" className="table-edge" />
      {(Object.keys(m.cast) as Who[]).map((w) => {
        const cs = inScene.get(w), here = !!cs?.length, last = cs?.findLast((c) => c.start <= time + 0.4) ?? cs?.[0], on = speaking.some((c) => c.who === w), pos = last ? place(last.az, last.dist) : { x: 50, y: 44 }, cup = w === "karozhna" && broken;
        return <g key={w} className="seat" data-here={here || undefined} data-on={on || undefined} style={{ transform: `translate(${pos.x}px, ${pos.y}px)` }}><g className="cup" transform="translate(-5 -6) scale(.1)">{cup ? <path className="cup-f" d="M8 82 L30 70 L42 84 Z M46 88 L52 64 L70 86 Z M72 80 L92 72 L90 88 Z M30 58 L44 52 L40 66 Z M62 56 L74 60 L64 68 Z" /> : <><path className="cup-f" fillRule="evenodd" d={MOTIFS.glass.f.join(" ")} /><path className="cup-c" d={MOTIFS.glass.c.join(" ")} /></>}</g><text y="8.6" textAnchor="middle">{m.cast[w].name}</text></g>;
      })}
      <g className="me"><circle cx="50" cy="60" r="2.2" /><text x="50" y="67.5" textAnchor="middle">{m.hall.you}</text></g>
    </svg>
  );
}

"use client";
import { useMemo } from "react";
import type { Cue, Timeline } from "@/lib/release";
import { MOTIFS } from "@/design/motifs";
import { m } from "@/lib/text";
import { usePlay } from "@/lib/play";
import { seats } from "@/lib/seats";
/** მსმენელი ბოლოში ზის. ხატულა იქ დგას, საიდანაც ხმა მოდის */
export function Table({ tl, scene, time, speaking }: { tl: Timeline | null; scene: number; time: number; speaking: Cue[] }) {
  const { cast, motifs, broken: crack } = usePlay(), glyph = MOTIFS[motifs.seat];
  const inScene = useMemo(() => { const map = new Map<string, Cue[]>(); for (const c of tl?.cues ?? []) if (c.scene === scene) map.set(c.who, [...(map.get(c.who) ?? []), c]); return map; }, [tl, scene]);
  const broken = !!crack && !!tl?.marks.some((k) => k.name === crack.mark && k.at <= time);
  const at = seats([...inScene].map(([id, cs]) => { const c = cs.findLast((x) => x.start <= time + 0.4) ?? cs[0]; return { id, name: cast[id]?.name ?? "", az: c.az, dist: c.dist }; }));
  return (
    <svg className="table" viewBox="0 0 100 86" role="img" aria-label={`${m.hall.seatLabel}: ${speaking.map((c) => cast[c.who]?.name).join(", ") || "სიჩუმე"}`}>
      <ellipse cx="50" cy="44" rx="40" ry="31" className="table-cloth" />
      <ellipse cx="50" cy="44" rx="37.5" ry="28.6" className="table-edge" />
      {Object.keys(cast).map((w) => {
        const cs = inScene.get(w), here = !!cs?.length, on = speaking.some((c) => c.who === w), pos = at[w] ?? { x: 50, y: 44 }, cup = broken && w === crack!.who;
        return <g key={w} className="seat" data-here={here || undefined} data-on={on || undefined} style={{ transform: `translate(${pos.x}px, ${pos.y}px)` }}><g className="cup" transform="translate(-5 -6) scale(.1)">{cup ? <path className="cup-f" d="M8 82 L30 70 L42 84 Z M46 88 L52 64 L70 86 Z M72 80 L92 72 L90 88 Z M30 58 L44 52 L40 66 Z M62 56 L74 60 L64 68 Z" /> : <><path className="cup-f" fillRule="evenodd" d={glyph.f.join(" ")} /><path className="cup-c" d={glyph.c.join(" ")} /></>}</g><text y="8.6" textAnchor="middle">{cast[w].name}</text></g>;
      })}
      <g className="me"><circle cx="50" cy="60" r="2.2" /><text x="50" y="67.5" textAnchor="middle">{m.hall.you}</text></g>
    </svg>
  );
}

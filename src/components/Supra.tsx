"use client";
import { usePlay } from "@/lib/play";
import { m } from "@/lib/text";
import { MotifMark } from "./Cloth";
/** აფიშის წრე: მოქმედი პირნი და კიდევ ერთი ადგილი, რომელიც მსმენელისაა */
export function Supra({ children, taken, onSeat }: { children: React.ReactNode; taken: boolean; onSeat?: () => void }) {
  const { seats, cast, castTitle, motifs } = usePlay(), step = (2 * Math.PI) / (seats.length + 1);
  return (
    <div className="supra">
      <ul className="supra-seats" aria-label={castTitle}>
        {seats.map((w, i) => { const a = Math.PI / 2 + (i + 1) * step; return <li key={w} style={{ left: `${(50 + 41 * Math.cos(a)).toFixed(2)}%`, top: `${(50 + 41 * Math.sin(a)).toFixed(2)}%` }}><MotifMark m={motifs.seat} size={52} /><span>{cast[w].name}</span></li>; })}
      </ul>
      <div className="supra-center">{motifs.center && <MotifMark m={motifs.center} size={96} />}{children}</div>
      <button type="button" className="supra-you" data-taken={taken || undefined} onClick={onSeat} aria-label={taken ? m.afisha.seatTaken : m.afisha.yourSeat}>
        <span className="supra-you-ring">{taken && <MotifMark m={motifs.seat} size={52} />}</span><span>{taken ? m.afisha.seatTaken : m.afisha.yourSeat}</span>
      </button>
    </div>
  );
}

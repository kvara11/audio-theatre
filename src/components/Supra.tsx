"use client";
import { m, type Who } from "@/lib/text";
import { MotifMark } from "./Cloth";
const ORDER: Who[] = ["pelagia", "natalia", "marta", "osiko", "onisime", "darispan", "karozhna"];
/** აფიშის სუფრა: შვიდი ჭიქა და მერვე ადგილი, რომელიც მსმენელისაა */
export function Supra({ children, taken, onSeat }: { children: React.ReactNode; taken: boolean; onSeat?: () => void }) {
  return (
    <div className="supra">
      <ul className="supra-seats" aria-label={m.afisha.castTitle}>
        {ORDER.map((w, i) => { const a = Math.PI / 2 + ((i + 1) * Math.PI) / 4; return <li key={w} style={{ left: `${50 + 41 * Math.cos(a)}%`, top: `${50 + 41 * Math.sin(a)}%` }}><MotifMark m="glass" size={52} /><span>{m.cast[w].name}</span></li>; })}
      </ul>
      <div className="supra-center">{children}</div>
      <button type="button" className="supra-you" data-taken={taken || undefined} onClick={onSeat} aria-label={taken ? m.afisha.seatTaken : m.afisha.take}>
        <span className="supra-you-ring">{taken && <MotifMark m="glass" size={52} />}</span><span>{taken ? m.afisha.seatTaken : m.afisha.yourSeat}</span>
      </button>
    </div>
  );
}

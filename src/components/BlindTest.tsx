"use client";
import { useState } from "react";
import { fill, m } from "@/lib/text";
const Q = ["natural", "emotion", "pronunciation", "keepGoing"] as const;
export function BlindTest({ k, count }: { k: string; count: number }) {
  const [reveal, setReveal] = useState<string[] | null>(null);
  return <>{Array.from({ length: count }, (_, i) => <Version key={i} k={k} slot={i} onReveal={setReveal} />)}{reveal && <section role="status"><h2>{m.test.done}</h2><ol className="reveal">{reveal.map((r, i) => <li key={r}>{fill(m.test.version, { letter: "აბგდევ"[i] })}: {r}</li>)}</ol></section>}</>;
}
function Version({ k, slot, onReveal }: { k: string; slot: number; onReveal: (r: string[]) => void }) {
  const t = m.test, [v, setV] = useState<Partial<Record<(typeof Q)[number], number>>>({}), [note, setNote] = useState(""), [msg, setMsg] = useState("");
  const save = async () => { if (Q.some((q) => !v[q])) return setMsg(t.missing); try { const r = await fetch("/api/ratings", { method: "POST", body: JSON.stringify({ k, slot, ...v, note }) }); if (!r.ok) throw 0; const j = await r.json(); setMsg(t.saved); if (j.reveal) onReveal(j.reveal); } catch { setMsg(t.failed); } };
  return <section className="version"><h2>{fill(t.version, { letter: "აბგდევ"[slot] })}</h2><audio controls preload="none" src={`/api/test-audio/${slot}?k=${encodeURIComponent(k)}`} />
    {Q.map((q) => <fieldset key={q}><legend>{t.q[q]}</legend><div className="scale"><small>{t.low}</small>{[1, 2, 3, 4, 5].map((n) => <label key={n}><input type="radio" name={`${slot}-${q}`} checked={v[q] === n} onChange={() => setV({ ...v, [q]: n })} /><span>{n}</span></label>)}<small>{t.high}</small></div></fieldset>)}
    <label>{t.note}<textarea rows={2} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} /></label><button type="button" className="btn" onClick={save}>{t.save}</button><p role="status">{msg}</p></section>;
}

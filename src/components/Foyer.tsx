"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useHall, type Initial } from "@/lib/clock";
import { bellsRung } from "@/lib/phase";
import { fill, m } from "@/lib/text";
import { usePlay } from "@/lib/play";
import { track } from "@/lib/track";
import { CastList } from "./Afisha";
import { Border, MotifMark } from "./Cloth";
import { Countdown } from "./Countdown";

export function Foyer({ initial }: { initial: Initial }) {
  const play = usePlay(), { slug } = play, { now, phase, hall } = useHall(initial), f = m.foyer, [people, setPeople] = useState<number | null>(null);
  useEffect(() => { const beat = () => void track({ play: slug, type: "here", place: "foyer" }).then(setPeople); beat(); const t = setInterval(beat, 20_000); return () => clearInterval(t); }, [slug]);
  const at = hall.premiereAt, rung = at ? bellsRung(now, at) : 0;
  return (
    <main className="cloth foyer">
      <Border />
      <header className="foyer-head">
        <h1>{f.title}</h1>
        {phase === "announced" ? <><p>{f.tooEarly}</p>{at && <Countdown ms={at - now} label={f.until} />}<Link className="btn" href={`/${slug}`}>{m.ticket.toPlay}</Link></> : (
          <>
            {at && now < at && <Countdown ms={at - now} label={f.until} />}
            {phase === "foyer" && <Bells rung={rung} />}
            <Link className="btn" href={`/${slug}/darbazi`}>{phase === "foyer" ? f.enter : m.afisha.openHall}</Link>
            {phase === "foyer" && <p className="hint">{f.enterHint}</p>}
            {people !== null && people > 1 && <p className="people">{fill(f.people, { n: people })}</p>}
          </>
        )}
      </header>
      <HeadphoneCheck />
      <section className="programme"><h2>{f.programme}</h2><p className="programme-title">{play.author}. {play.title}. {play.subtitle}.</p>{play.story.map((t) => <p key={t}>{t}</p>)}<h3>{f.castTitle}</h3><CastList /><h3>{f.glossaryTitle}</h3><dl className="glossary">{play.glossary.map(([w, d]) => <div key={w}><dt>{w}</dt><dd>{d}</dd></div>)}</dl></section>
      <Border flip />
    </main>
  );
}
/** თეატრის ზარები: პირველი 15, მეორე 5, მესამე 1 წუთით ადრე */
function Bells({ rung }: { rung: number }) {
  const [on, setOn] = useState(false), last = useRef(rung), audio = useRef<HTMLAudioElement>(null);
  useEffect(() => { if (rung > last.current && on) { audio.current!.src = `/sound/bell-${rung}.m4a`; void audio.current!.play().catch(() => {}); } last.current = rung; }, [rung, on]);
  return <div className="bells"><p role="status">{m.foyer.bells[rung]}</p><button type="button" className="btn quiet" aria-pressed={on} onClick={() => { const n = !on; setOn(n); if (n) { audio.current!.src = "/sound/bell-1.m4a"; audio.current!.volume = 0.6; void audio.current!.play().catch(() => {}); } }}>{on ? m.foyer.bellsReady : m.foyer.bellsOn}</button><audio ref={audio} /></div>;
}
function HeadphoneCheck() {
  const f = m.foyer, audio = useRef<HTMLAudioElement>(null), [order, setOrder] = useState<("left" | "right")[] | null>(null), [step, setStep] = useState(0), [res, setRes] = useState<"ok" | "swapped" | "mono" | null>(null), [right, setRight] = useState(0);
  const playSide = (s: "left" | "right") => { audio.current!.src = `/sound/check-${s}.m4a`; void audio.current!.play().catch(() => {}); };
  const begin = () => { const o: ("left" | "right")[] = Math.random() < 0.5 ? ["left", "right"] : ["right", "left"]; setOrder(o); setStep(0); setRight(0); setRes(null); playSide(o[0]); };
  const answer = (a: "left" | "right" | "both") => {
    if (a === "both") { setRes("mono"); return; } const r = right + (a === order![step] ? 1 : 0);
    if (step === 0) { setRight(r); setStep(1); playSide(order![1]); } else setRes(r === 2 ? "ok" : r === 0 ? "swapped" : "mono");
  };
  return (
    <section className="check" aria-labelledby="check-h"><h2 id="check-h">{f.checkTitle}</h2>
      <div role="status">{res ? <p className={res === "ok" ? "check-ok" : "check-bad"}>{f[res]}</p> : <p>{order ? f.question : f.checkIntro}</p>}</div>
      {order && !res ? <div className="check-answers"><button type="button" className="btn quiet" onClick={() => answer("left")}>{f.heardLeft}</button><MotifMark m="glass" size={64} /><button type="button" className="btn quiet" onClick={() => answer("right")}>{f.heardRight}</button><button type="button" className="link" onClick={() => answer("both")}>{f.heardBoth}</button></div> : <button type="button" className="btn quiet" onClick={begin}>{res ? f.again : f.checkTitle}</button>}
      <audio ref={audio} />
    </section>
  );
}

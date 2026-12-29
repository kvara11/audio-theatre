"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useHall, type Initial } from "@/lib/clock";
import { dateParts, fill, m, type Who } from "@/lib/text";
import { track } from "@/lib/track";
import { Border, MotifMark } from "./Cloth";
import { Countdown } from "./Countdown";
import { Supra } from "./Supra";

export function Afisha({ initial, ticket, minutes, aiNote, trailer }: { initial: Initial; ticket: string | null; minutes: number; aiNote: string; trailer: boolean }) {
  const { now, phase, hall } = useHall(initial), a = m.afisha, date = hall.premiereAt ? dateParts(hall.premiereAt) : null;
  const [token, setToken] = useState(ticket), input = useRef<HTMLInputElement>(null);
  useEffect(() => { void track({ type: "here", place: "afisha" }); }, []);
  const goLink = phase === "foyer" ? <Link className="btn" href="/foie">{a.openFoyer}</Link> : phase === "live" ? <><p>{a.liveNow}</p><Link className="btn" href="/darbazi">{a.openHall}</Link></> : phase === "open" ? <><p>{a.afterPremiere}</p><Link className="btn" href="/darbazi">{a.listen}</Link></> : null;
  return (
    <main className="cloth">
      <Border />
      <section className="hero">
        <header className="hero-head">
          <p className="author">{m.play.author}</p>
          <h1 aria-label={m.play.title}>{m.play.titleCaps.map((l) => <span key={l} aria-hidden="true">{l}</span>)}</h1>
          <p className="hero-form">{fill(a.form, { minutes })}</p>
        </header>
        <div className="hero-table">
          <Supra taken={!!token} onSeat={() => (token ? location.assign(`/bileti/${token}`) : input.current?.focus())}>
            {date ? <><span className="date-day">{date.day}</span><span>{date.weekday}, {date.time}</span></> : <span className="date-day">{a.dateSoon}</span>}
          </Supra>
        </div>
        <div className="hero-act">
          <p className="lead">{a.lead}</p>
          {hall.premiereAt && now < hall.premiereAt && <Countdown ms={hall.premiereAt - now} label={a.until} />}
          {goLink && (hall.ready || phase === "foyer" ? <div className="go">{goLink}</div> : <p>{a.notReady}</p>)}
          {phase === "announced" && (token ? <Link className="btn" href={`/bileti/${token}`}>{m.mail.ticket.cta}</Link> : <TicketForm input={input} noDate={!date} onTaken={setToken} />)}
          {trailer && <Trailer />}
        </div>
      </section>
      <Border flip />
      <section className="prose"><h2>{a.storyTitle}</h2>{a.story.map((t) => <p key={t}>{t}</p>)}</section>
      <section className="cast"><h2>{a.castTitle}</h2><CastList /><p className="ai-note">{aiNote}</p></section>
      <section className="prose"><h2>{a.howTitle}</h2><ol>{a.how.map((t) => <li key={t}>{t}</li>)}</ol><p className="ear">{a.headphones}</p></section>
      <footer><Border /><p><Link href="/konfidencialoba">{a.privacyLink}</Link></p></footer>
    </main>
  );
}
export function CastList() { return <dl className="cast-list">{(Object.keys(m.cast) as Who[]).map((w) => <div key={w}><dt>{m.cast[w].full}</dt><dd>{m.cast[w].about}</dd></div>)}</dl>; }

function TicketForm({ input, noDate, onTaken }: { input: React.RefObject<HTMLInputElement | null>; noDate: boolean; onTaken: (t: string) => void }) {
  const a = m.afisha, [busy, setBusy] = useState(false), [msg, setMsg] = useState<{ bad: boolean; t: string } | null>(null);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const email = input.current!.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { setMsg({ bad: true, t: a.badEmail }); input.current!.focus(); return; }
    setBusy(true); setMsg(null);
    try {
      const r = await fetch("/api/tickets", { method: "POST", body: JSON.stringify({ email, source: new URLSearchParams(location.search).get("s") ?? undefined }) });
      if (r.ok) { const j = (await r.json()) as { token: string | null }; if (j.token) onTaken(j.token); else setMsg({ bad: false, t: a.alreadyHave }); }
      else setMsg({ bad: true, t: r.status === 429 ? a.tooMany : r.status === 400 ? a.badEmail : a.takeFailed });
    } catch { setMsg({ bad: true, t: a.takeFailed }); } finally { setBusy(false); }
  }
  return (
    <form className="ticket-form" onSubmit={submit} noValidate>
      {noDate && <p>{a.dateSoonLong}</p>}
      <label htmlFor="email">{a.emailLabel}</label>
      <div className="field"><input ref={input} id="email" name="email" type="email" autoComplete="email" inputMode="email" aria-describedby="email-hint email-msg" aria-invalid={msg?.bad || undefined} /><button className="btn" disabled={busy}>{busy ? a.taking : a.take}</button></div>
      <p id="email-hint" className="hint">{a.emailHint} <Link href="/konfidencialoba">{a.privacyLink}</Link></p>
      <p id="email-msg" role="status" className={msg?.bad ? "msg bad" : "msg"}>{msg?.t}</p>
    </form>
  );
}
function Trailer() {
  const ref = useRef<HTMLAudioElement>(null), [on, setOn] = useState(false);
  return <div className="trailer"><button type="button" className="btn quiet" aria-pressed={on} onClick={() => { const x = ref.current!; if (on) x.pause(); else { x.currentTime = 0; void x.play(); } }}><MotifMark m="hen" size={34} />{on ? m.afisha.trailerStop : m.afisha.trailer}</button><audio ref={ref} src="/sound/trailer.m4a" preload="none" onPlay={() => setOn(true)} onPause={() => setOn(false)} onEnded={() => setOn(false)} /></div>;
}

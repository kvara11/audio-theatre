"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useHall, type Initial } from "@/lib/clock";
import { usePlay } from "@/lib/play";
import { dateParts, fill, m } from "@/lib/text";
import { track } from "@/lib/track";
import { Border, MotifMark } from "./Cloth";
import { Countdown } from "./Countdown";
import { Supra } from "./Supra";
import { TopBar } from "./TopBar";

/** state: soon მზადდება, closed სალარო არ არის, open იყიდება. price null = უფასო */
export type Offer = { state: "soon" | "closed" | "open"; price: string | null; test: boolean };
export function Afisha({ initial, ticket, minutes, aiNote, preview, offer, payment }: { initial: Initial; ticket: string | null; minutes: number; aiNote: string; preview: boolean; offer: Offer; payment: string | null }) {
  const play = usePlay(), { slug } = play, { now, phase, hall } = useHall(initial), a = m.afisha, date = hall.premiereAt && phase !== "open" ? dateParts(hall.premiereAt) : null, input = useRef<HTMLInputElement>(null);
  useEffect(() => { void track({ play: slug, type: "here", place: "afisha" }); }, [slug]);
  const seat = () => (ticket ? location.assign(`/bileti/${ticket}`) : input.current ? input.current.focus() : document.getElementById("bileti")?.scrollIntoView());
  return (
    <main className="cloth">
      <TopBar />
      <Border />
      <section className="hero">
        <header className="hero-head">
          <p className="author">{play.author}</p>
          <h1 aria-label={play.title}>{play.titleCaps.map((l) => <span key={l} aria-hidden="true">{l}</span>)}</h1>
          <p className="hero-form">{fill(a.form, { minutes })}</p>
        </header>
        <div className="hero-table">
          <Supra taken={!!ticket} onSeat={seat}>
            {date ? <><span className="date-day">{date.day}</span><span>{date.weekday}, {date.time}</span></> : <span className={phase === "open" ? "date-word" : "date-day"}>{phase === "open" ? a.openNow : a.dateSoon}</span>}
          </Supra>
        </div>
        <div className="hero-act" id="bileti">
          <p className="lead">{play.lead}</p>
          {hall.premiereAt && now < hall.premiereAt && <Countdown ms={hall.premiereAt - now} label={a.until} />}
          {ticket ? (phase === "announced" ? <Link className="btn" href={`/bileti/${ticket}`}>{a.toTicket}</Link>
            : phase === "foyer" ? <Link className="btn" href={`/${slug}/foie`}>{a.openFoyer}</Link>
            : !hall.ready ? <p>{a.notReady}</p>
            : <div className="go"><p>{phase === "live" ? a.liveNow : a.afterPremiere}</p><Link className="btn" href={`/${slug}/darbazi`}>{phase === "live" ? a.openHall : a.listen}</Link></div>)
            : offer.state === "open" ? <TicketForm input={input} offer={offer} payment={payment} live={phase === "live"} /> : <p className="prose-line">{offer.state === "soon" ? a.soonLong : a.closed}</p>}
          {preview && <Preview slug={slug} />}
        </div>
      </section>
      <Border flip />
      <section className="prose"><h2>{play.storyTitle}</h2>{play.story.map((t) => <p key={t}>{t}</p>)}</section>
      <section className="cast"><h2>{play.castTitle}</h2><CastList /><p className="ai-note">{aiNote}</p></section>
      <section className="prose"><h2>{a.howTitle}</h2><ol>{(hall.premiereAt && phase !== "open" ? a.how : a.howOpen).map((t) => <li key={t}>{t}</li>)}</ol><p className="ear">{play.headphones}</p></section>
      <footer><Border /><p><Link href="/">{m.home.all}</Link> <Link href="/konfidencialoba">{a.privacyLink}</Link></p></footer>
    </main>
  );
}
export function CastList() { const { cast } = usePlay(); return <dl className="cast-list">{Object.entries(cast).map(([w, c]) => <div key={w}><dt>{c.full}</dt><dd>{c.about}</dd></div>)}</dl>; }

function TicketForm({ input, offer, payment, live }: { input: React.RefObject<HTMLInputElement | null>; offer: Offer; payment: string | null; live: boolean }) {
  const { slug } = usePlay(), a = m.afisha, [busy, setBusy] = useState(false), [msg, setMsg] = useState<{ bad: boolean; t: string } | null>(payment ? { bad: payment !== "ukve", t: payment === "ukve" ? a.alreadyHave : a.payFailed } : null);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const email = input.current!.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { setMsg({ bad: true, t: a.badEmail }); input.current!.focus(); return; }
    setBusy(true); setMsg(null);
    try {
      const r = await fetch("/api/orders", { method: "POST", body: JSON.stringify({ play: slug, email, source: new URLSearchParams(location.search).get("s") ?? undefined }) });
      if (r.ok) { const j = (await r.json()) as { go?: string; have?: true }; if (j.go) { location.assign(j.go); return; } setMsg({ bad: false, t: a.alreadyHave }); }
      else setMsg({ bad: true, t: r.status === 429 ? a.tooMany : r.status === 400 ? a.badEmail : r.status === 409 ? a.closed : a.takeFailed });
    } catch { setMsg({ bad: true, t: a.takeFailed }); }
    setBusy(false);
  }
  // ბანკის გვერდიდან „უკან“ დაბრუნებისას ბრაუზერი ძველ გვერდს აცოცხლებს, ღილაკი კი დაბლოკილი რჩებოდა
  useEffect(() => { const f = (e: PageTransitionEvent) => { if (e.persisted) setBusy(false); }; addEventListener("pageshow", f); return () => removeEventListener("pageshow", f); }, []);
  return (
    <form className="ticket-form" onSubmit={submit} noValidate>
      {live && <p>{a.liveNow}</p>}
      <p className="price">{offer.price ? fill(a.price, { price: offer.price }) : a.free}</p>
      <label htmlFor="email">{a.emailLabel}</label>
      <div className="field"><input ref={input} id="email" name="email" type="email" autoComplete="email" inputMode="email" aria-describedby="email-hint email-msg" aria-invalid={msg?.bad && msg.t === a.badEmail || undefined} /><button className="btn" disabled={busy}>{busy ? a.busy : offer.price ? a.buy : a.takeFree}</button></div>
      <p id="email-hint" className="hint">{a.emailHint}{offer.test && <> <b>{a.testCash}</b></>}</p>
      <p id="email-msg" role="status" className={msg?.bad ? "msg bad" : "msg"}>{msg?.t}</p>
    </form>
  );
}
function Preview({ slug }: { slug: string }) {
  const { motifs } = usePlay(), ref = useRef<HTMLAudioElement>(null), [on, setOn] = useState(false);
  return <div className="trailer"><button type="button" className="btn quiet" aria-pressed={on} onClick={() => { const x = ref.current!; if (on) x.pause(); else { x.currentTime = 0; void x.play(); } }}><MotifMark m={motifs.mark} size={34} />{on ? m.afisha.trailerStop : m.afisha.trailer}</button><audio ref={ref} src={`/sound/preview/${slug}.m4a`} preload="none" onPlay={() => setOn(true)} onPause={() => setOn(false)} onEnded={() => setOn(false)} /></div>;
}

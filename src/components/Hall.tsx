"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { sync, useHall, type Initial } from "@/lib/clock";
import { download, hasOffline, offlineTimeline, removeOffline } from "@/lib/offline";
import { HallPlayer, type PlayerState } from "@/lib/player";
import type { Cue, Timeline } from "@/lib/release";
import { by, fill, m, mmss, spoken } from "@/lib/text";
import { usePlay } from "@/lib/play";
import { track } from "@/lib/track";
import { Countdown } from "./Countdown";
import { Table } from "./Table";

const IDLE: PlayerState = { status: "idle", mode: "live", mix: "binaural", time: 0, behind: 0, ask: false, offline: false };
export function Hall({ initial, buildId, sizeMb, rehearsal, ticket }: { initial: Initial; buildId: string | null; sizeMb: number; rehearsal: boolean; ticket: boolean }) {
  const play = usePlay(), { slug, title, author } = play, home = `/${slug}`;
  const { now, phase: serverPhase, hall } = useHall(initial), router = useRouter(), h = m.hall;
  const player = useRef<HallPlayer | null>(null), [ready, setReady] = useState(false), [tl, setTl] = useState<Timeline | null>(null), [text, setText] = useState(true), [saved, setSaved] = useState(0), [offline, setOffline] = useState(false);
  useEffect(() => {
    if (!buildId || !ticket) return; const p = new HallPlayer({ slug, title, author }, buildId, () => setTimeout(() => (navigator.onLine ? router.push(`/${slug}/finali`) : undefined), 1800)); player.current = p; setReady(true); setSaved(HallPlayer.saved(slug));
    void (async () => { if (!(await sync(1)) && ((await hasOffline(slug, buildId, "binaural")) || (await hasOffline(slug, buildId, "stereo")))) setOffline(true); })();
    return () => { p.destroy(); player.current = null; };
  }, [buildId, router, ticket, slug, title, author]);
  const s = useSyncExternalStore((f) => (ready && player.current ? player.current.subscribe(f) : () => {}), () => player.current?.snapshot() ?? IDLE, () => IDLE);
  const phase = offline ? "open" : serverPhase, p = player.current!;
  useEffect(() => { if (s.status !== "waiting") return; const beat = () => void track({ play: slug, type: "here", place: "hall" }); beat(); const t = setInterval(beat, 20_000); return () => clearInterval(t); }, [s.status, slug]);
  const inPlay = s.status !== "idle" && s.status !== "waiting";
  useEffect(() => {
    if (!inPlay || tl || !buildId) return; let stop = false;
    const get = async () => { try { const r = await fetch(`/api/plays/${slug}/timeline`); if (r.ok) return (await r.json()) as Timeline; } catch {} return offlineTimeline(slug, buildId); };
    void (async () => { while (!stop) { const t = await get(); if (t) { setTl(t); return; } await new Promise((f) => setTimeout(f, 3000)); } })(); return () => { stop = true; };
  }, [inPlay, tl, buildId, slug]);
  // კლავიატურა: ჰარი პაუზაა, ისრები მხოლოდ პრემიერის შემდეგ მუშაობს
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest("button,input,textarea,a,select") || !inPlay || !player.current) return; const pl = player.current, st = pl.snapshot(); if (e.key === " ") { e.preventDefault(); if (st.status === "paused") pl.resume(); else pl.pause(); } else if (st.mode === "open" && e.key === "ArrowLeft") pl.seek(st.time - 15); else if (st.mode === "open" && e.key === "ArrowRight") pl.seek(st.time + 15); };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [inPlay]);

  if (!buildId || (!hall.ready && phase !== "announced" && !offline)) return <main className="hall"><div className="hall-door"><h1>{title}</h1><p>{m.afisha.notReady}</p><Link className="btn" href={home}>{m.ticket.toPlay}</Link></div></main>;
  if (phase === "announced") return <main className="hall"><div className="hall-door"><h1>{title}</h1><p>{m.foyer.tooEarly}</p>{hall.premiereAt && <Countdown ms={hall.premiereAt - now} label={m.foyer.until} />}<Link className="btn" href={home}>{m.ticket.toPlay}</Link></div></main>;

  if (!ticket) return <main className="hall"><div className="hall-door"><h1>{title}</h1><p>{m.afisha.needTicket}</p><Link className="btn" href={`${home}#bileti`}>{m.afisha.buy}</Link><Link href="/chemi-biletebi">{m.tickets.recoverTitle}</Link></div></main>;

  if (s.status === "idle") {
    const late = phase === "live" ? (now - hall.premiereAt!) / 1000 : 0;
    return (
      <main className="hall"><div className="hall-door">
        <h1>{title}</h1>
        {phase === "foyer" && hall.premiereAt && <Countdown ms={hall.premiereAt - now} label={m.foyer.until} />}
        {late > 5 && <p>{fill(h.late, { time: spoken(late) })}</p>}
        {phase === "open" && saved > 0 ? <><p>{fill(h.resume, { time: mmss(saved) })}</p><button className="btn" onClick={() => p.enter({ from: saved, offline })}>{h.resumeGo}</button><button className="btn quiet" onClick={() => p.enter({ from: 0, offline })}>{h.fromStart}</button></> : <button className="btn" disabled={!ready} onClick={() => p.enter({ offline })}>{phase === "open" ? m.afisha.listen : h.enter}</button>}
        <p className="hint">{h.enterWhy}</p>
        <MixSwitch s={s} p={p} />{rehearsal && <p className="rehearsal">{h.rehearsal}</p>}
      </div></main>
    );
  }
  if (s.status === "waiting") return <main className="hall"><div className="hall-door"><h1>{h.waiting}</h1>{hall.premiereAt && <Countdown ms={hall.premiereAt - now} label={m.foyer.until} />}<p>{h.waitingHint}</p><MixSwitch s={s} p={p} /></div></main>;
  return <Stage s={s} p={p} tl={tl} text={text} setText={setText} buildId={buildId} sizeMb={sizeMb} rehearsal={rehearsal} duration={hall.durationMs / 1000} />;
}

function MixSwitch({ s, p }: { s: PlayerState; p: HallPlayer | null }) {
  return <fieldset className="mix"><legend className="sr">{m.hall.mixLabel}</legend>{(["binaural", "stereo"] as const).map((x) => <label key={x}><input type="radio" name="mix" checked={s.mix === x} onChange={() => p?.setMix(x)} /><span>{x === "binaural" ? m.hall.headphones : m.hall.speaker}</span></label>)}</fieldset>;
}

function Stage({ s, p, tl, text, setText, buildId, sizeMb, rehearsal, duration }: { s: PlayerState; p: HallPlayer; tl: Timeline | null; text: boolean; setText: (b: boolean) => void; buildId: string; sizeMb: number; rehearsal: boolean; duration: number }) {
  const { title, cast } = usePlay(), h = m.hall, t = s.time, playing = s.status === "playing" || s.status === "stalled" || s.status === "loading";
  const scene = useMemo(() => (tl ? Math.max(0, tl.scenes.findLastIndex((x) => x.start <= t + 0.05)) : 0), [tl, t]);
  const speaking = useMemo(() => (tl ? tl.cues.filter((c) => c.start <= t && t < c.end) : []), [tl, t]);
  const note = s.status === "loading" ? h.loading : s.status === "stalled" ? h.weak : s.status === "failed" ? h.failed : s.mode === "own" && s.behind > 2 ? fill(h.ownNotice, { time: by(s.behind) }) : "";
  return (
    <main className="hall stage" data-mode={s.mode}>
      <h1 className="sr">{title}</h1>
      <div className="stage-table"><Table tl={tl} scene={scene} time={t} speaking={speaking} /></div>
      {text ? <Script tl={tl} time={t} cast={cast} /> : <p className="scene-name">{tl?.scenes[scene]?.title}</p>}
      <div className="controls">
        <p className="note" role="status">{note}{s.mode === "own" && s.behind > 2 && s.status !== "loading" && <button className="link" onClick={p.catchUp}>{h.catchUp}</button>}</p>
        {s.ask && <Choice s={s} p={p} />}
        {s.mode === "open" && <Seek s={s} p={p} duration={duration} />}
        <div className="controls-row">
          <button className="link" aria-pressed={text} onClick={() => setText(!text)}>{text ? h.textOff : h.textOn}</button>
          <button className="play" onClick={() => (playing ? p.pause() : p.resume())} aria-label={playing ? h.pause : h.play}><svg viewBox="0 0 100 100" aria-hidden="true">{playing ? <path d="M32 26h12v48H32zM56 26h12v48H56z" /> : <path d="M36 22 78 50 36 78z" />}</svg></button>
          <MixSwitch s={s} p={p} />
        </div>
        {s.mode === "open" && tl && <Extras tl={tl} scene={scene} p={p} buildId={buildId} mix={s.mix} sizeMb={sizeMb} />}
        {rehearsal && <p className="rehearsal">{h.rehearsal}</p>}
      </div>
    </main>
  );
}
function Choice({ s, p }: { s: PlayerState; p: HallPlayer }) {
  const ref = useRef<HTMLDivElement>(null); useEffect(() => ref.current?.focus(), []);
  return <div className="choice" role="dialog" aria-labelledby="ch-t" tabIndex={-1} ref={ref}><p id="ch-t"><b>{fill(m.hall.choiceTitle, { time: by(s.behind) })}.</b> {m.hall.choiceText}</p><div><button className="btn" onClick={p.catchUp}>{m.hall.catchUp}</button><button className="btn quiet" onClick={p.ownPace}>{m.hall.ownPace}</button></div></div>;
}
/** სინქრონული ტექსტი: მიმდინარე წინადადება დიდად, წინა და მომდევნო ჩუმად */
function Script({ tl, time, cast }: { tl: Timeline | null; time: number; cast: Record<string, { name: string }> }) {
  const lines = useMemo(() => tl?.cues.flatMap((c: Cue) => (c.segs ?? [{ s: c.start, e: c.end, t: c.text }]).map((g, i) => ({ ...g, who: c.who, first: i === 0, id: `${c.id}-${i}` }))) ?? [], [tl]);
  const i = lines.findLastIndex((l) => l.s <= time + 0.05), cur = lines[i], quiet = !cur || (time > cur.e + 1.6 && (lines[i + 1]?.s ?? Infinity) > time + 1);
  return <section className="script" aria-label={m.hall.textLabel} tabIndex={0}><p className="was">{lines[i - 1]?.t}</p><p className="now" data-quiet={quiet || undefined}>{cur && <><span className="who">{cast[cur.who]?.name}</span>{cur.t}</>}</p><p className="next">{lines[i + 1]?.t}</p></section>;
}
function Seek({ s, p, duration }: { s: PlayerState; p: HallPlayer; duration: number }) {
  const [drag, setDrag] = useState<number | null>(null), v = drag ?? s.time;
  return <div className="seek"><button className="link" onClick={() => p.seek(s.time - 15)} aria-label={m.hall.back15}>−15</button><label><span className="sr">{m.hall.seek}</span><input type="range" min={0} max={Math.floor(duration)} step={1} value={Math.floor(v)} style={{ "--p": `${(v / duration) * 100}%` } as React.CSSProperties} aria-valuetext={`${spoken(v)}, ${spoken(duration)}-დან`} onChange={(e) => setDrag(+e.target.value)} onPointerUp={() => { if (drag !== null) p.seek(drag); setDrag(null); }} onKeyUp={() => { if (drag !== null) p.seek(drag); setDrag(null); }} onBlur={() => setDrag(null)} /></label><button className="link" onClick={() => p.seek(s.time + 15)} aria-label={m.hall.fwd15}>+15</button><span className="time">{mmss(v)} / {mmss(duration)}</span></div>;
}
function Extras({ tl, scene, p, buildId, mix, sizeMb }: { tl: Timeline; scene: number; p: HallPlayer; buildId: string; mix: "binaural" | "stereo"; sizeMb: number }) {
  const { slug } = usePlay(), h = m.hall, [state, setState] = useState<"none" | "busy" | "done" | "bad">("none"), [pct, setPct] = useState(0);
  useEffect(() => { void hasOffline(slug, buildId, mix).then((x) => setState((o) => (o === "busy" ? o : x ? "done" : "none"))); }, [buildId, mix, slug]);
  return <div className="extras"><details><summary>{h.scenes}</summary><ol>{tl.scenes.map((x, i) => <li key={x.id}><button aria-current={i === scene || undefined} onClick={() => p.seek(x.start)}><span>{x.title}</span><small>{x.present}</small><span className="time">{mmss(x.start)}</span></button></li>)}</ol></details>
    <div role="status">{state === "done" ? <p>{h.downloaded} <button className="link" onClick={() => void removeOffline(slug).then(() => setState("none"))}>{h.removeDownload}</button></p> : state === "busy" ? <p>{fill(h.downloading, { pct })}</p> : <><button className="link" onClick={async () => { setState("busy"); setPct(0); try { await download(slug, buildId, mix, setPct); setState("done"); } catch { setState("bad"); } }}>{fill(h.download, { mb: sizeMb })}</button>{state === "bad" && <p className="bad">{h.downloadFailed}</p>}</>}</div></div>;
}

"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useHall, type Initial } from "@/lib/clock";
import { usePlay } from "@/lib/play";
import { fill, m } from "@/lib/text";
import { track } from "@/lib/track";
import { Border, MotifMark } from "./Cloth";

export function Finale({ initial, voices, url }: { initial: Initial; voices: { character: string; kind: "human" | "ai"; credit: string }[]; url: string }) {
  const play = usePlay(), { slug } = play, { phase } = useHall(initial), f = m.finale;
  useEffect(() => { void track({ play: slug, type: "here", place: "finale" }); }, [slug]);
  if (phase !== "open") return <main className="cloth finale"><Border /><header className="finale-head"><h1>{f.title}</h1><p>{f.notYet}</p><Link className="btn" href={`/${slug}`}>{m.ticket.toPlay}</Link></header></main>;
  return (
    <main className="cloth finale"><Border />
      <header className="finale-head"><h1>{f.title}</h1><Applause /></header>
      <Share url={url} />
      <Feedback />
      <section className="credits"><h2>{f.creditsTitle}</h2><dl>{voices.map((v) => <div key={v.character}><dt>{play.cast[v.character]?.full ?? v.character}</dt><dd>{v.kind === "human" ? `${v.credit}, ${f.roleHuman}` : `${f.roleAi} (${v.credit})`}</dd></div>)}</dl>
        {voices.some((v) => v.kind === "ai") && <p>{f.aiCredit}</p>}<p>{play.textCredit}</p><p>{play.soundCredit}</p></section>
      <p className="again"><Link className="btn quiet" href={`/${slug}/darbazi`}>{f.again}</Link> <Link className="btn quiet" href="/">{m.home.all}</Link></p><Border flip />
    </main>
  );
}
/** ტაში: შენი ხელი მაშინვე ისმის, სხვებისა კი ნამდვილი რაოდენობის მიხედვით */
function Applause() {
  const { slug, motifs } = usePlay(), f = m.finale, ctx = useRef<AudioContext | null>(null), bufs = useRef<AudioBuffer[]>([]), pending = useRef(0), sentAgo = useRef<number[]>([]), [mine, setMine] = useState(0), [total, setTotal] = useState(0), recent = useRef(0), [beat, setBeat] = useState(0);
  const hit = useCallback((gain: number, pan: number, delay = 0) => { const c = ctx.current, b = bufs.current; if (!c || !b.length) return; const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = b[Math.floor(Math.random() * b.length)]; s.playbackRate.value = 0.88 + Math.random() * 0.24; g.gain.value = gain; p.pan.value = pan; s.connect(g).connect(p).connect(c.destination); s.start(c.currentTime + delay); }, []);
  const clap = async () => {
    setMine((x) => x + 1); setBeat((x) => x + 1); pending.current++;
    if (!ctx.current) { ctx.current = new AudioContext(); bufs.current = await Promise.all([1, 2, 3, 4, 5, 6].map(async (i) => ctx.current!.decodeAudioData(await (await fetch(`/sound/clap-${i}.wav`)).arrayBuffer()))).catch(() => []); }
    void ctx.current.resume(); hit(0.9, 0);
  };
  useEffect(() => {
    const t = setInterval(async () => {
      if (document.hidden && !pending.current) return; const n = Math.min(20, pending.current); pending.current -= n;
      try { const r = await fetch(`/api/plays/${slug}/applause`, n ? { method: "POST", body: JSON.stringify({ n }) } : { cache: "no-store" }); if (!r.ok) return; const j = (await r.json()) as { total: number; recent: number }; sentAgo.current = [...sentAgo.current.slice(-1), n]; setTotal(j.total); recent.current = Math.max(0, j.recent - sentAgo.current.reduce((a, b) => a + b, 0)); } catch { pending.current += n; }
      const k = Math.min(60, Math.round(recent.current / 2)); for (let i = 0; i < k; i++) hit(0.1 + Math.random() * 0.25, Math.random() * 1.8 - 0.9, Math.random() * 2);
    }, 2000); return () => clearInterval(t);
  }, [hit, slug]);
  return <div className="applause"><button type="button" className="clap" onClick={clap} data-beat={beat % 2} aria-describedby="clap-hint"><MotifMark m={motifs.seat} size={92} /><span>{f.clap}</span></button><p id="clap-hint" className="hint">{f.clapHint}</p>{total > 0 && <p>{fill(f.claps, { n: total })}{mine > 0 && `, ${fill(f.yours, { n: mine })}`}</p>}</div>;
}
export function Share({ url, quiet }: { url: string; quiet?: boolean }) {
  const play = usePlay(), f = m.finale, [msg, setMsg] = useState("");
  const go = async () => { const d = { title: play.title, text: quiet ? play.description : play.shareText, url }; try { if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(`${d.text} ${url}`); setMsg(f.copied); } void track({ play: play.slug, type: "share" }); } catch {} };
  if (quiet) return <><button type="button" className="btn quiet" onClick={go}>{m.ticket.invite}</button><span role="status">{msg}</span></>;
  return <section className="share"><h2>{play.shareTitle}</h2><button type="button" className="btn" onClick={go}>{f.share}</button><p role="status">{msg}</p></section>;
}
function Feedback() {
  const { slug } = usePlay(), f = m.finale, [st, setSt] = useState<"" | "busy" | "sent" | "bad">("");
  if (st === "sent") return <section className="feedback"><h2>{f.feedbackTitle}</h2><p role="status">{f.sent}</p></section>;
  return <section className="feedback"><h2>{f.feedbackTitle}</h2><form onSubmit={async (e) => { e.preventDefault(); const d = new FormData(e.currentTarget); setSt("busy"); try { const r = await fetch("/api/feedback", { method: "POST", body: JSON.stringify({ play: slug, text: d.get("text"), name: d.get("name"), mayQuote: d.get("q") === "on" }) }); setSt(r.ok ? "sent" : "bad"); } catch { setSt("bad"); } }}>
    <label htmlFor="fb">{f.feedbackLabel}</label><textarea id="fb" name="text" rows={4} maxLength={3000} required /><label htmlFor="fn">{f.nameLabel}</label><input id="fn" name="name" maxLength={80} autoComplete="given-name" /><label className="check-row"><input type="checkbox" name="q" /> {f.mayQuote}</label><button className="btn" disabled={st === "busy"}>{f.send}</button><p role="status" className="msg bad">{st === "bad" ? f.sendFailed : ""}</p></form></section>;
}

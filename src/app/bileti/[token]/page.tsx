import type { Metadata } from "next"; import Link from "next/link";
import { Border, Frame, MotifMark } from "@/components/Cloth"; import { TicketActions, TicketEnter } from "@/components/TicketCard"; import { TopBar } from "@/components/TopBar"; import { getOrder } from "@/lib/pay"; import { currentPhase, getShow, money, publicUrl } from "@/lib/server"; import { fill, m, when } from "@/lib/text"; import { byToken, myTickets } from "@/lib/tickets"; import { PLAYS } from "@/plays";
export const metadata: Metadata = { title: "ბილეთი", robots: { index: false }, referrer: "no-referrer" };
export default async function Page({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ axali?: string; to?: string }> }) {
  const t = byToken((await params).token), q = await searchParams, k = m.ticket;
  if (!t) return <main className="cloth"><TopBar /><Border /><div className="ticket"><h1>{k.missing}</h1><Link className="btn" href="/">{k.home}</Link></div><Border flip /></main>;
  const p = PLAYS[t.play], s = getShow(t.play), phase = currentPhase(t.play), mine = (await myTickets()).some((x) => x.token === t.token), o = t.order_id ? getOrder(t.order_id) : null, base = `/${t.play}`, to = q.to && ["foie", "darbazi", "finali"].includes(q.to) ? `${base}/${q.to}` : null;
  const go = phase === "foyer" ? { href: `${base}/foie`, label: m.afisha.openFoyer } : phase === "live" ? { href: `${base}/darbazi`, label: m.afisha.openHall } : phase === "open" && s.ready ? { href: `${base}/darbazi`, label: m.afisha.listen } : { href: null, label: "" };
  return <Frame play={p}><main className="cloth"><TopBar /><Border /><div className="ticket">
    <MotifMark m={p.motifs.seat} size={110} className="ticket-glass" />{q.axali && <p role="status" className="ticket-new">{k.new}</p>}<h1>{fill(k.title, { number: t.number })}</h1><p className="ticket-play">{p.author}. {p.title}</p><p>{p.seat}</p>
    <p className="ticket-when">{s.premiereAt && phase !== "open" ? <>{k.when}<br /><b>{when(s.premiereAt)}</b></> : phase === "open" ? k.open : m.afisha.soonLong}</p>
    <TicketEnter token={t.token} mine={mine} href={go.href} label={go.label} to={to} />
    <TicketActions token={t.token} url={`${publicUrl()}${base}?s=mosatsvevi`} hasDate={!!s.premiereAt && phase !== "open"} />
    <p className="hint">{o && <>{fill(o.provider === "test" ? k.testPrice : k.price, { price: money(o.amount) })}. </>}{k.saved}</p></div><Border flip /></main></Frame>;
}

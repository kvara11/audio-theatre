import type { Metadata } from "next"; import Link from "next/link";
import { Border, MotifMark } from "@/components/Cloth"; import { TicketActions } from "@/components/TicketCard"; import { db } from "@/lib/db"; import { getShow, publicUrl } from "@/lib/server"; import { fill, m, when } from "@/lib/text";
export const metadata: Metadata = { title: "ბილეთი", robots: { index: false }, referrer: "no-referrer" };
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params, t = db().prepare("SELECT number FROM tickets WHERE token=?").get(token) as { number: number } | undefined, s = getShow();
  return <main className="cloth"><Border /><div className="ticket">{!t ? <><h1>{m.ticket.missing}</h1><Link className="btn" href="/">{m.ticket.home}</Link></> : <><MotifMark m="glass" size={110} className="ticket-glass" /><h1>{fill(m.ticket.title, { number: t.number })}</h1><p className="ticket-play">{m.play.author}. {m.play.title}</p><p>{m.ticket.seat}</p><p className="ticket-when">{s.premiereAt ? <>{m.ticket.when}<br /><b>{when(s.premiereAt)}</b></> : m.afisha.dateSoonLong}</p><TicketActions token={token} url={`${publicUrl()}/?s=mosatsvevi`} hasDate={!!s.premiereAt} /><p className="hint">{m.ticket.saved}</p></>}</div><Border flip /></main>;
}

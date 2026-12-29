import type { Metadata } from "next"; import Link from "next/link";
import { Border, MotifMark } from "@/components/Cloth"; import { Recover } from "@/components/TicketCard"; import { TopBar } from "@/components/TopBar"; import { currentPhase, getShow } from "@/lib/server"; import { fill, m, when } from "@/lib/text"; import { myTickets } from "@/lib/tickets"; import { PLAYS } from "@/plays";
export const metadata: Metadata = { title: m.tickets.title, robots: { index: false } };
export default async function Page() {
  const mine = await myTickets(), k = m.tickets;
  return <main className="cloth"><TopBar /><Border /><section className="prose page"><h1>{k.title}</h1>
    {mine.length ? <ul className="stubs">{mine.map((t) => { const p = PLAYS[t.play], s = getShow(t.play), open = currentPhase(t.play) === "open" && s.ready; return <li key={t.number} className="stub frame" data-theme={p.theme}><MotifMark m={p.motifs.seat} size={64} /><div><p>{p.author}</p><h2>{p.title}</h2><p className="hint">{fill(k.number, { number: t.number })}. {open ? m.home.now : s.premiereAt ? when(s.premiereAt) : m.home.soon}</p></div><div className="stub-go">{open && <Link className="btn" href={`/${t.play}/darbazi`}>{m.afisha.listen}</Link>}<Link href={`/bileti/${t.token}`}>{m.afisha.toTicket}</Link></div></li>; })}</ul> : <><p>{k.empty}</p><Link className="btn" href="/">{m.home.all}</Link></>}
    <Recover /></section></main>;
}

import Link from "next/link";
import { Border, MotifMark, PlayBand } from "@/components/Cloth";
import { TopBar } from "@/components/TopBar";
import { sale } from "@/lib/pay";
import { currentPhase, getShow, money, repertoire } from "@/lib/server";
import { dateParts, fill, m } from "@/lib/text";
import { myTickets } from "@/lib/tickets";
import { PLAYS } from "@/plays";
/** რეპერტუარი: აფიშების კედელი. რიგი repertoire.json-იდანაა */
export default async function Page() {
  const mine = new Set((await myTickets()).map((t) => t.play)), h = m.home, plays = repertoire().plays;
  return <main className="home"><TopBar home /><p className="home-how">{h.how}</p>
    {!plays.length && <p className="home-how">{h.empty}</p>}
    <div className="wall">{plays.map(({ slug }) => {
      const p = PLAYS[slug], s = getShow(slug), phase = currentPhase(slug), o = sale(slug), has = mine.has(slug), d = s.premiereAt && phase !== "open" ? dateParts(s.premiereAt) : null;
      const when = d ? `${d.day}, ${d.time}` : phase === "open" && s.ready ? h.now : h.soon, price = has ? h.have : o.state === "open" ? (o.amount ? fill(m.afisha.price, { price: money(o.amount) }) : m.afisha.free) : null;
      return <article key={slug} className="poster frame" data-theme={p.theme} data-play={slug}><PlayBand play={p} /><Border />
        <div className="poster-in"><MotifMark m={p.motifs.mark} size={400} className="poster-mark" />
          <p className="author">{p.author}</p>
          <h2><Link href={`/${slug}`} aria-label={p.title}>{p.titleCaps.map((l) => <span key={l} aria-hidden="true">{l}</span>)}</Link></h2>
          <p className="lead">{p.lead}</p>
          <p className="poster-facts"><span>{when}</span><span>{fill(h.minutes, { minutes: Math.round(s.durationMs / 60_000) })}</span>{price && <span>{price}</span>}</p>
          <span className={o.state === "open" || has ? "btn" : "btn quiet"} aria-hidden="true">{has && phase === "open" ? m.afisha.listen : has ? m.afisha.toTicket : o.state === "open" ? (o.amount ? m.afisha.buy : m.afisha.takeFree) : h.more}</span>
        </div></article>;
    })}</div>
    <footer><p><Link href="/konfidencialoba">{m.afisha.privacyLink}</Link></p></footer></main>;
}

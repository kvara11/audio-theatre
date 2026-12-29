import type { Metadata } from "next"; import { redirect } from "next/navigation";
import { Border, Frame } from "@/components/Cloth"; import { cashier, getOrder } from "@/lib/pay"; import { money } from "@/lib/server"; import { m } from "@/lib/text"; import { PLAYS } from "@/plays";
export const metadata: Metadata = { title: "სალარო", robots: { index: false }, referrer: "no-referrer" };
/** სატესტო სალარო, ან ნამდვილი ბანკის პასუხის მოლოდინი */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, o = getOrder(id), k = m.pay; if (!o) redirect("/"); if (o.status !== "new") redirect(o.status === "paid" ? `/api/orders/${id}` : `/${o.play}`);
  const p = PLAYS[o.play], test = o.provider === "test" && cashier()?.test;
  return <Frame play={p}><main className="cloth"><Border /><div className="ticket">
    {test ? <><h1>{k.title}</h1><p className="prose-line">{k.text}</p><p className="ticket-play">{p.author}. {p.title}</p><p>{k.sum}<br /><b className="sum">{money(o.amount)}</b></p>
      <form method="post" action="/api/salaro" className="ticket-actions"><input type="hidden" name="order" value={id} /><button className="btn" name="pay" value="ok">{k.ok}</button><button className="btn quiet" name="pay" value="no">{k.no}</button></form></>
      : <><meta httpEquiv="refresh" content={`5;url=/api/orders/${id}`} /><h1>{k.pending}</h1><p role="status" className="prose-line">{k.pendingText}</p></>}
  </div><Border flip /></main></Frame>;
}

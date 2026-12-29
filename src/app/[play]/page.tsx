import fs from "node:fs"; import path from "node:path"; import { notFound } from "next/navigation";
import { Afisha } from "@/components/Afisha"; import { initial } from "@/lib/initial"; import { sale } from "@/lib/pay"; import { getRelease, money, playOf } from "@/lib/server"; import { m } from "@/lib/text"; import { ticketFor } from "@/lib/tickets";
export default async function Page({ params, searchParams }: { params: Promise<{ play: string }>; searchParams: Promise<{ gadaxda?: string }> }) {
  const p = playOf((await params).play); if (!p) notFound(); const { slug } = p, i = initial(slug), o = sale(slug), r = getRelease(slug), a = m.afisha, kinds = new Set(r?.voices.map((v) => v.kind));
  const note = !r ? "" : kinds.size > 1 ? a.aiMixed : kinds.has("ai") ? a.aiAll : a.humanAll, pay = (await searchParams).gadaxda;
  return <Afisha initial={i} ticket={(await ticketFor(slug))?.token ?? null} minutes={Math.round(i.show.durationMs / 60_000)} aiNote={note && `${note}.`} preview={fs.existsSync(path.join(process.cwd(), `public/sound/preview/${slug}.m4a`))} offer={o.state === "open" ? { state: "open", price: o.amount ? money(o.amount) : null, test: o.test } : { ...o, price: null, test: false }} payment={pay === "ver" || pay === "ukve" ? pay : null} />;
}

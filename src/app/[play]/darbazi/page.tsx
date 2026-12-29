import fs from "node:fs"; import path from "node:path";
import type { Metadata } from "next"; import { notFound } from "next/navigation"; import { Hall } from "@/components/Hall"; import { initial } from "@/lib/initial"; import { getRelease, mediaOf, playOf, rehearsal } from "@/lib/server"; import { m } from "@/lib/text"; import { ticketFor } from "@/lib/tickets";
export const metadata: Metadata = { title: m.hall.enter };
export default async function Page({ params }: { params: Promise<{ play: string }> }) {
  const p = playOf((await params).play); if (!p) notFound(); const { slug } = p, r = getRelease(slug); let mb = 0; try { mb = Math.max(1, Math.round(fs.statSync(path.join(mediaOf(slug), "download/binaural.m4a")).size / 1e6)); } catch {}
  return <Hall initial={initial(slug)} buildId={r?.buildId ?? null} sizeMb={mb} rehearsal={rehearsal() && !r?.approved} ticket={!!(await ticketFor(slug))} />;
}

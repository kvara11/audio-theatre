import { currentPhase, getShow, getTimeline, json, playOf } from "@/lib/server";
import { ticketFor } from "@/lib/tickets";
export const dynamic = "force-dynamic";
export async function GET(_: Request, { params }: { params: Promise<{ play: string }> }) {
  const play = playOf((await params).play); if (!play) return json({ error: "missing" }, 404);
  const p = currentPhase(play.slug); if (p === "announced" || p === "foyer") return json({ error: "early" }, 403);
  const t = getTimeline(play.slug); if (!t || !getShow(play.slug).ready) return json({ error: "not-ready" }, 503);
  return (await ticketFor(play.slug)) ? json(t) : json({ error: "ticket" }, 402);
}

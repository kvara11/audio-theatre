import { currentPhase, getShow, getTimeline, json } from "@/lib/server";
export const dynamic = "force-dynamic";
export function GET() {
  const p = currentPhase(); if (p === "announced" || p === "foyer") return json({ error: "early" }, 403);
  const t = getTimeline(); if (!t || !getShow().ready) return json({ error: "not-ready" }, 503);
  return json(t);
}

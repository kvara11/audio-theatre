import { z } from "zod";
import { db } from "@/lib/db";
import { allow, body, currentPhase, json, listenerId, playOf } from "@/lib/server";
import { ticketFor } from "@/lib/tickets";
export const dynamic = "force-dynamic";
type P = { params: Promise<{ play: string }> };
/** recent: ბოლო 4 წამის ნამდვილი ტაში. კლიენტი მის მიხედვით უკრავს სხვების ხელებს */
const state = (play: string) => { const n = (since: number) => (db().prepare("SELECT coalesce(sum(claps),0) n FROM applause WHERE play=? AND second > ?").get(play, since) as { n: number }).n; return { total: n(0), recent: n(Math.floor(Date.now() / 1000) - 4) }; };
export async function GET(_: Request, { params }: P) { const p = playOf((await params).play); return p ? json(state(p.slug)) : json({ error: "missing" }, 404); }
export async function POST(req: Request, { params }: P) {
  const play = playOf((await params).play)?.slug; if (!play) return json({ error: "missing" }, 404);
  if (currentPhase(play) !== "open") return json({ error: "early" }, 403);
  if (!(await allow("clap", 600, 60_000))) return json({ error: "too-many" }, 429);
  const p = z.object({ n: z.number().int().min(1).max(20) }).safeParse(await body(req)); if (!p.success) return json({ error: "bad" }, 400);
  if (!(await ticketFor(play))) return json({ error: "ticket" }, 402);
  const id = await listenerId(), d = db();
  const mine = (d.prepare("SELECT claps FROM clappers WHERE play=? AND listener=?").get(play, id) as { claps: number } | undefined)?.claps ?? 0, n = Math.min(p.data.n, 500 - mine);
  if (n > 0) d.transaction(() => { d.prepare("INSERT INTO clappers VALUES(?,?,?) ON CONFLICT(play,listener) DO UPDATE SET claps=claps+excluded.claps").run(play, id, n); d.prepare("INSERT INTO applause VALUES(?,?,?) ON CONFLICT(play,second) DO UPDATE SET claps=claps+excluded.claps").run(play, Math.floor(Date.now() / 1000), n); })();
  return json({ ...state(play), mine: mine + Math.max(0, n) });
}

import { z } from "zod";
import { db } from "@/lib/db";
import { allow, body, currentPhase, json, listenerId } from "@/lib/server";
export const dynamic = "force-dynamic";
const total = () => (db().prepare("SELECT coalesce(sum(claps),0) n FROM applause").get() as { n: number }).n;
/** recent: ბოლო 4 წამის ნამდვილი ტაში. კლიენტი მის მიხედვით უკრავს სხვების ხელებს */
const state = () => ({ total: total(), recent: (db().prepare("SELECT coalesce(sum(claps),0) n FROM applause WHERE second > ?").get(Math.floor(Date.now() / 1000) - 4) as { n: number }).n });
export const GET = () => json(state());
export async function POST(req: Request) {
  if (currentPhase() !== "open") return json({ error: "early" }, 403);
  if (!(await allow("clap", 600, 60_000))) return json({ error: "too-many" }, 429);
  const p = z.object({ n: z.number().int().min(1).max(20) }).safeParse(await body(req)); if (!p.success) return json({ error: "bad" }, 400);
  const id = await listenerId(), d = db();
  const mine = (d.prepare("SELECT claps FROM clappers WHERE listener=?").get(id) as { claps: number } | undefined)?.claps ?? 0, n = Math.min(p.data.n, 500 - mine);
  if (n > 0) d.transaction(() => { d.prepare("INSERT INTO clappers VALUES(?,?) ON CONFLICT(listener) DO UPDATE SET claps=claps+excluded.claps").run(id, n); d.prepare("INSERT INTO applause VALUES(?,?) ON CONFLICT(second) DO UPDATE SET claps=claps+excluded.claps").run(Math.floor(Date.now() / 1000), n); })();
  return json({ ...state(), mine: mine + Math.max(0, n) });
}

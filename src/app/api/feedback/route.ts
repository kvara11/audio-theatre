import { z } from "zod";
import { db } from "@/lib/db";
import { allow, body, json, listenerId, playOf } from "@/lib/server";
export async function POST(req: Request) {
  if (!(await allow("feedback", 20, 10 * 60_000))) return json({ error: "too-many" }, 429);
  const p = z.object({ play: z.string(), text: z.string().trim().min(1).max(3000), name: z.string().trim().max(80).optional(), mayQuote: z.boolean() }).safeParse(await body(req, 16_000)); if (!p.success || !playOf(p.data.play)) return json({ error: "bad" }, 400);
  db().prepare("INSERT INTO feedback(play,listener,text,name,may_quote,at) VALUES(?,?,?,?,?,?)").run(p.data.play, await listenerId(), p.data.text, p.data.name || null, p.data.mayQuote ? 1 : 0, Date.now());
  return json({ ok: true });
}

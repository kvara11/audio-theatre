import { z } from "zod";
import { db } from "@/lib/db";
import { allow, body, json, listenerId } from "@/lib/server";
import { mayTest, shuffled, voiceTest } from "@/lib/voicetest";
const s = z.number().int().min(1).max(5);
export async function POST(req: Request) {
  if (!(await allow("rating", 60, 10 * 60_000))) return json({ error: "too-many" }, 429);
  const p = z.object({ k: z.string(), slot: z.number().int().min(0).max(20), natural: s, emotion: s, pronunciation: s, keepGoing: s, note: z.string().max(1000).optional() }).safeParse(await body(req)); if (!p.success) return json({ error: "bad" }, 400);
  const r = p.data, t = voiceTest(); if (!mayTest(r.k) || !t) return json({ error: "closed" }, 403);
  const id = await listenerId(), order = shuffled(t.versions, id), v = order[r.slot]; if (!v) return json({ error: "bad" }, 400);
  const d = db(); d.prepare("INSERT OR REPLACE INTO ratings VALUES(?,?,?,?,?,?,?,?,?)").run(id, t.scene, v.id, r.natural, r.emotion, r.pronunciation, r.keepGoing, r.note || null, Date.now());
  const n = (d.prepare("SELECT count(*) c FROM ratings WHERE listener=? AND scene=?").get(id, t.scene) as { c: number }).c;
  return json({ ok: true, reveal: n >= order.length ? order.map((o) => o.label) : null });
}

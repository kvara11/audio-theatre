import { z } from "zod";
import { db, present, touch } from "@/lib/db";
import { allow, body, currentPhase, getShow, json, listenerId } from "@/lib/server";
const Input = z.object({ type: z.enum(["here", "enter", "progress", "leave", "complete", "share"]), place: z.enum(["afisha", "foyer", "hall", "finale"]).optional(), pos: z.number().min(0).max(36_000).optional(), stalls: z.number().int().min(0).max(10_000).optional(), mix: z.enum(["binaural", "stereo"]).optional() });
/** მსმენელის ნიშნები: მოვიდა, სად არის, სად გავიდა, ბოლომდე მოისმინა თუ არა, გააზიარა თუ არა */
export async function POST(req: Request) {
  if (!(await allow("event", 6000, 60_000))) return json({ error: "too-many" }, 429);
  const p = Input.safeParse(await body(req)); if (!p.success) return json({ error: "bad" }, 400);
  const e = p.data, id = await listenerId(), d = db(), now = Date.now();
  touch(id, e.type === "leave" ? "gone" : (e.place ?? null));
  if (e.type === "enter") d.prepare("UPDATE listeners SET entered_at=coalesce(entered_at,?), entered_live=max(entered_live,?), mix=? WHERE id=?").run(now, currentPhase() === "open" ? 0 : 1, e.mix ?? null, id);
  if (e.pos !== undefined && e.type !== "enter") d.prepare("UPDATE listeners SET last_pos=?, max_pos=max(max_pos,?), stalls=max(stalls,?), mix=coalesce(?,mix) WHERE id=?").run(e.pos, e.pos, e.stalls ?? 0, e.mix ?? null, id);
  // დასრულება მხოლოდ მაშინ ითვლება, თუ მსმენელი მართლა ბოლოში იყო
  if (e.type === "complete" && (e.pos ?? 0) * 1000 > getShow().durationMs - 20_000) d.prepare("UPDATE listeners SET completed_at=coalesce(completed_at,?) WHERE id=?").run(now, id);
  if (e.type === "share") d.prepare("UPDATE listeners SET shared_at=coalesce(shared_at,?) WHERE id=?").run(now, id);
  return json({ n: present() });
}

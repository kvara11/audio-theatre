import { z } from "zod";
import { db, present, touch } from "@/lib/db";
import { allow, body, currentPhase, getShow, json, listenerId, playOf } from "@/lib/server";
const Input = z.object({ type: z.enum(["here", "enter", "progress", "leave", "complete", "share"]), play: z.string().max(40).optional(), place: z.enum(["afisha", "foyer", "hall", "finale"]).optional(), pos: z.number().min(0).max(36_000).optional(), stalls: z.number().int().min(0).max(10_000).optional(), mix: z.enum(["binaural", "stereo"]).optional() });
/** მსმენელის ნიშნები: მოვიდა, სად არის, სად გავიდა, ბოლომდე მოისმინა თუ არა, გააზიარა თუ არა */
export async function POST(req: Request) {
  if (!(await allow("event", 6000, 60_000))) return json({ error: "too-many" }, 429);
  const p = Input.safeParse(await body(req)); if (!p.success) return json({ error: "bad" }, 400);
  const e = p.data, play = e.play === undefined ? null : playOf(e.play)?.slug; if (play === undefined) return json({ error: "bad" }, 400);
  const id = await listenerId(), d = db(), now = Date.now();
  touch(id, e.type === "leave" ? "gone" : (e.place ?? null), play);
  if (!play) return json({ n: null });
  if (e.type === "enter") d.prepare("UPDATE visits SET entered_at=coalesce(entered_at,?), entered_live=max(entered_live,?), mix=? WHERE listener=? AND play=?").run(now, currentPhase(play) === "open" ? 0 : 1, e.mix ?? null, id, play);
  if (e.pos !== undefined && e.type !== "enter") d.prepare("UPDATE visits SET last_pos=?, max_pos=max(max_pos,?), stalls=max(stalls,?), mix=coalesce(?,mix) WHERE listener=? AND play=?").run(e.pos, e.pos, e.stalls ?? 0, e.mix ?? null, id, play);
  // დასრულება მხოლოდ მაშინ ითვლება, თუ მსმენელი მართლა ბოლოში იყო
  if (e.type === "complete" && (e.pos ?? 0) * 1000 > getShow(play).durationMs - 20_000) d.prepare("UPDATE visits SET completed_at=coalesce(completed_at,?) WHERE listener=? AND play=?").run(now, id, play);
  if (e.type === "share") d.prepare("UPDATE visits SET shared_at=coalesce(shared_at,?) WHERE listener=? AND play=?").run(now, id, play);
  return json({ n: present(play) });
}

import crypto from "node:crypto";
import { z } from "zod";
import { cookies } from "next/headers";
import { db, touch } from "@/lib/db";
import { mailTick } from "@/lib/mail";
import { allow, body, json, listenerId, publicUrl } from "@/lib/server";

const Input = z.object({ email: z.string().trim().max(200).pipe(z.email()), source: z.string().max(60).optional() });
export async function POST(req: Request) {
  if (!(await allow("ticket", 120, 10 * 60_000))) return json({ error: "too-many" }, 429);
  const p = Input.safeParse(await body(req)); if (!p.success) return json({ error: "email" }, 400);
  const d = db(), token = crypto.randomBytes(18).toString("base64url");
  const made = d.prepare("INSERT OR IGNORE INTO tickets(token,email,source,created_at) VALUES(?,?,?,?)").run(token, p.data.email.toLowerCase(), p.data.source ?? null, Date.now());
  // იგივე ელფოსტა მეორედ: ბილეთს ეკრანზე არ ვაჩვენებთ (ელფოსტა შეიძლება სხვისი იყოს), წერილს კი თავიდან ვაგზავნით
  if (!made.changes) {
    d.prepare("DELETE FROM mails WHERE kind='ticket' AND at < ? AND ticket=(SELECT number FROM tickets WHERE email=?)").run(Date.now() - 10 * 60_000, p.data.email);
    void mailTick().catch(() => {});
    return json({ ok: true, token: null });
  }
  const id = await listenerId(); touch(id, null);
  d.prepare("UPDATE listeners SET ticket=? WHERE id=?").run(made.lastInsertRowid, id);
  (await cookies()).set("ticket", token, { httpOnly: true, sameSite: "lax", secure: publicUrl().startsWith("https"), maxAge: 180 * 86400, path: "/" });
  void mailTick().catch(() => {});
  return json({ ok: true, token, number: Number(made.lastInsertRowid) });
}

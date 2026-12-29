import { z } from "zod";
import { mailTick } from "@/lib/mail";
import { open, sale } from "@/lib/pay";
import { allow, body, json, playOf } from "@/lib/server";
import { byEmail, claim, issue, resend } from "@/lib/tickets";
const Input = z.object({ play: z.string(), email: z.string().trim().max(200).pipe(z.email()), source: z.string().max(60).optional() });
/** ბილეთის ყიდვა. უფასო მაშინვე გაიცემა, ფასიანი მსმენელს სალაროში აგზავნის */
export async function POST(req: Request) {
  if (!(await allow("ticket", 120, 10 * 60_000))) return json({ error: "too-many" }, 429);
  const p = Input.safeParse(await body(req)); if (!p.success) return json({ error: "email" }, 400);
  const play = playOf(p.data.play)?.slug, s = play ? sale(play) : null; if (!play || s?.state !== "open") return json({ error: "closed" }, 409);
  const email = p.data.email.toLowerCase(), src = p.data.source ?? null, has = byEmail(play, email);
  // ამ ელფოსტაზე ბილეთი უკვე არის: მეორედ არ ვყიდით, ეკრანზეც არ ვაჩვენებთ (ელფოსტა შეიძლება სხვისი იყოს), წერილს კი თავიდან ვაგზავნით
  if (has) { resend(has); void mailTick().catch(() => {}); return json({ have: true }); }
  if (s.amount) { try { return json({ go: await open(play, email, src, s.amount) }); } catch (e) { console.error("cashier", e); return json({ error: "cashier" }, 502); } }
  const t = issue(play, email, src, null); if (!t) return json({ have: true });
  await claim(t); void mailTick().catch(() => {}); return json({ go: `/bileti/${t.token}` });
}

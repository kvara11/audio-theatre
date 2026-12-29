import { z } from "zod";
import { db } from "@/lib/db";
import { mailTick } from "@/lib/mail";
import { allow, body, json } from "@/lib/server";
import { resend, type Ticket } from "@/lib/tickets";
/** დაკარგული ბილეთი. პასუხი ყოველთვის ერთნაირია, რომ სხვისი ელფოსტის შემოწმება არ გამოვიდეს */
export async function POST(req: Request) {
  if (!(await allow("recover", 10, 10 * 60_000))) return json({ error: "too-many" }, 429);
  const p = z.object({ email: z.string().trim().max(200).pipe(z.email()) }).safeParse(await body(req)); if (!p.success) return json({ error: "email" }, 400);
  for (const t of db().prepare("SELECT * FROM tickets WHERE email=?").all(p.data.email) as Ticket[]) resend(t);
  void mailTick().catch(() => {}); return json({ ok: true });
}

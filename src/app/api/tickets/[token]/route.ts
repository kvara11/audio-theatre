import { db } from "@/lib/db";
import { json } from "@/lib/server";
import { byToken, claim, forget } from "@/lib/tickets";
type P = { params: Promise<{ token: string }> };
/** ბილეთის გახსნა ამ მოწყობილობაზე. GET-ით არ ხდება: ფოსტის პროგრამები ბმულებს თვითონ ხსნიან და ადგილს დაიკავებდნენ */
export async function POST(_: Request, { params }: P) { const t = byToken((await params).token); if (!t) return json({ error: "missing" }, 404); await claim(t); return json({ ok: true }); }
export async function DELETE(_: Request, { params }: P) {
  const t = byToken((await params).token), d = db(); if (!t) return json({ error: "missing" }, 404);
  d.transaction(() => { d.prepare("UPDATE visits SET ticket=NULL WHERE ticket=?").run(t.number); d.prepare("UPDATE orders SET email=NULL WHERE play=? AND (ticket=? OR email=?)").run(t.play, t.number, t.email); d.prepare("DELETE FROM tickets WHERE number=?").run(t.number); })();
  await forget(t.token); return json({ ok: true });
}

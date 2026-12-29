import { redirect } from "next/navigation";
import { mailTick } from "@/lib/mail";
import { settle } from "@/lib/pay";
import { json } from "@/lib/server";
import { claim } from "@/lib/tickets";
type P = { params: Promise<{ id: string }> };
/** მსმენელი ბანკის გვერდიდან ბრუნდება */
export async function GET(_: Request, { params }: P) {
  const { id } = await params, r = await settle(id); if (!r) redirect("/");
  if (r.ticket) { await claim(r.ticket); void mailTick().catch(() => {}); redirect(`/bileti/${r.ticket.token}?axali=1`); }
  redirect(r.order.status === "new" ? `/salaro/${id}` : `/${r.order.play}?gadaxda=${r.order.status === "duplicate" ? "ukve" : "ver"}#bileti`);
}
/** ბანკის შეტყობინება. შიგთავსს არ ვკითხულობთ: მხოლოდ მიზეზია, რომ ბანკს თვითონ ვკითხოთ */
export async function POST(_: Request, { params }: P) { const r = await settle((await params).id); if (r?.ticket) void mailTick().catch(() => {}); return json({ ok: !!r }, r ? 200 : 404); }

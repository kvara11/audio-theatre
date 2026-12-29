import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { cashier, getOrder } from "@/lib/pay";
/** სატესტო სალაროს ორი ღილაკი. მუშაობს მხოლოდ მაშინ, როცა PAYMENTS=test */
export async function POST(req: Request) {
  const f = await req.formData(), id = String(f.get("order") ?? ""), o = getOrder(id);
  if (!cashier()?.test || o?.provider !== "test") redirect("/");
  db().prepare("UPDATE orders SET test_result=? WHERE id=? AND status='new'").run(f.get("pay") === "ok" ? "ok" : "no", id);
  redirect(`/api/orders/${id}`);
}

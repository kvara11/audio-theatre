import "server-only";
import { db } from "./db";
import { entryOf, getShow, publicUrl } from "./server";
import { byEmail, issue, newToken, resend, type Ticket } from "./tickets";

/**
 * სალარო. ბარათის მონაცემები ამ აპში არასოდეს შემოდის: მსმენელი ბანკის გვერდზე იხდის და უკან ბრუნდება.
 * ნამდვილი ბანკის დასამატებლად საკმარისია ერთი ობიექტი ამ ინტერფეისით და მისი სახელი PAYMENTS-ში.
 */
export interface Cashier {
  id: string; test: boolean;
  /** ხსნის გადახდას და აბრუნებს ბანკის ნომერსა და გვერდს, სადაც მსმენელი უნდა გადავიდეს */
  start(o: { id: string; amount: number; returnUrl: string; callbackUrl: string }): Promise<{ ref: string; url: string }>;
  /** ბანკს ეკითხება. უკან დაბრუნებულ ბმულსა და callback-ის შიგთავსს არასოდეს ვენდობით */
  check(o: Order): Promise<"paid" | "failed" | "pending">;
}
export interface Order { id: string; play: string; email: string | null; source: string | null; amount: number; provider: string; ref: string | null; status: "new" | "paid" | "failed" | "expired" | "duplicate"; test_result: string | null; ticket: number | null; created_at: number }

const test: Cashier = {
  id: "test", test: true,
  start: async (o) => ({ ref: o.id, url: `/salaro/${o.id}` }),
  check: async (o) => (o.test_result === "ok" ? "paid" : o.test_result === "no" ? "failed" : "pending"),
};
const CASHIERS: Record<string, Cashier> = { test };
export function cashier(): Cashier | null {
  const v = process.env.PAYMENTS?.trim(); if (!v) return null;
  if (!CASHIERS[v]) throw new Error(`PAYMENTS=${v}: ასეთი სალარო არ არის`); return CASHIERS[v];
}

export type Sale = { state: "soon" | "closed" } | { state: "open"; amount: number; test: boolean };
/** იყიდება თუ არა ახლა. ფასიანი ბილეთი სალაროს გარეშე არ გაიცემა */
export function sale(slug: string): Sale {
  const e = entryOf(slug), s = getShow(slug); if (!e || e.opens === "soon") return { state: "soon" };
  if (s.always && !s.ready) return { state: "soon" };
  const amount = Math.round(e.price * 100); if (!amount) return { state: "open", amount, test: false };
  const c = cashier(); return c ? { state: "open", amount, test: c.test } : { state: "closed" };
}
export const getOrder = (id: string) => (db().prepare("SELECT * FROM orders WHERE id=?").get(id) as Order | undefined) ?? null;

export async function open(play: string, email: string, source: string | null, amount: number): Promise<string> {
  const c = cashier()!, id = newToken(), u = `${publicUrl()}/api/orders/${id}`;
  db().prepare("INSERT INTO orders(id,play,email,source,amount,provider,created_at) VALUES(?,?,?,?,?,?,?)").run(id, play, email, source, amount, c.id, Date.now());
  const { ref, url } = await c.start({ id, amount, returnUrl: u, callbackUrl: u });
  db().prepare("UPDATE orders SET ref=? WHERE id=?").run(ref, id); return url;
}
/** შეკვეთის დახურვა. რამდენჯერაც უნდა გამოიძახონ (დაბრუნება, callback, ტაიმერი), ბილეთი ერთხელ გაიცემა */
export async function settle(id: string): Promise<{ order: Order; ticket: Ticket | null } | null> {
  const o = getOrder(id); if (!o) return null; const d = db();
  if (o.status === "new" && o.ref) {
    const c = CASHIERS[o.provider], r = c ? await c.check(o) : "pending";
    if (r === "failed") d.prepare("UPDATE orders SET status='failed', closed_at=? WHERE id=? AND status='new'").run(Date.now(), id);
    if (r === "paid") d.transaction(() => {
      if (getOrder(id)!.status !== "new") return;
      const made = issue(o.play, o.email!, o.source, id), t = made ?? byEmail(o.play, o.email!)!; if (!made) resend(t);
      // ორჯერ გადახდილი: მეორე თანხა დასაბრუნებელია, კულისებში ჩანს
      d.prepare("UPDATE orders SET status=?, ticket=?, closed_at=? WHERE id=?").run(made ? "paid" : "duplicate", t.number, Date.now(), id);
    }).immediate();
  }
  const now = getOrder(id)!;
  return { order: now, ticket: now.status === "paid" ? ((d.prepare("SELECT * FROM tickets WHERE number=?").get(now.ticket) as Ticket | undefined) ?? null) : null };
}
/** ვინც ბანკიდან უკან აღარ დაბრუნდა: მისი გადახდაც მოწმდება. ერთი დღის შემდეგ დაუხურავი შეკვეთის ელფოსტა იშლება */
export async function sweepOrders() {
  const d = db(), now = Date.now();
  if (!cashier()?.test) for (const { id } of d.prepare("SELECT id FROM orders WHERE status='new' AND created_at BETWEEN ? AND ? LIMIT 50").all(now - 86_400_000, now - 60_000) as { id: string }[]) await settle(id).catch((e) => console.error("order", id, e));
  d.prepare("UPDATE orders SET status=CASE status WHEN 'new' THEN 'expired' ELSE status END, email=NULL WHERE status IN ('new','failed') AND created_at < ? AND email IS NOT NULL").run(now - 86_400_000);
}

/** რეპერტუარი, სალარო, ბილეთები და ძველი ბაზის გადაყვანა. ბაზა მეხსიერებაშია */
import Database from "better-sqlite3"; import { beforeEach, expect, it, vi } from "vitest";
const jar = new Map<string, string>();
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (k: string) => (jar.has(k) ? { value: jar.get(k)! } : undefined), set: (k: string, v: string) => void jar.set(k, v), delete: (k: string) => void jar.delete(k) }), headers: async () => new Headers() }));
import { db, migrate } from "@/lib/db"; import { cashier, getOrder, open, sale, settle } from "@/lib/pay"; import { checkRepertoire } from "@/lib/server"; import { byEmail, claim, forget, issue, MAX_DEVICES, ticketFor } from "@/lib/tickets"; import { MOTIFS } from "@/design/motifs"; import { PLAYS } from "@/plays";
const g = globalThis as { __db?: Database.Database };
beforeEach(() => { jar.clear(); const d = new Database(":memory:"); migrate(d); d.pragma("foreign_keys = ON"); g.__db = d; process.env.PAYMENTS = "test"; });
const press = (id: string, v: "ok" | "no") => db().prepare("UPDATE orders SET test_result=? WHERE id=?").run(v, id), idOf = (u: string) => u.split("/").pop()!;

it("რეპერტუარში შეცდომა გასაგებად ჩანს", () => {
  const e = (x: object) => () => checkRepertoire({ currency: "₾", plays: [{ slug: "akhaltsli", opens: "now", price: 5, ...x }] });
  expect(e({})).not.toThrow(); expect(e({ opens: "2027-03-12T20:00:00+04:00" })).not.toThrow(); expect(e({ slug: "ar-aris" })).toThrow("ar-aris"); expect(e({ slug: "constructor" })).toThrow(); expect(e({ opens: "2027-03-12T20:00" })).toThrow("სარტყელით"); expect(e({ price: -1 })).toThrow("ფასი"); expect(() => checkRepertoire(null)).toThrow();
});
it("გადახდის გარეშე ბილეთი არ გაიცემა; გადახდის შემდეგ ერთხელ გაიცემა", async () => {
  const id = idOf(await open("akhaltsli", "a@b.ge", null, 500)); expect((await settle(id))!.ticket).toBeNull(); expect(byEmail("akhaltsli", "a@b.ge")).toBeNull();
  press(id, "ok"); const [a, b] = await Promise.all([settle(id), settle(id)]); expect(a!.ticket!.number).toBe(b!.ticket!.number); await settle(id); expect(db().prepare("SELECT count(*) n FROM tickets").get()).toEqual({ n: 1 });
});
it("გაუქმებული გადახდა ბილეთს არ იძლევა და მერე ვეღარ გაცოცხლდება", async () => { const id = idOf(await open("akhaltsli", "a@b.ge", null, 500)); press(id, "no"); expect((await settle(id))!.order.status).toBe("failed"); press(id, "ok"); expect((await settle(id))!.ticket).toBeNull(); });
it("ორჯერ გადახდილი მეორე შეკვეთა დასაბრუნებლად ინიშნება", async () => { const x = idOf(await open("akhaltsli", "a@b.ge", null, 500)), y = idOf(await open("akhaltsli", "A@B.ge", null, 500)); press(x, "ok"); press(y, "ok"); await settle(x); expect((await settle(y))!.order.status).toBe("duplicate"); expect((await settle(y))!.ticket).toBeNull(); });
it("სალაროს გარეშე ფასიანი ბილეთი არ იყიდება, მომზადების პროცესში მყოფი კი საერთოდ", () => { delete process.env.PAYMENTS; expect(cashier()).toBeNull(); expect(sale("akhaltsli").state).not.toBe("open"); process.env.PAYMENTS = "ar-aris"; expect(() => cashier()).toThrow(); process.env.PAYMENTS = "test"; expect(sale("darispani").state).toBe("soon"); });
it("ერთი სპექტაკლის ბილეთი მეორეს არ ხსნის", async () => { await claim(issue("akhaltsli", "a@b.ge", null, null)!); expect(await ticketFor("akhaltsli")).not.toBeNull(); expect(await ticketFor("darispani")).toBeNull(); expect(issue("darispani", "a@b.ge", null, null)).not.toBeNull(); });
it("მარტო ბმულის კოპირება არ კმარა და მეექვსე მოწყობილობა პირველს ცვლის", async () => {
  const t = issue("akhaltsli", "a@b.ge", null, null)!; let first = ""; for (let i = 0; i <= MAX_DEVICES; i++) { jar.clear(); await claim(t); if (!i) first = jar.get("l")!; expect(await ticketFor("akhaltsli")).not.toBeNull(); await new Promise((f) => setTimeout(f, 2)); }
  jar.set("l", first); expect(await ticketFor("akhaltsli")).toBeNull(); jar.delete("l"); expect(await ticketFor("akhaltsli")).toBeNull();
});
it("დავიწყებული და წაშლილი ბილეთი აღარ მუშაობს", async () => { const t = issue("akhaltsli", "a@b.ge", null, null)!; await claim(t); await forget(t.token); expect(await ticketFor("akhaltsli")).toBeNull(); await claim(t); db().prepare("DELETE FROM tickets WHERE number=?").run(t.number); expect(await ticketFor("akhaltsli")).toBeNull(); expect(db().prepare("SELECT count(*) n FROM devices").get()).toEqual({ n: 0 }); });
it("შეკვეთის ნომერი ბმულში შემთხვევითია", async () => { const id = idOf(await open("akhaltsli", "a@b.ge", null, 500)); expect(id).toMatch(/^[\w-]{24}$/); expect(getOrder(id)!.amount).toBe(500); });
it("პირველი ვერსიის ბაზა დანაკარგის გარეშე გადადის", () => {
  const d = new Database(":memory:"); d.exec(`CREATE TABLE tickets(number INTEGER PRIMARY KEY AUTOINCREMENT, token TEXT UNIQUE NOT NULL, email TEXT UNIQUE NOT NULL COLLATE NOCASE, source TEXT, created_at INTEGER NOT NULL);
  CREATE TABLE mails(ticket INTEGER NOT NULL REFERENCES tickets(number) ON DELETE CASCADE, kind TEXT NOT NULL, status TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, error TEXT, PRIMARY KEY(ticket, kind));
  CREATE TABLE listeners(id TEXT PRIMARY KEY, ticket INTEGER, first_seen INTEGER NOT NULL, last_seen INTEGER NOT NULL, place TEXT, entered_at INTEGER, entered_live INTEGER NOT NULL DEFAULT 0, last_pos REAL NOT NULL DEFAULT 0, max_pos REAL NOT NULL DEFAULT 0, completed_at INTEGER, shared_at INTEGER, stalls INTEGER NOT NULL DEFAULT 0, mix TEXT);
  CREATE INDEX listeners_seen ON listeners(last_seen); CREATE TABLE applause(second INTEGER PRIMARY KEY, claps INTEGER NOT NULL); CREATE TABLE clappers(listener TEXT PRIMARY KEY, claps INTEGER NOT NULL); CREATE TABLE feedback(id INTEGER PRIMARY KEY, listener TEXT, text TEXT NOT NULL, name TEXT, may_quote INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL);
  INSERT INTO tickets VALUES(3,'tok','a@b.ge',NULL,1); INSERT INTO mails VALUES(3,'ticket','sent',1,1,NULL),(3,'date','sent',1,1,NULL); INSERT INTO listeners(id,ticket,first_seen,last_seen,max_pos) VALUES('x',3,1,2,55); INSERT INTO applause VALUES(9,4); INSERT INTO clappers VALUES('x',4); INSERT INTO feedback VALUES(1,'x','კარგი',NULL,1,5);`);
  migrate(d); migrate(d); const all = (t: string) => d.prepare(`SELECT * FROM ${t}`).all() as Record<string, unknown>[];
  expect(all("tickets")[0]).toMatchObject({ number: 3, play: "darispani", token: "tok" }); expect(all("mails")).toHaveLength(1); expect(all("visits")[0]).toMatchObject({ listener: "x", play: "darispani", ticket: 3, max_pos: 55 }); expect(all("devices")).toHaveLength(1); expect(all("applause")[0]).toMatchObject({ play: "darispani", claps: 4 }); expect(all("feedback")[0]).toMatchObject({ text: "კარგი", may_quote: 1 });
  d.pragma("foreign_keys = ON"); d.prepare("DELETE FROM tickets WHERE number=3").run(); expect(all("mails")).toHaveLength(0); expect(d.pragma("foreign_key_check")).toEqual([]);
});
it("ყოველი სპექტაკლის შიგთავსი სრულია", () => { for (const [slug, p] of Object.entries(PLAYS)) { expect(p.slug).toBe(slug); for (const w of p.seats) expect(p.cast[w], `${slug}: ${w}`).toBeTruthy(); expect([...p.seats].sort()).toEqual(Object.keys(p.cast).sort()); for (const x of [p.motifs.seat, p.motifs.mark, ...p.motifs.band]) expect(MOTIFS[x]).toBeTruthy(); if (p.broken) expect(p.cast[p.broken.who]).toBeTruthy(); } });

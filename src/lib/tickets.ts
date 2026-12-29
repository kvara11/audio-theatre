import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { db, touch } from "./db";
import { knownListener, listenerId, publicUrl } from "./server";

export interface Ticket { number: number; play: string; token: string; email: string; order_id: string | null; created_at: number }
/** ერთი ბილეთი ერთდროულად ამდენ მოწყობილობაზე მუშაობს; მეექვსე ყველაზე ძველს ცვლის, რომ მფლობელი გარეთ არ დარჩეს */
export const MAX_DEVICES = 5;
const TOKEN = /^[\w-]{24}$/;
export const newToken = () => crypto.randomBytes(18).toString("base64url");
export const byToken = (token: string) => (TOKEN.test(token) ? (db().prepare("SELECT * FROM tickets WHERE token=?").get(token) as Ticket | undefined) : undefined) ?? null;
export const byEmail = (play: string, email: string) => (db().prepare("SELECT * FROM tickets WHERE play=? AND email=?").get(play, email) as Ticket | undefined) ?? null;

/** ახალი ბილეთი, ან null, თუ ამ ელფოსტაზე ბილეთი უკვე გაცემულია */
export function issue(play: string, email: string, source: string | null, order: string | null): Ticket | null {
  const token = newToken(), r = db().prepare("INSERT OR IGNORE INTO tickets(play,token,email,source,order_id,created_at) VALUES(?,?,?,?,?,?)").run(play, token, email, source, order, Date.now());
  return r.changes ? byToken(token) : null;
}
/** ბილეთის წერილი თავიდან იგზავნება, ოღონდ 10 წუთში ერთხელ */
export const resend = (t: Ticket) => db().prepare("DELETE FROM mails WHERE kind='ticket' AND ticket=? AND at < ?").run(t.number, Date.now() - 10 * 60_000);

const held = async () => ((await cookies()).get("tickets")?.value ?? "").split(".").filter((t) => TOKEN.test(t));
async function keep(tokens: string[]) { (await cookies()).set("tickets", tokens.slice(-60).join("."), { httpOnly: true, sameSite: "lax", secure: publicUrl().startsWith("https"), maxAge: 400 * 86400, path: "/" }); }

/** ბილეთს ამ მოწყობილობაზე ხსნის */
export async function claim(t: Ticket) {
  const id = await listenerId(), d = db(), now = Date.now(), tokens = await held(); touch(id, null, t.play);
  d.prepare("INSERT INTO devices VALUES(?,?,?) ON CONFLICT DO NOTHING").run(t.number, id, now);
  d.prepare("DELETE FROM devices WHERE ticket=? AND listener NOT IN (SELECT listener FROM devices WHERE ticket=? ORDER BY at DESC, rowid DESC LIMIT ?)").run(t.number, t.number, MAX_DEVICES);
  d.prepare("UPDATE visits SET ticket=? WHERE listener=? AND play=?").run(t.number, id, t.play);
  if (!tokens.includes(t.token)) await keep([...tokens, t.token]);
}
export async function forget(token: string) { await keep((await held()).filter((t) => t !== token)); }

/** ამ მოწყობილობის ბილეთები, ახლები ზემოთ */
export async function myTickets(): Promise<Ticket[]> {
  const id = await knownListener(), tokens = await held(); if (!id || !tokens.length) return [];
  return db().prepare(`SELECT t.* FROM tickets t JOIN devices v ON v.ticket=t.number AND v.listener=? WHERE t.token IN (${tokens.map(() => "?").join(",")}) ORDER BY t.number DESC`).all(id, ...tokens) as Ticket[];
}
export const ticketFor = async (play: string) => (await myTickets()).find((t) => t.play === play) ?? null;

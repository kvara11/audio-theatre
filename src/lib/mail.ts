import "server-only";
import fs from "node:fs";
import path from "node:path";
import nodemailer, { type Transporter } from "nodemailer";
import { db } from "./db";
import { DATA, getShow, publicUrl } from "./server";
import { dateParts, fill, m, when } from "./text";

export type MailKind = keyof Omit<typeof m.mail, "signature" | "why" | "remove">;
interface Ticket { number: number; token: string; email: string; created_at: number }
const H = 3_600_000;

/** რომელი წერილი უნდა წავიდეს ახლა. სუფთა ფუნქცია ტესტებისთვის */
export function due(now: number, premiereAt: number | null, durationMs: number, t: { created_at: number }, sent: Set<string>, came: boolean): MailKind | null {
  if (!sent.has("ticket")) return "ticket";
  if (premiereAt === null) return null;
  const end = premiereAt + durationMs, ok = (k: MailKind, from: number, to: number) => !sent.has(k) && now >= from && now < to;
  if (ok("soon", premiereAt - H / 4, premiereAt)) return "soon";
  if (t.created_at < premiereAt - 26 * H && ok("day", premiereAt - 24 * H, premiereAt - 2 * H)) return "day";
  if (sent.has("ticket-nodate") && ok("date", 0, premiereAt - 26 * H)) return "date";
  if (now > end + H && now < end + 72 * H && !sent.has("thanks") && !sent.has("missed")) return came ? "thanks" : "missed";
  return null;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
export function render(kind: MailKind, t: Pick<Ticket, "number" | "token">, premiereAt: number | null) {
  const u = publicUrl(), tpl = m.mail[kind], ticketUrl = `${u}/bileti/${t.token}`;
  const link = { ticket: ticketUrl, date: ticketUrl, day: ticketUrl, soon: `${u}/foie`, thanks: `${u}/finali`, missed: `${u}/darbazi` }[kind];
  const raw = kind === "ticket" && premiereAt === null ? m.mail.ticket.linesNoDate : tpl.lines;
  const lines = raw.map((l) => fill(l, { minutes: Math.round(getShow().durationMs / 60_000), number: t.number, when: premiereAt ? when(premiereAt) : "", time: premiereAt ? dateParts(premiereAt).time : "" }));
  const text = `${lines.join("\n\n")}\n\n${tpl.cta}: ${link}\n\n${m.mail.signature}\n\n${m.mail.why}\n${m.mail.remove}: ${ticketUrl}`;
  const teeth = `<div style="height:10px;background:#20327A linear-gradient(135deg,#EEF1F8 25%,transparent 25%) 0 0/20px 20px,#20327A"></div>`;
  const html = `<!doctype html><html lang="ka"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(tpl.subject)}</title></head><body style="margin:0;background:#EEF1F8;font-family:'Noto Sans Georgian',Sylfaen,Arial,sans-serif;color:#0C1438"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" style="max-width:520px;background:#fff" cellpadding="0" cellspacing="0"><tr><td style="background:#20327A;color:#EEF1F8;padding:28px 28px 24px"><div style="font-size:15px">${m.play.author}</div><div style="font-size:30px;line-height:1.15;font-weight:800;margin-top:6px">${m.play.title}</div></td></tr><tr><td>${teeth}</td></tr><tr><td style="padding:26px 28px;font-size:17px;line-height:1.6">${lines.map((l) => `<p style="margin:0 0 14px">${esc(l)}</p>`).join("")}<p style="margin:24px 0 6px"><a href="${link}" style="display:inline-block;background:#E8953A;color:#0C1438;font-weight:700;text-decoration:none;padding:14px 22px">${tpl.cta}</a></p></td></tr><tr><td style="padding:16px 28px 26px;font-size:13px;line-height:1.5;color:#4a5680">${m.mail.why} <a href="${ticketUrl}" style="color:#20327A">${m.mail.remove}</a></td></tr></table></td></tr></table></body></html>`;
  return { subject: tpl.subject, text, html, unsubscribe: ticketUrl };
}

const g = globalThis as { __smtp?: Transporter };
async function deliver(to: string, kind: MailKind, number: number, x: ReturnType<typeof render>) {
  if (process.env.MAIL_MODE === "smtp") {
    if (!process.env.SMTP_URL || !process.env.MAIL_FROM) throw new Error("SMTP_URL და MAIL_FROM აუცილებელია");
    g.__smtp ??= nodemailer.createTransport(process.env.SMTP_URL, { pool: true, maxConnections: 5 } as object);
    await g.__smtp!.sendMail({ from: process.env.MAIL_FROM, to, subject: x.subject, text: x.text, html: x.html, headers: { "List-Unsubscribe": `<${x.unsubscribe}>` } });
    return;
  }
  const dir = path.join(DATA, "outbox"); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${String(number).padStart(5, "0")}-${kind}.html`), x.html);
  fs.writeFileSync(path.join(dir, `${String(number).padStart(5, "0")}-${kind}.txt`), `To: ${to}\nSubject: ${x.subject}\n\n${x.text}\n`);
}

let running = false;
/** ერთი გავლა: ვის რა წერილი ეკუთვნის ახლა. ერთი და იგივე წერილი ორჯერ არ იგზავნება */
export async function mailTick(limit = 400) {
  if (running) return 0; running = true;
  try {
    const { premiereAt, durationMs } = getShow(), d = db(), now = Date.now();
    const rows = d.prepare(`SELECT t.*, (SELECT group_concat(kind) FROM mails WHERE ticket=t.number AND (status IN ('sent','sending') OR attempts>=5)) sent, EXISTS(SELECT 1 FROM listeners l WHERE l.ticket=t.number AND l.entered_at IS NOT NULL) came FROM tickets t`).all() as (Ticket & { sent: string | null; came: number })[];
    const jobs = rows.map((t) => ({ t, kind: due(now, premiereAt, durationMs, t, new Set(t.sent?.split(",") ?? []), !!t.came) })).filter((j) => j.kind).slice(0, limit);
    let n = 0;
    const claim = d.prepare("INSERT INTO mails(ticket,kind,status,attempts,at) VALUES(?,?,'sending',1,?) ON CONFLICT(ticket,kind) DO UPDATE SET status='sending', attempts=attempts+1, at=excluded.at");
    const done = d.prepare("UPDATE mails SET status=?, error=?, at=? WHERE ticket=? AND kind=?");
    await Promise.all(Array.from({ length: 5 }, async () => {
      for (let j; (j = jobs.shift()); ) {
        const { t, kind } = j;
        try {
          claim.run(t.number, kind, Date.now());
          await deliver(t.email, kind!, t.number, render(kind!, t, premiereAt)); done.run("sent", null, Date.now(), t.number, kind); n++;
          if (kind === "ticket") d.prepare("INSERT OR IGNORE INTO mails(ticket,kind,status,at) VALUES(?,?,'sent',?)").run(t.number, premiereAt ? "date" : "ticket-nodate", Date.now());
        } catch (e) { done.run("failed", String(e).slice(0, 300), Date.now(), t.number, kind); }
      }
    }));
    return n;
  } finally { running = false; }
}

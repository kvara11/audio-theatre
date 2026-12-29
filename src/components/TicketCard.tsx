"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { m } from "@/lib/text";
import { Share } from "./Finale";
/** ბილეთი ამ მოწყობილობაზე იხსნება და მხოლოდ ამის შემდეგ უშვებს დარბაზში */
export function TicketEnter({ token, mine, href, label, to }: { token: string; mine: boolean; href: string | null; label: string; to: string | null }) {
  const [ok, setOk] = useState(mine), router = useRouter();
  useEffect(() => { let stop = false; void (async () => { while (!stop) { if (mine || (await fetch(`/api/tickets/${token}`, { method: "POST" }).then((r) => r.ok, () => false))) { if (stop) return; setOk(true); if (to) router.replace(to); return; } await new Promise((f) => setTimeout(f, 2000)); } })(); return () => { stop = true; }; }, [mine, token, to, router]);
  return href ? <button type="button" className="btn" disabled={!ok} onClick={() => router.push(href)}>{label}</button> : null;
}
export function TicketActions({ token, url, hasDate }: { token: string; url: string; hasDate: boolean }) {
  const t = m.ticket, [gone, setGone] = useState(false);
  if (gone) return <p role="status">{t.deleted}</p>;
  return <div className="ticket-actions">{hasDate && <a className="btn quiet" href={`/api/tickets/${token}/ics`}>{t.calendar}</a>}<Share url={url} quiet /><button type="button" className="link" onClick={async () => { if (confirm(t.deleteConfirm) && (await fetch(`/api/tickets/${token}`, { method: "DELETE" })).ok) setGone(true); }}>{t.delete}</button></div>;
}
export function Recover() {
  const t = m.tickets, [msg, setMsg] = useState<{ bad: boolean; t: string } | null>(null), [busy, setBusy] = useState(false);
  return <form className="ticket-form" noValidate onSubmit={async (e) => {
    e.preventDefault(); const email = String(new FormData(e.currentTarget).get("email")).trim(); setBusy(true); setMsg(null);
    try { const r = await fetch("/api/tickets/recover", { method: "POST", body: JSON.stringify({ email }) }); setMsg(r.ok ? { bad: false, t: t.recovered } : { bad: true, t: r.status === 400 ? m.afisha.badEmail : r.status === 429 ? m.afisha.tooMany : m.afisha.takeFailed }); } catch { setMsg({ bad: true, t: m.afisha.takeFailed }); } setBusy(false);
  }}><h2>{t.recoverTitle}</h2><p>{t.recoverText}</p><label htmlFor="re">{m.afisha.emailLabel}</label><div className="field"><input id="re" name="email" type="email" autoComplete="email" /><button className="btn quiet" disabled={busy}>{t.recover}</button></div><p role="status" className={msg?.bad ? "msg bad" : "msg"}>{msg?.t}</p></form>;
}

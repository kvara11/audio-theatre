"use client";
import { useState } from "react";
import { m } from "@/lib/text";
import { Share } from "./Finale";
export function TicketActions({ token, url, hasDate }: { token: string; url: string; hasDate: boolean }) {
  const t = m.ticket, [gone, setGone] = useState(false);
  if (gone) return <p role="status">{t.deleted}</p>;
  return <div className="ticket-actions">{hasDate && <a className="btn" href={`/api/tickets/${token}/ics`}>{t.calendar}</a>}<Share url={url} quiet /><button type="button" className="link" onClick={async () => { if (confirm(t.deleteConfirm) && (await fetch(`/api/tickets/${token}`, { method: "DELETE" })).ok) setGone(true); }}>{t.delete}</button></div>;
}

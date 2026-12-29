import { getShow, publicUrl } from "@/lib/server";
import { m } from "@/lib/text";
import { byToken } from "@/lib/tickets";
import { PLAYS } from "@/plays";
const z = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, "");
export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const t = byToken((await params).token), s = t && getShow(t.play); if (!t || !s?.premiereAt) return new Response(null, { status: 404 });
  const title = PLAYS[t.play].title, url = `${publicUrl()}/${t.play}/foie`;
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//audio-theatre//ka", "BEGIN:VEVENT", `UID:${t.play}-premiere@audio-theatre`, `DTSTAMP:${z(Date.now())}`, `DTSTART:${z(s.premiereAt)}`, `DTEND:${z(s.premiereAt + s.durationMs)}`, `SUMMARY:${title}\\, ${m.meta.site}`, `DESCRIPTION:${url}`, `URL:${url}`, "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${title}`, "TRIGGER:-PT15M", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  return new Response(ics, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'attachment; filename="premiera.ics"' } });
}

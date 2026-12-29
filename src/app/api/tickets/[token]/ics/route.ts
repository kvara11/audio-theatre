import { db } from "@/lib/db";
import { getShow, publicUrl } from "@/lib/server";
import { m } from "@/lib/text";
const z = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, "");
export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params, s = getShow();
  if (!s.premiereAt || !db().prepare("SELECT 1 FROM tickets WHERE token=?").get(token)) return new Response(null, { status: 404 });
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//audio-theatre//ka", "BEGIN:VEVENT", "UID:darispani-premiere@audio-theatre", `DTSTAMP:${z(Date.now())}`, `DTSTART:${z(s.premiereAt)}`, `DTEND:${z(s.premiereAt + s.durationMs)}`, `SUMMARY:${m.play.title}\\, ${m.meta.site}`, `DESCRIPTION:${publicUrl()}/foie`, `URL:${publicUrl()}/foie`, "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${m.play.title}`, "TRIGGER:-PT15M", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  return new Response(ics, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'attachment; filename="premiera.ics"' } });
}

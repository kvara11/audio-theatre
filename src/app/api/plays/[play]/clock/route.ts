import { getShow, json, playOf } from "@/lib/server";
export const dynamic = "force-dynamic";
/** მცირე პასუხი, რომ დროის გაზომვა ზუსტი იყოს. დანიშნული დროც აქვე მოდის: თარიღის შეცვლა ღია გვერდებამდეც აღწევს */
export async function GET(_: Request, { params }: { params: Promise<{ play: string }> }) {
  const p = playOf((await params).play); if (!p) return json({ error: "missing" }, 404);
  const s = getShow(p.slug); return json({ t: Date.now(), at: s.premiereAt, d: s.durationMs, r: s.ready, a: s.always });
}

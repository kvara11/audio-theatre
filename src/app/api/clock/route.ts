import { getShow, json } from "@/lib/server";
export const dynamic = "force-dynamic";
/** მცირე პასუხი, რომ დროის გაზომვა ზუსტი იყოს. დანიშნული დროც აქვე მოდის: თარიღის შეცვლა ღია გვერდებამდეც აღწევს */
export function GET() { const s = getShow(); return json({ t: Date.now(), at: s.premiereAt, d: s.durationMs, r: s.ready }); }

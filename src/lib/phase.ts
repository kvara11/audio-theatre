/** პრემიერის დროის ლოგიკა. სუფთა ფუნქციები: ერთი და იგივე კოდი მუშაობს სერვერზე, ბრაუზერსა და ტესტებში. */
export type Phase = "announced" | "foyer" | "live" | "open";
export const FOYER_MS = 15 * 60_000;

/** always: პრემიერის საათი არ აქვს, ბილეთით ნებისმიერ დროს ისმინება */
export interface Show { premiereAt: number | null; durationMs: number; always?: boolean }

export function phaseAt(now: number, { premiereAt, durationMs, always }: Show): Phase {
  if (always) return "open";
  if (premiereAt === null) return "announced";
  if (now < premiereAt - FOYER_MS) return "announced";
  if (now < premiereAt) return "foyer";
  if (now < premiereAt + durationMs) return "live";
  return "open";
}
/** როდის იცვლება ფაზა შემდეგ ჯერზე (მწ), ან null */
export function nextChange(now: number, s: Show): number | null {
  if (s.premiereAt === null) return null;
  return [s.premiereAt - FOYER_MS, s.premiereAt, s.premiereAt + s.durationMs].find((t) => t > now) ?? null;
}
/** რომელ წამზეა დარბაზი */
export const hallPosition = (now: number, s: Show) => s.premiereAt === null ? 0 : Math.min(Math.max(0, now - s.premiereAt), s.durationMs) / 1000;

/** თეატრის სამი ზარი */
export const BELLS = [{ n: 1, before: 15 * 60_000 }, { n: 2, before: 5 * 60_000 }, { n: 3, before: 60_000 }] as const;
export const bellsRung = (now: number, premiereAt: number) => BELLS.filter((b) => now >= premiereAt - b.before).length;

/**
 * სინქრონის კორექცია პრემიერის დროს. behind > 0 ნიშნავს, რომ მსმენელი დარბაზს ჩამორჩება (წმ).
 * მცირე ცდომილება შეუმჩნევლად სწორდება სიჩქარით; დიდი ჩამორჩენა მსმენელის არჩევანია, რომ ტექსტი არ დაიკარგოს.
 */
export type Sync = { do: "nothing" } | { do: "rate"; rate: number } | { do: "seek" } | { do: "ask" };
export function correct(behind: number, currentRate: number): Sync {
  const a = Math.abs(behind);
  if (behind < -5) return { do: "seek" };
  if (behind > 8) return { do: "ask" };
  if (a > 0.6) return { do: "rate", rate: behind > 0 ? 1.04 : 0.96 };
  if (a < 0.15 && currentRate !== 1) return { do: "rate", rate: 1 };
  return { do: "nothing" };
}

/** საათის ცდომილება NTP-ის მსგავსად: ვენდობით ყველაზე სწრაფ პასუხს */
export interface ClockSample { sent: number; received: number; server: number }
export function clockOffset(samples: ClockSample[]): { offset: number; rtt: number } {
  const best = samples.reduce((a, b) => (b.received - b.sent < a.received - a.sent ? b : a));
  return { offset: best.server - (best.sent + best.received) / 2, rtt: best.received - best.sent };
}

export function countdown(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}

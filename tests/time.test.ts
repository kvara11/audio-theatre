import { describe, expect, it } from "vitest"; import { bellsRung, clockOffset, correct, countdown, hallPosition, nextChange, phaseAt } from "@/lib/phase"; import { dateParts, when } from "@/lib/text";
const T = Date.parse("2027-01-09T20:00:00+04:00"), S = { premiereAt: T, durationMs: 40 * 60_000 }, M = 60_000;
describe("ფაზები", () => {
  it("ზუსტად წამზე იცვლება", () => { expect(phaseAt(T - 15 * M - 1, S)).toBe("announced"); expect(phaseAt(T - 15 * M, S)).toBe("foyer"); expect(phaseAt(T - 1, S)).toBe("foyer"); expect(phaseAt(T, S)).toBe("live"); expect(phaseAt(T + 40 * M - 1, S)).toBe("live"); expect(phaseAt(T + 40 * M, S)).toBe("open"); });
  it("თარიღის გარეშე მხოლოდ აფიშაა", () => { expect(phaseAt(T, { premiereAt: null, durationMs: 1 })).toBe("announced"); expect(nextChange(T, { premiereAt: null, durationMs: 1 })).toBeNull(); });
  it("შემდეგი ცვლილება", () => { expect(nextChange(T - 20 * M, S)).toBe(T - 15 * M); expect(nextChange(T + 41 * M, S)).toBeNull(); });
  it("დაგვიანებული იქ ხვდება, სადაც დარბაზია", () => { expect(hallPosition(T + 125_000, S)).toBe(125); expect(hallPosition(T - 5000, S)).toBe(0); expect(hallPosition(T + 99 * M, S)).toBe(2400); });
  it("სამი ზარი", () => { expect([16, 15, 5, 1].map((b) => bellsRung(T - b * M, T))).toEqual([0, 1, 2, 3]); });
});
describe("სინქრონი", () => {
  it("მცირე ცდომილება სიჩქარით სწორდება, დიდი კი მსმენელს ეკითხება", () => { expect(correct(0.1, 1)).toEqual({ do: "nothing" }); expect(correct(2, 1)).toEqual({ do: "rate", rate: 1.04 }); expect(correct(-1, 1)).toEqual({ do: "rate", rate: 0.96 }); expect(correct(0.05, 1.04)).toEqual({ do: "rate", rate: 1 }); expect(correct(0.3, 1.04)).toEqual({ do: "nothing" }); expect(correct(9, 1)).toEqual({ do: "ask" }); expect(correct(-6, 1)).toEqual({ do: "seek" }); });
  it("საათის ცდომილება ყველაზე სწრაფი პასუხით ითვლება", () => { const r = clockOffset([{ sent: 0, received: 900, server: 10_100 }, { sent: 1000, received: 1040, server: 11_020 }]); expect(r).toEqual({ offset: 10_000, rtt: 40 }); });
});
describe("თარიღი ქართულად", () => {
  it("თბილისის დროით", () => { expect(dateParts(T)).toMatchObject({ day: "9 იანვარს", weekday: "შაბათს", time: "20:00" }); /* \u2060 უხილავია: „01:30-ზე“ ორ ხაზად რომ არ გაიყოს */ expect(when(Date.parse("2027-01-09T21:30:00Z"))).toBe("10 იანვარს, კვირას, 01:30\u2060-\u2060ზე თბილისის დროით"); });
  it("უკუთვლა", () => expect(countdown(90_061_000)).toEqual({ days: 1, hours: 1, minutes: 1, seconds: 1 }));
});

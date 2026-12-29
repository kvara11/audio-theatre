import ka from "@/messages/ka.json";
/** ახალი ენა: დაამატე src/messages/xx.json იმავე სტრუქტურით და აირჩიე აქ. */
export type Messages = typeof ka;
export const m: Messages = ka;
export const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
export type Who = keyof Messages["cast"];
const TZ = "Asia/Tbilisi";
const MONTHS = ["იანვარს", "თებერვალს", "მარტს", "აპრილს", "მაისს", "ივნისს", "ივლისს", "აგვისტოს", "სექტემბერს", "ოქტომბერს", "ნოემბერს", "დეკემბერს"];
const DAYS = ["კვირას", "ორშაბათს", "სამშაბათს", "ოთხშაბათს", "ხუთშაბათს", "პარასკევს", "შაბათს"];
/** Intl-ის ნაცვლად ხელით: სერვერსა და ბრაუზერში ზუსტად ერთი და იგივე ტექსტი უნდა გამოვიდეს */
export function dateParts(t: number) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(t).map((x) => [x.type, x.value]));
  const wd = new Date(Date.UTC(+p.year, +p.month - 1, +p.day)).getUTCDay();
  return { day: `${+p.day} ${MONTHS[+p.month - 1]}`, weekday: DAYS[wd], time: `${p.hour}:${p.minute}`, year: p.year };
}
export const when = (t: number) => { const d = dateParts(t); return `${d.day}, ${d.weekday}, ${d.time}-ზე თბილისის დროით`; };
export const mmss = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, "0")}`;
/** „3 წუთი და 5 წამი“ */
export const spoken = (s: number) => { const a = Math.floor(s / 60), b = Math.floor(s % 60); return a ? (b ? `${a} წუთი და ${b} წამი` : `${a} წუთი`) : `${b} წამი`; };
/** „3 წუთით“ */
export const by = (s: number) => { const a = Math.round(s / 60); return s >= 55 ? `${a} წუთით` : `${Math.round(s)} წამით`; };

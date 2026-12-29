/**
 * სად დგას თითოეული ეკრანზე. კუთხე და მანძილი მიქსიდან მოდის; თუ ორი ერთმანეთს ედება, ოდნავ იწევიან,
 * რომ სანთელი სახელს არ დაეფაროს. ხმის ადგილს ეს არ ცვლის. ზომები viewBox-ის ერთეულებშია (100 × 86).
 */
export interface Seat { x: number; y: number }
type Box = [x0: number, y0: number, x1: number, y1: number];
const RX = 32, RY = 21, CX = 50, CY = 44, ME: Box[] = [[47, 57, 53, 63], [46, 64.5, 54, 68.5]]; // სუფრის კიდე და მსმენელის ადგილი
const inside = (p: Seat): Seat => { const k = Math.hypot((p.x - CX) / RX, (p.y - CY) / RY); return k > 1 ? { x: CX + (p.x - CX) / k, y: CY + (p.y - CY) / k } : p; };
export const place = (az: number, dist: number): Seat => { const a = (az * Math.PI) / 180, r = 10 + 17 * Math.min(dist, 3.6) ** 0.6; return inside({ x: 50 - r * Math.sin(a), y: 60 - r * Math.cos(a) }); };
/** ხატულა და მის ქვეშ სახელი */
export const boxes = (p: Seat, name: string): Box[] => { const w = Math.max(3, name.length * 0.95); return [[p.x - 4, p.y - 5.5, p.x + 4, p.y + 4.5], [p.x - w, p.y + 5.6, p.x + w, p.y + 9.6]]; };
/** ყველაზე პატარა ძვრა, რომელიც A-ს B-ს აცილებს. null = არ ედება */
export function apart(A: Box[], B: Box[]): Seat | null {
  let best: Seat | null = null;
  for (const a of A) for (const b of B) {
    const l = a[2] - b[0], r = b[2] - a[0], u = a[3] - b[1], d = b[3] - a[1]; if (l <= 0 || r <= 0 || u <= 0 || d <= 0) continue;
    const x = l < r ? -l : r, y = u < d ? -u : d, s = Math.abs(x) <= Math.abs(y) ? { x, y: 0 } : { x: 0, y };
    if (!best || Math.abs(s.x + s.y) > Math.abs(best.x + best.y)) best = s;
  }
  return best;
}
export function seats(who: { id: string; name: string; az: number; dist: number }[]): Record<string, Seat> {
  const p = who.map((w) => place(w.az, w.dist));
  for (let n = 0; n < 120; n++) {
    let moved = false;
    for (let i = 0; i < p.length; i++) {
      for (let j = i + 1; j < p.length; j++) { const s = apart(boxes(p[i], who[i].name), boxes(p[j], who[j].name)); if (!s) continue; moved = true; const side = (p[i].x <= p[j].x ? -1 : 1) * 0.4; /* გვერდზეც: სუფრის კიდესთან მხოლოდ ზევით-ქვევით წევა ვერ აშორებს */ p[i] = inside({ x: p[i].x + s.x * 0.55 + side, y: p[i].y + s.y * 0.55 }); p[j] = inside({ x: p[j].x - s.x * 0.55 - side, y: p[j].y - s.y * 0.55 }); }
      const s = apart(boxes(p[i], who[i].name), ME); if (s) { moved = true; p[i] = inside({ x: p[i].x + s.x, y: p[i].y + s.y }); }
    }
    if (!moved) break;
  }
  return Object.fromEntries(who.map((w, i) => [w.id, p[i]]));
}

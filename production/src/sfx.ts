/**
 * ყველა ეფექტი და მუსიკა აქ სინთეზირდება მათემატიკურად: უცხო ჩანაწერი არ გამოიყენება.
 * საკუთარი ნამუშევარია (იხ. docs/RIGHTS.md). გაშვება: npm run sfx
 */
import fs from "node:fs";
import path from "node:path";
import { SR, writeWav } from "./wav.ts";

const out = path.resolve(import.meta.dirname, "../sfx");
fs.mkdirSync(out, { recursive: true });

/* დეტერმინისტული შემთხვევითობა: ხელახლა გაშვება იმავე ფაილებს იძლევა */
let seed = 1;
const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const R = (a: number, b: number) => a + (b - a) * rnd();
const buf = (s: number) => new Float32Array(Math.ceil(s * SR));
const TAU = Math.PI * 2;

/** ორმაგი ბიქუადი: band/low/high pass */
function biquad(x: Float32Array, type: "lp" | "hp" | "bp", f: number, q = 0.707) {
  const w = TAU * Math.min(f, SR * 0.45) / SR, a = Math.sin(w) / (2 * q), c = Math.cos(w), a0 = 1 + a;
  let b0 = 0, b1 = 0, b2 = 0;
  if (type === "lp") { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; } else if (type === "hp") { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; } else { b0 = a; b1 = 0; b2 = -a; }
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = (b0 * x[i] + b1 * x1 + b2 * x2 + 2 * c * y1 - (1 - a) * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
const noise = (s: number) => { const b = buf(s); for (let i = 0; i < b.length; i++) b[i] = rnd() * 2 - 1; return b; };
const env = (x: Float32Array, atk: number, dec: number) => { for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] *= Math.min(1, t / atk) * Math.exp(-Math.max(0, t - atk) / dec); } return x; };
const add = (dst: Float32Array, src: Float32Array, at: number, g = 1) => { const o = Math.round(at * SR); for (let i = 0; i < src.length && o + i < dst.length; i++) if (o + i >= 0) dst[o + i] += src[i] * g; };
/** მოდალური დარტყმა: ხე, მინა, ფაიფური */
function modal(modes: [number, number, number][], s: number) {
  const b = buf(s);
  for (const [f, d, g] of modes) { const p = R(0, TAU), ff = f * R(0.99, 1.01); for (let i = 0; i < b.length; i++) b[i] += g * Math.exp(-i / SR / d) * Math.sin(p + TAU * ff * i / SR); }
  for (let i = 0; i < 48; i++) b[i] *= i / 48;
  return b;
}
const norm = (x: Float32Array, peak: number) => { let m = 1e-9; for (const v of x) m = Math.max(m, Math.abs(v)); for (let i = 0; i < x.length; i++) x[i] *= peak / m; return x; };
const fade = (x: Float32Array, a = 0.005, z = 0.03) => { const na = a * SR, nz = z * SR; for (let i = 0; i < x.length; i++) x[i] *= Math.min(1, i / na, (x.length - i) / nz); return x; };
const save = (name: string, ch: Float32Array[]) => { writeWav(path.join(out, name + ".wav"), ch); console.log(name.padEnd(18), (ch[0].length / SR).toFixed(1) + " წმ"); };

/* ── ნაბიჯები ხის იატაკზე ── */
function step(hard = 1) {
  const b = buf(0.32);
  add(b, modal([[R(75, 95), 0.05, 1], [R(150, 190), 0.035, 0.6], [R(290, 340), 0.02, 0.3], [R(620, 760), 0.012, 0.12 * hard]], 0.3), 0);
  add(b, env(biquad(noise(0.12), "bp", R(900, 1800), 0.8), 0.001, 0.014), 0, 0.35 * hard);
  add(b, env(biquad(noise(0.12), "lp", 700), 0.002, 0.03), R(0.05, 0.075), 0.35);
  if (rnd() < 0.22) add(b, creak(0.18, R(260, 420), 0.12), 0.05);
  return b;
}
function steps(n: number, gap: number, from: number, to: number, hard = 1) {
  const b = buf(n * gap + 0.5);
  for (let i = 0; i < n; i++) add(b, step(hard), i * gap + R(-0.02, 0.02) + 0.02, from + (to - from) * (i / Math.max(1, n - 1)));
  return norm(b, 0.5);
}
/** ჭრიალი: stick-slip იმპულსები ხის რეზონანსებში */
function creak(s: number, f0: number, g = 1) {
  const x = buf(s); let ph = 0; const drift = R(0.5, 1.4), wob = R(1.5, 3);
  for (let i = 0; i < x.length; i++) { const t = i / SR, u = t / s; const rate = f0 * 0.18 * (1 + drift * Math.sin(Math.PI * u) + 0.12 * Math.sin(TAU * wob * t)) * (1 + 0.05 * (rnd() - 0.5)); ph += rate / SR; if (ph >= 1) { ph -= 1; x[i] = R(0.5, 1); } }
  const y = buf(s);
  for (const [f, q, gg] of [[f0, 14, 1], [f0 * 2.3, 18, 0.7], [f0 * 3.9, 20, 0.4], [f0 * 6.1, 22, 0.2]] as const) add(y, biquad(x, "bp", f, q), 0, gg);
  for (let i = 0; i < y.length; i++) y[i] *= Math.sin(Math.PI * Math.min(1, i / y.length)) ** 0.6;
  return norm(y, g);
}
const thud = (g = 1) => { const b = buf(0.6); add(b, modal([[62, 0.12, 1], [118, 0.08, 0.7], [205, 0.05, 0.4], [430, 0.02, 0.2]], 0.5), 0, g); add(b, env(biquad(noise(0.2), "lp", 1600), 0.001, 0.03), 0, 0.5 * g); return b; };

save("steps_in", [steps(4, 0.52, 0.5, 1)]);
save("steps_away", [steps(6, 0.5, 1, 0.25)]);
save("steps_quick", [steps(6, 0.31, 0.8, 0.9, 1.3)]);
{ const a = steps(6, 0.5, 0.7, 1), b2 = steps(6, 0.55, 0.6, 0.9, 0.7), b = buf(3.6); add(b, a, 0); add(b, b2, 0.23, 0.8); save("steps_two", [norm(b, 0.55)]); }
{ const b = buf(1.5); add(b, modal([[1900, 0.02, 0.5], [2700, 0.012, 0.4], [860, 0.02, 0.4]], 0.2), 0.02, 0.4); add(b, creak(1.15, 330), 0.18, 0.5); save("door_creak", [norm(fade(b), 0.4)]); }
{ const b = buf(1); add(b, thud(), 0.05); add(b, modal([[1500, 0.02, 0.5], [2300, 0.015, 0.3]], 0.15), 0.16, 0.3); save("door_close", [norm(b, 0.55)]); }
{ const b = buf(1.2); add(b, thud(1.4), 0.02); add(b, thud(0.4), 0.11); for (let i = 0; i < 9; i++) add(b, modal([[R(1800, 4200), 0.05, 1]], 0.2), 0.05 + i * R(0.02, 0.05), 0.06); save("door_slam", [norm(b, 0.85)]); }
{ const b = buf(1); add(b, creak(0.5, 240), 0.03, 0.35); add(b, thud(0.35), 0.4); save("bench", [norm(b, 0.3)]); }
{ const b = buf(1.1); add(b, creak(0.45, 520), 0.05, 0.35); add(b, modal([[2100, 0.05, 1], [3300, 0.03, 0.5]], 0.3), 0.55, 0.2); save("window", [norm(b, 0.28)]); }
const rustle = (s: number, n: number) => { const b = buf(s); for (let i = 0; i < n; i++) { const d = R(0.06, 0.22); const x = biquad(biquad(noise(d), "bp", R(2200, 5200), 0.7), "hp", 900); for (let k = 0; k < x.length; k++) x[k] *= Math.sin(Math.PI * k / x.length) ** 2; add(b, x, R(0, s - d), R(0.3, 1)); } return b; };
save("cloth", [norm(rustle(0.8, 9), 0.16)]);
{ const b = buf(1.8); const w = biquad(noise(0.5), "bp", 700, 0.6); for (let k = 0; k < w.length; k++) w[k] *= Math.sin(Math.PI * k / w.length) ** 3; add(b, w, 0.1, 1.6); add(b, rustle(1.3, 16), 0.35, 0.6); save("cloth_spread", [norm(b, 0.3)]); }

/* ── სუფრა ── */
const glass = (f: number, d: number, g = 1) => modal([[f, d, g], [f * 2.32, d * 0.6, g * 0.6], [f * 4.25, d * 0.35, g * 0.35], [f * 6.6, d * 0.2, g * 0.2]], d * 4 + 0.1);
const china = (f: number, d = 0.07) => modal([[f, d, 1], [f * 1.58, d * 0.8, 0.7], [f * 2.41, d * 0.6, 0.5], [f * 3.7, d * 0.4, 0.3]], d * 5 + 0.1);
{ const b = buf(0.9); add(b, china(1450, 0.06), 0.05, 0.7); add(b, glass(2650, 0.13), 0.07, 0.35); add(b, thud(0.15), 0.05); add(b, glass(2650, 0.1), 0.17, 0.12); save("glass_set", [norm(b, 0.3)]); }
{ const b = buf(2.4); let t = 0.05; for (let i = 0; i < 5; i++) { add(b, china(R(900, 1500), R(0.05, 0.09)), t, R(0.4, 1)); add(b, china(R(1700, 2600), 0.04), t + 0.03, R(0.1, 0.4)); t += R(0.25, 0.55); } save("plates", [norm(b, 0.3)]); }
{ const b = buf(2.6); let t = 0.05; for (let i = 0; i < 9; i++) { add(b, glass(R(3000, 3300), 0.09), t, R(0.4, 1)); t += R(0.21, 0.27); } save("spoon_stir", [norm(b, 0.16)]); }
{ const b = buf(1.2); add(b, modal([[2400, 0.06, 1], [3900, 0.05, 0.6], [5600, 0.03, 0.4]], 0.4), 0.05, 0.6); add(b, china(1300, 0.05), 0.055, 0.6); add(b, modal([[2500, 0.05, 1]], 0.3), 0.6, 0.25); save("spoon_table", [norm(b, 0.2)]); }
{ /* ჩაის ჩამოსხმა: ბუშტუკები, რომელთა ტონი ჭიქის ავსებასთან ერთად მაღლდება */
  const s = 3, b = buf(s + 0.3); for (let i = 0; i < 900; i++) { const t = R(0.1, s - 0.1), u = t / s, f = R(500, 1100) * (1 + u * 0.9), d = R(0.006, 0.02), x = buf(0.06); for (let k = 0; k < x.length; k++) { const q = k / SR; x[k] = Math.sin(TAU * f * q * (1 + 3 * q)) * Math.exp(-q / d) * Math.min(1, k / 30); } add(b, x, t, R(0.05, 0.4) * Math.sin(Math.PI * Math.min(1, t / s * 1.02)) ** 0.4); }
  const h = biquad(noise(s), "bp", 3800, 0.5); for (let k = 0; k < h.length; k++) h[k] *= 0.12 * Math.sin(Math.PI * k / h.length) ** 0.5; add(b, h, 0.05); save("tea_pour", [norm(b, 0.22)]); }
{ /* ფინჯანი: სპექტაკლის ერთადერთი ნამდვილი დარტყმა */
  const b = buf(2.4); add(b, env(biquad(noise(0.1), "hp", 1500), 0.0005, 0.018), 0.05, 1.2); add(b, china(1180, 0.05), 0.05, 1); add(b, thud(0.3), 0.05);
  for (let i = 0; i < 34; i++) { const t = 0.055 + Math.pow(rnd(), 2) * 1.1; add(b, china(R(1800, 6200), R(0.015, 0.06)), t, R(0.08, 0.6) * Math.exp(-t * 2)); }
  let t = 0.5; for (let i = 0; i < 13; i++) { add(b, china(2850 * R(0.98, 1.02), 0.03), t, 0.22 * Math.exp(-i * 0.16)); t += 0.11 * Math.exp(-i * 0.09); } save("cup_break", [norm(b, 0.9)]); }
{ const b = buf(3); for (let i = 0; i < 11; i++) { add(b, china(R(2000, 5200), R(0.02, 0.05)), R(0.1, 2.7), R(0.15, 0.8)); } add(b, rustle(2.6, 8), 0.2, 0.15); save("shards", [norm(b, 0.24)]); }

/* ── გარმონი: მუსეტის ტიპის ლერწმები + ბანი. მელოდია ორიგინალურია, 6/8 ── */
function reed(f: number, s: number, vel = 1, bass = false) {
  const b = buf(s + 0.06); const det = bass ? [0] : [-5.5, 0, 6]; const H = bass ? 14 : 22;
  for (const c of det) { const ff = f * 2 ** (c / 1200), p0 = R(0, 1); const hs: [number, number][] = []; for (let h = 1; h <= H && ff * h < 11000; h++) hs.push([h, (h % 2 ? 1 : 0.72) / h ** (bass ? 1.05 : 0.82) * (ff * h > 3500 ? 0.45 : 1)]);
    for (let i = 0; i < b.length; i++) { const t = i / SR; let v = 0; const ph = ff * t + p0; for (const [h, g] of hs) v += g * Math.sin(TAU * h * ph); b[i] += v; } }
  for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] *= vel * Math.min(1, t / 0.018) * Math.min(1, (b.length / SR - t) / 0.05) * (0.92 + 0.08 * Math.min(1, t * 6)); }
  return b;
}
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
type Note = [number, number]; // [midi|0, მერვედები]
const THEME: Note[] = [[74, 2], [76, 1], [77, 2], [76, 1], [74, 1], [72, 1], [74, 1], [69, 3], [72, 2], [74, 1], [76, 1], [74, 1], [72, 1], [71, 1], [72, 1], [71, 1], [69, 3],
  [81, 2], [79, 1], [77, 1], [79, 1], [77, 1], [76, 2], [77, 1], [74, 3], [76, 1], [77, 1], [76, 1], [74, 1], [72, 1], [71, 1], [72, 1], [71, 1], [72, 1], [69, 3]];
const BASS = [50, 45, 48, 45, 50, 50, 48, 45]; // თითო ტაქტის ბურდონი
function dance(rounds: number, bpm8: number, coda = true) {
  const e = 60 / bpm8, total = rounds * 48 * e + (coda ? 1.2 : 0.2), b = buf(total); let t = 0;
  for (let r = 0; r < rounds; r++) { const sp = 1 + r * 0.02; let q = t; for (const [m, d] of THEME) { const L = d * e / sp; if (m) { add(b, reed(hz(m), L * 0.93, 0.5), q); if (r % 2) add(b, reed(hz(m - (m % 12 === 9 || m % 12 === 2 ? 5 : 3)), L * 0.9, 0.26), q); } q += L; }
    for (let bar = 0; bar < 8; bar++) { const bt = t + bar * 6 * e / sp, n = BASS[bar]; add(b, reed(hz(n), 1.6 * e / sp, 0.5, true), bt); for (const k of [2, 3.0, 5]) add(b, reed(hz(n + 12), 0.7 * e / sp, 0.2, true), bt + k * e / sp); add(b, reed(hz(n + 7), 0.8 * e / sp, 0.22, true), bt + 3 * e / sp); }
    t = q; }
  if (coda) { add(b, reed(hz(62), 0.9, 0.5), t); add(b, reed(hz(69), 0.9, 0.35), t); add(b, reed(hz(50), 0.9, 0.5, true), t); }
  for (let i = 0; i < b.length; i++) b[i] *= 0.88 + 0.12 * Math.sin(TAU * i / SR / (12 * e)); // საბერვლის სუნთქვა
  return { b: norm(biquad(biquad(b, "hp", 90), "lp", 7500), 0.42), e };
}
function danceSteps(s: number, e: number, two = false) { const b = buf(s); for (let i = 0; i * e * 3 < s - 1; i++) { add(b, step(1.2), i * e * 3 + R(-0.01, 0.01), i % 2 ? 0.55 : 1); if (i % 2) add(b, step(0.8), i * e * 3 + e * 1.5, 0.35); if (two) add(b, step(1.4), i * e * 3 + R(0.02, 0.05), 0.7);
  if (i % 2 === 0) add(b, env(biquad(noise(0.08), "bp", R(1100, 1500), 1.1), 0.001, 0.012), i * e * 3 + e * 3, 0.5); } return norm(b, 0.4); }
{ const a = dance(3, 400); save("garmon_dance_a", [a.b]); save("dance_steps_a", [danceSteps(a.b.length / SR, a.e)]); }
{ const a = dance(4, 416); save("garmon_dance_b", [a.b]); save("dance_steps_b", [danceSteps(a.b.length / SR, a.e, true)]); }
{ const b = buf(2.6); let t = 0.05; for (const [m, d] of [[74, 0.3], [76, 0.18], [77, 0.4], [73, 0.16], [76, 0.5], [71, 0.35]] as const) { add(b, reed(hz(m) * R(0.985, 1.01), d, 0.5), t); t += d + R(0.0, 0.08); } save("garmon_squeak", [norm(biquad(b, "lp", 6500), 0.32)]); }
/* ფინალის თემა: იგივე მელოდია ნელა, ერთი ხმით. ტიტრებისა და თრეილერისთვის */
{ const e = 0.3, b = buf(48 * e + 3); let q = 0.2; for (const [m, d] of THEME) { add(b, reed(hz(m - 12), d * e * 0.98, 0.42), q); q += d * e; } for (let i = 0; i < 8; i++) { add(b, reed(hz(BASS[i]), 5.9 * e, 0.24, true), 0.2 + i * 6 * e); add(b, reed(hz(BASS[i] + 7), 5.9 * e, 0.12, true), 0.2 + i * 6 * e); } add(b, reed(hz(57), 2, 0.4), q); add(b, reed(hz(45), 2.2, 0.3, true), q); save("theme_slow", [norm(biquad(b, "lp", 4200), 0.4)]); }

/* ── თეატრის ზარი: პირველი, მეორე, მესამე ── */
for (const n of [1, 2, 3]) { const b = buf(n * 1.5 + 2.5); for (let i = 0; i < n; i++) add(b, modal([[587, 1.1, 1], [1174 * 1.003, 0.8, 0.55], [1409, 0.7, 0.45], [1762, 0.5, 0.35], [2360, 0.35, 0.28], [3180, 0.22, 0.18], [4300, 0.12, 0.1], [293.6, 1.3, 0.35]], 3.5), 0.03 + i * 1.5); save("bell_" + n, [norm(b, 0.45)]); }
/* ტაში: ერთი ხელის 6 ვარიანტი აპისთვის */
for (let i = 1; i <= 6; i++) { const b = buf(0.22); const f = R(850, 1500); add(b, env(biquad(noise(0.2), "bp", f, 1.6), 0.0008, 0.016), 0.002, 1); add(b, env(biquad(noise(0.2), "bp", f * 2.3, 1), 0.0005, 0.008), 0.002 + R(0, 0.004), 0.5); add(b, env(biquad(noise(0.2), "lp", 500), 0.001, 0.02), 0.002, 0.3); save("clap_" + i, [norm(fade(b, 0.0005), 0.6)]); }

/* ── ატმოსფერო: სტერეო, 60 წმ, უხილავი შეერთებით ── */
const loop = (x: Float32Array, xf = 3) => { const n = x.length - xf * SR, y = x.slice(0, n); for (let i = 0; i < xf * SR; i++) { const u = i / (xf * SR); y[i] = x[i] * Math.sin(u * Math.PI / 2) + x[n + i] * Math.cos(u * Math.PI / 2); } return y; };
function wind(s: number, f: number, g: number) { const x = biquad(biquad(noise(s), "lp", f), "hp", 70); const p = [R(0, 6), R(0, 6), R(0, 6)]; for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] *= g * (0.55 + 0.25 * Math.sin(t * 0.31 + p[0]) + 0.2 * Math.sin(t * 0.83 + p[1])); } return x; }
function fire(L: Float32Array, Rr: Float32Array, s: number, g: number) { const n = biquad(noise(s), "lp", 260); for (let i = 0; i < n.length; i++) n[i] *= g * 0.5 * (0.8 + 0.2 * Math.sin(i / SR * 2.3)); add(L, n, 0, 0.45); add(Rr, n, 0, 0.7); for (let i = 0; i < s * 7; i++) { const c = env(biquad(noise(0.05), "bp", R(1200, 6000), 1.5), 0.0004, R(0.001, 0.006)); const at = R(0, s - 0.1), k = g * R(0.1, 1.2) * (rnd() < 0.08 ? 2.5 : 1); add(L, c, at, k * 0.55); add(Rr, c, at + 0.0003, k); } }
function cricket(b: Float32Array[], s: number, f: number, rate: number, pan: number, g: number) { let t = R(0, 2); while (t < s - 1) { const n = Math.round(R(3, 5)); const c = buf(n * 0.022 + 0.02); for (let i = 0; i < c.length; i++) { const u = i / SR, p = (u % 0.022) / 0.022; c[i] = Math.sin(TAU * f * u) * (p < 0.7 ? Math.sin(Math.PI * p / 0.7) : 0); } add(b[0], c, t, g * (1 - pan)); add(b[1], c, t + 0.0004, g * pan); t += rate * R(0.92, 1.1); if (rnd() < 0.03) t += R(1, 4); } }
function bird(b: Float32Array[], s: number, g: number) { for (let k = 0; k < s / 6; k++) { let t = R(0, s - 2); const pan = rnd(), base = R(2600, 4200), n = Math.round(R(2, 5)); for (let j = 0; j < n; j++) { const d = R(0.06, 0.14), x = buf(d), sl = R(-1500, 1800); let ph = 0; for (let i = 0; i < x.length; i++) { const u = i / x.length; ph += (base + sl * u + 120 * Math.sin(u * 40)) / SR; x[i] = Math.sin(TAU * ph) * Math.sin(Math.PI * u) ** 2; } add(b[0], x, t, g * (1 - pan)); add(b[1], x, t, g * pan); t += d + R(0.03, 0.12); } } }
function chicken(b: Float32Array[], s: number, g: number) { for (let k = 0; k < s / 9; k++) { let t = R(0, s - 3); const pan = R(0.2, 0.8), n = Math.round(R(2, 6)); for (let j = 0; j < n; j++) { const d = R(0.05, 0.11), x = buf(d), f0 = R(420, 560); let ph = 0; for (let i = 0; i < x.length; i++) { const u = i / x.length; ph += f0 * (1 + 0.35 * Math.sin(Math.PI * u)) / SR; let v = 0; for (let h = 1; h < 9; h++) v += Math.sin(TAU * h * ph) / h ** 0.7; x[i] = v * Math.sin(Math.PI * u) ** 1.5; } const y = biquad(x, "bp", 1300, 1); add(b[0], y, t, g * (1 - pan)); add(b[1], y, t, g * pan); t += d + R(0.12, 0.45); } } }
const S = 63;
for (const kind of ["afternoon", "dusk", "evening"] as const) {
  const b = [wind(S, kind === "evening" ? 420 : 600, 0.05), wind(S, kind === "evening" ? 420 : 600, 0.05)];
  if (kind !== "evening") { bird(b, S, kind === "afternoon" ? 0.012 : 0.005); chicken(b, S, kind === "afternoon" ? 0.018 : 0.005); }
  if (kind !== "afternoon") { const g = kind === "evening" ? 0.012 : 0.005; cricket(b, S, 4350, 0.62, 0.15, g); cricket(b, S, 4720, 0.71, 0.85, g * 0.8); cricket(b, S, 4080, 0.55, 0.4, g * 0.5); }
  fire(b[0], b[1], S, kind === "evening" ? 0.035 : 0.022);
  save("amb_" + kind, [loop(biquad(b[0], "lp", 9000)), loop(biquad(b[1], "lp", 9000))]);
}
/* დარისპანი გვერდით ოთახში თვლემს */
{ const T = 4.2, n = 6, b = buf(T * n); for (let k = 0; k < n; k++) { const d = 1.5, x = noise(d); let ph = 0; for (let i = 0; i < x.length; i++) { const u = i / x.length; ph += (34 + 10 * Math.sin(Math.PI * u)) / SR; x[i] *= (0.15 + Math.max(0, Math.sin(TAU * ph)) ** 3) * Math.sin(Math.PI * u) ** 1.2; } const y = buf(d); add(y, biquad(x, "bp", 240, 2), 0, 1); add(y, biquad(x, "bp", 620, 3), 0, 0.5); add(b, y, k * T + R(0, 0.3), R(0.7, 1)); const z = biquad(noise(1), "bp", 900, 0.7); for (let i = 0; i < z.length; i++) z[i] *= Math.sin(Math.PI * i / z.length) ** 2; add(b, z, k * T + 2.1, 0.12); } save("snore", [norm(biquad(b, "lp", 1100), 0.2)]); }

/* ── „ახალწლის ღამეს“: ზამთრის ღამე, ბუხარი, თაფლი, ბაიყუში, მამალი. ახალი ხმები ბოლოშია, რომ ძველები უცვლელი დარჩეს ── */
{ const b = [wind(S, 340, 0.085), wind(S, 340, 0.085)]; for (const [k, c] of b.entries()) { const w = biquad(noise(S), "bp", k ? 410 : 460, 9); for (let i = 0; i < w.length; i++) { const t = i / SR; w[i] *= 0.05 * Math.max(0, Math.sin(t * 0.21 + k) * Math.sin(t * 0.47 + 1)) ** 2; } add(c, w, 0); } fire(b[0], b[1], S, 0.04); save("amb_winter", [loop(biquad(b[0], "lp", 9000)), loop(biquad(b[1], "lp", 9000))]); }
{ const b = buf(1.4); add(b, thud(1.3), 0.03); add(b, modal([[140, 0.07, 1], [310, 0.04, 0.6], [520, 0.025, 0.3]], 0.5), 0.03); add(b, thud(0.5), 0.24); add(b, env(biquad(noise(0.5), "bp", 2600, 0.6), 0.01, 0.12), 0.05, 0.12); save("log", [norm(b, 0.6)]); }
{ const s = 4.5, L = buf(s), Q = buf(s); fire(L, Q, s, 0.2); for (let i = 0; i < 26; i++) add(Q, env(biquad(noise(0.07), "bp", R(900, 4200), 1.2), 0.0005, R(0.004, 0.012)), R(0.2, 3.6), R(0.3, 1)); const w = biquad(noise(s), "lp", 420); for (let i = 0; i < w.length; i++) w[i] *= 0.5 * Math.sin(Math.PI * i / w.length) ** 2; add(Q, w, 0); save("fire_up", [norm(fade(Q, 0.3, 0.8), 0.4)]); }
{ const b = buf(9); let t = 0.3; while (t < 8.3) { add(b, modal([[R(900, 1500), 0.012, 1], [R(2100, 3400), 0.008, 0.6]], 0.1), t, R(0.4, 1)); add(b, env(biquad(noise(0.08), "bp", R(2500, 4500), 0.9), 0.001, 0.012), t + 0.01, R(0.3, 0.8)); if (rnd() < 0.5) add(b, china(R(1100, 1500), 0.03), t + R(0.25, 0.4), 0.12); t += R(0.7, 1.5); } save("nuts", [norm(b, 0.2)]); }
{ const b = buf(1.1); add(b, modal([[640, 0.16, 1], [1490, 0.12, 0.6], [2630, 0.09, 0.4], [4100, 0.05, 0.25]], 0.9), 0.04, 0.6); add(b, thud(0.4), 0.04); add(b, modal([[655, 0.08, 1], [1520, 0.06, 0.5]], 0.4), 0.2, 0.2); save("pan", [norm(b, 0.35)]); }
{ const s = 14, b = buf(s); for (let i = 0; i < 420; i++) { const f = R(170, 620), d = R(0.012, 0.045), x = buf(0.13), at = R(0.6, s - 0.4); for (let k = 0; k < x.length; k++) { const q = k / SR; x[k] = Math.sin(TAU * f * q * (1 + 5 * q)) * Math.exp(-q / d) * Math.min(1, k / 60); } add(b, x, at, R(0.1, 0.7) * Math.min(1, at / 5)); } const h = biquad(noise(s), "bp", 5200, 0.5); for (let k = 0; k < h.length; k++) h[k] *= 0.05 * Math.min(1, k / SR / 4); add(b, h, 0); save("honey", [norm(fade(b, 0.4, 1.5), 0.2)]); }
save("silence", [buf(1.6)]);
{ /* ჭოტი: ორი სტვენა, მეორე ეცემა */ const b = buf(1.5); for (const [at, f0, f1, d, g] of [[0.05, 980, 1420, 0.17, 0.7], [0.3, 1500, 860, 0.42, 1]] as const) { const x = buf(d); let ph = 0; for (let i = 0; i < x.length; i++) { const u = i / x.length; ph += (f0 + (f1 - f0) * u ** 1.4 + 14 * Math.sin(TAU * 27 * i / SR)) / SR; x[i] = (Math.sin(TAU * ph) + 0.28 * Math.sin(TAU * 2 * ph) + 0.1 * Math.sin(TAU * 3 * ph)) * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.7; } add(b, x, at, g); } add(b, env(biquad(noise(0.5), "bp", 1500, 2), 0.05, 0.12), 0.3, 0.08); save("owl", [norm(b, 0.55)]); }
{ /* მამალი: ოთხი მარცვალი, მესამე მაღალი, მეოთხე გრძელი და ვარდება */ const b = buf(3); let at = 0.05; for (const [d, f0, f1, f2, g] of [[0.2, 430, 620, 560, 0.7], [0.17, 560, 690, 640, 0.8], [0.42, 640, 960, 900, 1], [1.15, 880, 800, 380, 0.95]] as const) { const x = buf(d); let ph = 0; for (let i = 0; i < x.length; i++) { const u = i / x.length, f = u < 0.35 ? f0 + (f1 - f0) * u / 0.35 : f1 + (f2 - f1) * ((u - 0.35) / 0.65) ** 1.8; ph += f * (1 + 0.012 * Math.sin(TAU * 31 * i / SR) + 0.01 * (rnd() - 0.5)) / SR; let v = 0; for (let h = 1; h < 11; h++) v += Math.sin(TAU * h * ph) / h ** 0.75; x[i] = v * Math.min(1, i / (0.025 * SR)) * Math.min(1, (1 - u) / 0.12); } const y = buf(d); add(y, biquad(x, "bp", 1250, 1.3), 0, 1); add(y, biquad(x, "bp", 2700, 2), 0, 0.7); add(b, y, at, g); at += d + 0.055; } save("rooster", [norm(b, 0.6)]); }

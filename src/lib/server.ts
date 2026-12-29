import "server-only";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import type { Release, Timeline } from "./release";
import { phaseAt, type Show } from "./phase";
import { PLAYS, type Play } from "@/plays";

const root = process.env.APP_ROOT ?? process.cwd();
// ხმის ფაილები აპის კოდი არ არის: turbopackIgnore აწყობას მათ ჩამოთვლას უკრძალავს, თორემ ყოველი სპექტაკლი აწყობას ანელებს
export const MEDIA = path.join(/* turbopackIgnore: true */ root, "media");
export const DATA = path.join(root, "data");

const cache = new Map<string, { m: number; v: unknown }>();
function readJson<T>(file: string): T | null {
  try {
    const m = fs.statSync(file).mtimeMs, c = cache.get(file);
    if (c?.m === m) return c.v as T;
    const v = JSON.parse(fs.readFileSync(file, "utf8")) as T; cache.set(file, { m, v }); return v;
  } catch { return null; }
}
export const mediaOf = (slug: string) => path.join(/* turbopackIgnore: true */ MEDIA, "plays", slug);
export const getRelease = (slug: string) => readJson<Release>(path.join(mediaOf(slug), "release.json"));
export const getTimeline = (slug: string) => readJson<Timeline>(path.join(mediaOf(slug), "timeline.json"));

/**
 * repertoire.json: რა დგას სცენაზე, როდის იხსნება და რა ღირს. იკითხება გაშვებულ სერვერზეც, აწყობა არ სჭირდება.
 * opens: "now" ისმინება ახლავე; "soon" მზადდება და არ იყიდება; თარიღი სარტყელით = ერთი პრემიერა ყველასთვის.
 */
export interface Entry { slug: string; opens: string; price: number }
export interface Repertoire { currency: string; plays: Entry[] }
export function checkRepertoire(r: Repertoire | null): Repertoire {
  if (!r || !Array.isArray(r.plays)) throw new Error("repertoire.json ვერ წაიკითხა");
  for (const e of r.plays) {
    if (!Object.hasOwn(PLAYS, e.slug)) throw new Error(`repertoire.json: „${e.slug}“ src/plays-ში არ არის`);
    if (!Number.isFinite(e.price) || e.price < 0) throw new Error(`repertoire.json: „${e.slug}“-ის ფასი არასწორია`);
    if (e.opens !== "now" && e.opens !== "soon" && (!/(Z|[+-]\d\d:\d\d)$/.test(e.opens) || Number.isNaN(Date.parse(e.opens)))) throw new Error(`repertoire.json: „${e.slug}“-ის opens უნდა იყოს now, soon ან თარიღი სარტყელით, მაგ. 2027-03-12T20:00:00+04:00`);
  }
  return r;
}
export const repertoire = () => checkRepertoire(readJson<Repertoire>(path.join(root, "repertoire.json")));
export const entryOf = (slug: string) => repertoire().plays.find((e) => e.slug === slug) ?? null;
/** სპექტაკლი, თუ რეპერტუარშია */
export const playOf = (slug: unknown): Play | null => (typeof slug === "string" && entryOf(slug) ? PLAYS[slug] : null);
export const money = (minor: number) => `${minor % 100 ? (minor / 100).toFixed(2) : minor / 100} ${repertoire().currency}`;

export const rehearsal = () => process.env.REHEARSAL === "1";
/** ხანგრძლივობა მიქსიდან მოდის; სანამ მიქსი არ არის, სავარაუდო 40 წუთი გამოიყენება */
export function getShow(slug: string): Show & { ready: boolean } {
  const r = getRelease(slug), o = entryOf(slug)?.opens ?? "soon";
  return { premiereAt: o === "now" || o === "soon" ? null : Date.parse(o), always: o === "now", durationMs: r?.durationMs ?? 40 * 60_000, ready: !!r && (!!r.approved || rehearsal()) };
}
export const currentPhase = (slug: string) => phaseAt(Date.now(), getShow(slug));
export const publicUrl = () => (process.env.PUBLIC_URL || "http://localhost:3000").replace(/\/$/, "");

export function safeEqual(a: string, b: string) { const h = (s: string) => crypto.createHash("sha256").update(s).digest(); return crypto.timingSafeEqual(h(a), h(b)); }
const adminCookie = () => crypto.createHmac("sha256", process.env.ADMIN_TOKEN!).update("kulisebi").digest("hex");
export async function isAdmin() { if (!process.env.ADMIN_TOKEN) return false; const c = (await cookies()).get("k")?.value; return !!c && safeEqual(c, adminCookie()); }
export async function grantAdmin(token: string) {
  if (!process.env.ADMIN_TOKEN || !safeEqual(token, process.env.ADMIN_TOKEN)) return false;
  (await cookies()).set("k", adminCookie(), { httpOnly: true, sameSite: "strict", secure: publicUrl().startsWith("https"), maxAge: 7 * 86400, path: "/" }); return true;
}

const ID = /^[a-f0-9]{24}$/;
/** იგივე ნიშანი გვერდის დახატვისას, როცა cookie-ს ჩაწერა არ შეიძლება */
export async function knownListener() { const id = (await cookies()).get("l")?.value; return id && ID.test(id) ? id : null; }
/** ანონიმური მსმენელის ნიშანი. პერსონალურ მონაცემს არ შეიცავს */
export async function listenerId() {
  const jar = await cookies(); let id = jar.get("l")?.value;
  if (!id || !ID.test(id)) { id = crypto.randomBytes(12).toString("hex"); jar.set("l", id, { httpOnly: true, sameSite: "lax", secure: publicUrl().startsWith("https"), maxAge: 180 * 86400, path: "/" }); }
  return id;
}

const hits = new Map<string, { n: number; t: number }>();
/** მარტივი შეზღუდვა IP-ზე. false = ძალიან ბევრი მოთხოვნა */
export async function allow(bucket: string, max: number, windowMs: number) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "local", k = `${bucket}:${ip}`, now = Date.now(), h = hits.get(k);
  if (hits.size > 50_000) hits.clear();
  if (!h || now - h.t > windowMs) { hits.set(k, { n: 1, t: now }); return true; }
  return ++h.n <= max;
}
export const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
export async function body<T>(req: Request, max = 8192): Promise<T | null> { try { const t = await req.text(); return t.length > max ? null : (JSON.parse(t) as T); } catch { return null; } }

import "server-only";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import type { Release, Timeline } from "./release";
import { phaseAt, type Show } from "./phase";

const root = process.env.APP_ROOT ?? process.cwd();
export const MEDIA = path.join(root, "media");
export const DATA = path.join(root, "data");

const cache = new Map<string, { m: number; v: unknown }>();
function readJson<T>(file: string): T | null {
  try {
    const m = fs.statSync(file).mtimeMs, c = cache.get(file);
    if (c?.m === m) return c.v as T;
    const v = JSON.parse(fs.readFileSync(file, "utf8")) as T; cache.set(file, { m, v }); return v;
  } catch { return null; }
}
export const getRelease = () => readJson<Release>(path.join(MEDIA, "release/release.json"));
export const getTimeline = () => readJson<Timeline>(path.join(MEDIA, "release/timeline.json"));

export const rehearsal = () => process.env.REHEARSAL === "1";
export function premiereAt(): number | null {
  const v = process.env.PREMIERE_AT?.trim(); if (!v) return null;
  const t = Date.parse(v); if (Number.isNaN(t)) throw new Error("PREMIERE_AT არასწორი თარიღია"); return t;
}
/** ხანგრძლივობა მიქსიდან მოდის; სანამ მიქსი არ არის, სავარაუდო 40 წუთი გამოიყენება */
export function getShow(): Show & { ready: boolean } {
  const r = getRelease();
  return { premiereAt: premiereAt(), durationMs: r?.durationMs ?? 40 * 60_000, ready: !!r && (!!r.approved || rehearsal()) };
}
export const currentPhase = () => phaseAt(Date.now(), getShow());
export const publicUrl = () => (process.env.PUBLIC_URL || "http://localhost:3000").replace(/\/$/, "");

export function safeEqual(a: string, b: string) { const h = (s: string) => crypto.createHash("sha256").update(s).digest(); return crypto.timingSafeEqual(h(a), h(b)); }
const adminCookie = () => crypto.createHmac("sha256", process.env.ADMIN_TOKEN!).update("kulisebi").digest("hex");
export async function isAdmin() { if (!process.env.ADMIN_TOKEN) return false; const c = (await cookies()).get("k")?.value; return !!c && safeEqual(c, adminCookie()); }
export async function grantAdmin(token: string) {
  if (!process.env.ADMIN_TOKEN || !safeEqual(token, process.env.ADMIN_TOKEN)) return false;
  (await cookies()).set("k", adminCookie(), { httpOnly: true, sameSite: "strict", secure: publicUrl().startsWith("https"), maxAge: 7 * 86400, path: "/" }); return true;
}

/** ანონიმური მსმენელის ნიშანი. პერსონალურ მონაცემს არ შეიცავს */
export async function listenerId() {
  const jar = await cookies(); let id = jar.get("l")?.value;
  if (!id || !/^[a-f0-9]{24}$/.test(id)) { id = crypto.randomBytes(12).toString("hex"); jar.set("l", id, { httpOnly: true, sameSite: "lax", secure: publicUrl().startsWith("https"), maxAge: 180 * 86400, path: "/" }); }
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

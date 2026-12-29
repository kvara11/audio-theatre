import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto";
import type { CharacterId, LineItem, Part, Scene, Script } from "./types.ts";
export const ROOT = path.resolve(import.meta.dirname, ".."), P = (...x: string[]) => path.join(ROOT, ...x);
export const loadScript = (): Script => JSON.parse(fs.readFileSync(P("script.json"), "utf8"));
export type SayPart = Extract<Part, { say: string }>;
export interface SayRef { part: SayPart; line: LineItem; scene: Scene; prev?: string; next?: string }
export function says(script = loadScript()): SayRef[] {
  const out: SayRef[] = []; for (const scene of script.scenes) for (const line of scene.items) if (line.type === "line") for (const part of line.parts) if ("say" in part) out.push({ part, line, scene });
  out.forEach((r, i) => { r.prev = out[i - 1]?.part.say; r.next = out[i + 1]?.part.say; }); return out;
}
export interface CastEntry { name: string; description: string; casting: "ai" | "human"; actor?: string; consent?: string; provider?: string; voices: Record<string, Record<string, unknown>> }
export const loadCast = (): Record<CharacterId, CastEntry> => JSON.parse(fs.readFileSync(P("cast.json"), "utf8")).characters;
/** პროვაიდერისთვის წასაკითხი ტექსტი: ლექსიკონი და ტირეები. ეკრანის ტექსტს არ ეხება */
export function spoken(text: string, provider: string) {
  const lex = JSON.parse(fs.readFileSync(P("lexicon.json"), "utf8")).entries as { word: string; say?: string; provider?: string }[]; let t = text;
  for (const e of lex) if (e.say && (!e.provider || e.provider === provider)) t = t.replace(/^[ა-ჰ]+$/.test(e.word) ? new RegExp(`(?<![ა-ჰ])${e.word}(?![ა-ჰ])`, "g") : e.word, e.say); // eslint-disable-line
  return t.replaceAll(" - ", ", ").replace(/\s+/g, " ").trim();
}
export const hash = (s: string) => crypto.createHash("sha256").update(s).digest("hex").slice(0, 10);
/** დუბლი: ვინ, რით, როდის და რა პარამეტრებით ჩაწერა */
export interface Take { id: string; partId: string; who: CharacterId; kind: "ai" | "human"; provider: string; model: string; params: Record<string, unknown>; seed: number; text: string; spoken: string; textHash: string; createdAt: string; file: string; check?: { asr: string; cer: number; sec: number; expectSec: number; f0: number; ok: boolean; why: string[]; at: string }; human?: { verdict: "ok" | "bad"; note?: string } }
const file = P("takes/takes.jsonl");
export function loadTakes(): Take[] { if (!fs.existsSync(file)) return []; const m = new Map<string, Take>(); for (const l of fs.readFileSync(file, "utf8").split("\n")) if (l) { const t = JSON.parse(l) as Take; m.set(t.id, t); } return [...m.values()]; }
/** ჟურნალი მხოლოდ მატებაზე მუშაობს: ძველი დუბლი არასოდეს იკარგება */
export function saveTake(t: Take) { fs.mkdirSync(P("takes"), { recursive: true }); fs.appendFileSync(file, JSON.stringify(t) + "\n"); }
export const loadSelects = (): Record<string, string> => { try { return JSON.parse(fs.readFileSync(P("selects.json"), "utf8")); } catch { return {}; } };
/** რომელი დუბლი მიდის მიქსში: ხელით არჩეული → ადამიანის მოწონებული → ავტომატური შემოწმებით საუკეთესო */
export function pick(part: SayPart, takes: Take[], who: CastEntry, provider: string, selects = loadSelects()): Take | undefined {
  const c = takes.filter((t) => t.partId === part.id && t.textHash === hash(part.say) && t.human?.verdict !== "bad");
  const chosen = c.find((t) => t.id === selects[part.id]); if (chosen) return chosen;
  const pool = who.casting === "human" ? c.filter((t) => t.kind === "human") : c.filter((t) => t.kind === "ai" && t.provider === provider);
  const score = (t: Take) => (t.human?.verdict === "ok" ? -10 : 0) + (t.check ? (t.check.ok ? 0 : 1) + t.check.cer + Math.abs(Math.log(t.check.sec / t.check.expectSec)) * 0.4 : 0.5);
  return pool.sort((a, b) => score(a) - score(b))[0];
}

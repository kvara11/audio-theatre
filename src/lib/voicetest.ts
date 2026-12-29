import "server-only";
import fs from "node:fs";
import path from "node:path";
import { MEDIA, safeEqual } from "./server";
export interface VoiceTest { scene: string; title: string; about: string; versions: { id: string; label: string; file: string; kind: "ai" | "human" | "hybrid"; roles: string[] }[] }
export const QUESTIONS = ["natural", "emotion", "pronunciation", "keepGoing"] as const;
export const THRESHOLD = 4;
export function voiceTest(): VoiceTest | null { try { return JSON.parse(fs.readFileSync(path.join(MEDIA, "voice-test/manifest.json"), "utf8")); } catch { return null; } }
export const mayTest = (k: string | null | undefined) => !!k && !!process.env.VOICE_TEST_TOKEN && safeEqual(k, process.env.VOICE_TEST_TOKEN);
/** შემთხვევითი, მაგრამ ერთი მსმენელისთვის უცვლელი რიგი */
export function shuffled<T extends { id: string }>(xs: T[], seed: string) { const h = (s: string) => { let a = 2166136261; for (const c of s) a = Math.imul(a ^ c.charCodeAt(0), 16777619); a ^= a >>> 13; a = Math.imul(a, 0x5bd1e995); return (a ^ (a >>> 15)) >>> 0; }; return [...xs].sort((a, b) => h(seed + a.id) - h(seed + b.id)); }
/** AI იღებს როლს მხოლოდ მაშინ, თუ ოთხივე საშუალო ≥ 4 */
export const passes = (avg: Record<(typeof QUESTIONS)[number], number>) => QUESTIONS.every((q) => avg[q] >= THRESHOLD);

import crypto from "node:crypto";
import { DialogueLine, type Character, type Pace, type Play } from "../types";
import { direct } from "./EmotionDirector"; import type { VoiceCasting } from "./VoiceCasting";

/** script.json-ის ის ნაწილი, რომელიც რეპლიკებს ეხება. ეფექტები და ადგილი სივრცეში მიქსისაა */
interface Say { id: string; say: string; emotion?: string; delivery?: string; pace?: Pace; pauseBeforeMs?: number; pauseAfterMs?: number }
export interface ScriptInput { title: string; author: string; scenes: { id: string; title: string; items: ({ type: "line"; who: string; parts: (Say | { id: string; dir: string })[] } | { type: "direction" })[] }[] }
export interface Gaps { lineMs: number; spreadMs: number; partMs: number }
const chance = (id: string) => parseInt(crypto.createHash("sha256").update(id).digest("hex").slice(0, 6), 16) / 0xffffff;
/** სიჩუმე ორ რეპლიკას შორის: წინას pauseAfterMs → ამის pauseBeforeMs → ბუნებრივი. ID-დან გამოდის, ამიტომ ცოცხალია და მაინც განმეორებადი. იყენებს მიქსიც */
export const gapBefore = (p: { id: string; pauseBeforeMs?: number }, first: boolean, g: Gaps, prev?: { pauseAfterMs?: number } | null) => prev?.pauseAfterMs ?? p.pauseBeforeMs ?? (first ? g.lineMs + (chance(p.id) - 0.5) * 2 * g.spreadMs : g.partMs);

/** სცენარი + როლები → სპექტაკლი, სადაც ყოველ რეპლიკას სრული ჩანაწერი აქვს */
export function parseScript(script: ScriptInput, casting: VoiceCasting, gaps: Gaps): Play {
  const seen = new Set<string>(), characters: Record<string, Character> = {};
  const scenes = script.scenes.map((s) => {
    const lines: DialogueLine[] = []; let prev: { line: DialogueLine; part: Say } | null = null;
    for (const it of s.items) if (it.type === "line") { let first = true; for (const p of it.parts) {
      if (!("say" in p)) continue; if (seen.has(p.id)) throw new Error(`script.json: ID მეორდება: ${p.id}`); seen.add(p.id);
      const c = (characters[it.who] ??= casting.character(it.who)); if (prev) prev.line.pauseAfterMs = Math.round(gapBefore(p, first, gaps, prev.part));
      const r = DialogueLine.safeParse({ sceneId: s.id, lineId: p.id, characterId: it.who, text: p.say, ...direct(p), pauseAfterMs: p.pauseAfterMs ?? 0, ...c.voice }); if (!r.success) throw new Error(`script.json: ${p.id}: ${r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
      lines.push(r.data); prev = { line: r.data, part: p }; first = false;
    } }
    return { id: s.id, title: s.title, lines };
  });
  return { title: script.title, author: script.author, characters, scenes };
}

/**
 * ყოველი რეპლიკის სრული ჩანაწერი ერთ ფაილად: dialogue.json სცენარის გვერდით. ხელით არ იცვლება: წყარო script.json და cast.json-ია.
 *   npm run dialogue          PLAY=akhaltsli npm run dialogue
 */
import fs from "node:fs"; import { linesOf, parseScript, VoiceCasting, voiceProblems, type DialogueLine } from "../../src/audio/index.ts"; import { PROVIDERS } from "./providers/index.ts"; import { loadCast, loadScript, P } from "./store.ts";
export const loadPlay = (provider?: string) => { const cast = loadCast(); return parseScript(loadScript(), new VoiceCasting(provider ? Object.fromEntries(Object.entries(cast).map(([k, c]) => [k, { ...c, casting: "ai" as const, provider }])) : cast, Object.fromEntries(Object.values(PROVIDERS).map((p) => [p.id, p.model])), "zonos"), JSON.parse(fs.readFileSync(P("mix.json"), "utf8")).gaps); };
export const loadLines = (provider?: string): Map<string, DialogueLine> => new Map(linesOf(loadPlay(provider)).map((l) => [l.lineId, l]));
export const dialogueJson = (lines: DialogueLine[]) => `${JSON.stringify({ version: 1, lines }, null, 2)}\n`;
if (process.argv[1] === import.meta.filename) { const lines = [...loadLines().values()]; fs.writeFileSync(P("dialogue.json"), dialogueJson(lines)); console.log(`${P("dialogue.json")}: ${lines.length} რეპლიკა`); for (const p of voiceProblems(lines)) console.warn(`ყურადღება: ${p}`); }

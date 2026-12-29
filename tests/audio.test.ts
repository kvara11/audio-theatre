/** რეპლიკის ფორმატი: მყარია, ორივე სპექტაკლში სრულია და სცენართან ერთად იცვლება */
import fs from "node:fs"; import { afterEach, describe as group, expect, it, vi } from "vitest";
import { describe, DialogueLine, direct, linesOf, parseScript, VoiceCasting, voiceProblems, type ScriptInput } from "@/audio";
const example = { sceneId: "scene-01", lineId: "line-014", characterId: "george", text: "შენ მართლა ფიქრობ, რომ არაფერი მახსოვს?", emotion: "restrained_anger", delivery: "quiet_intense", pace: "slow", pauseAfterMs: 800, voiceId: "georgian_male_01", provider: "gemini", model: "gemini-3.8-flash-tts" } as const;
const casting = () => new VoiceCasting({ george: { name: "გიორგი", casting: "ai", provider: "gemini", voices: { gemini: { voice: "georgian_male_01" } } }, nino: { name: "ნინო", casting: "ai", provider: "gemini", voices: { gemini: { voice: "georgian_female_01" } } } }, { gemini: "gemini-3.8-flash-tts" }, "gemini"), gaps = { lineMs: 330, spreadMs: 170, partMs: 200 };
const script = (parts: object[]): ScriptInput => ({ title: "ტ", author: "ა", scenes: [{ id: "scene-01", title: "1", items: [{ type: "line", who: "george", parts: parts as never }, { type: "direction" }, { type: "line", who: "nino", parts: [{ id: "n1", say: "კი." }] }] }] });

group("რეპლიკის ფორმატი", () => {
  it("შეთანხმებული მაგალითი ზუსტად ასე გადის", () => { expect(DialogueLine.parse(example)).toEqual(example); expect(Object.keys(DialogueLine.shape)).toEqual(Object.keys(example)); });
  it("გამოტოვებული, ზედმეტი და არასწორი ველი არ გადის", () => { for (const k of Object.keys(example)) { const x: Record<string, unknown> = { ...example }; delete x[k]; expect(DialogueLine.safeParse(x).success, k).toBe(false); } for (const x of [{ speed: 1 }, { pace: "very_slow" }, { pauseAfterMs: -1 }, { pauseAfterMs: 0.5 }, { text: "" }]) expect(DialogueLine.safeParse({ ...example, ...x }).success, JSON.stringify(x)).toBe(false); });
  it("სცენარიდან იგივე ჩანაწერი გამოდის", () => { const l = linesOf(parseScript(script([{ id: "line-014", say: example.text, emotion: "restrained_anger", delivery: "quiet_intense", pace: "slow", pauseAfterMs: 800 }]), casting(), gaps)); expect(l[0]).toEqual(example); expect(l[1]).toMatchObject({ characterId: "nino", emotion: "natural", delivery: "natural", pace: "normal", pauseAfterMs: 0 }); });
  it("ID არ მეორდება და უცნობი პერსონაჟი არ გადის", () => { expect(() => parseScript(script([{ id: "n1", say: "ა" }]), casting(), gaps)).toThrow(/n1/); expect(() => casting().character("toString")).toThrow(/toString/); });
  it("pauseAfterMs მომდევნოს pauseBeforeMs-ს სჯობნის, უმითითებოდ კი მომდევნოსი მოქმედებს", () => { const at = (a: object, b: object) => linesOf(parseScript(script([{ id: "a", say: "ა", ...a }, { id: "b", say: "ბ", ...b }]), casting(), gaps))[0].pauseAfterMs; expect(at({ pauseAfterMs: 800 }, { pauseBeforeMs: 100 })).toBe(800); expect(at({}, { pauseBeforeMs: 100 })).toBe(100); expect(at({}, {})).toBe(200); expect(at({ pauseAfterMs: 0 }, {})).toBe(0); });
  it("ხმის მოდელს მოკლე, გამეორების გარეშე მითითება მისდის", () => { expect(describe(direct(example))).toBe("restrained anger, quiet intense, slow"); expect(describe(direct({ emotion: "whispering, afraid" }))).toBe("whispering, afraid"); expect(describe(direct({ emotion: "weary", pace: "fast" }))).toBe("weary, hurried"); });
  it("ხმის აღრევა ჩანს", () => { expect(voiceProblems([example])).toEqual([]); expect(voiceProblems([example, { ...example, voiceId: "x" }])).toHaveLength(1); expect(voiceProblems([example, { ...example, characterId: "nino" }])).toHaveLength(1); });
});

afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });
const load = async (play: string) => { vi.resetModules(); vi.stubEnv("PLAY", play); return { d: await import("../production/src/dialogue"), s: await import("../production/src/store") }; };
group.each([["დარისპანი", ""], ["ახალწლის ღამეს", "akhaltsli"]])("%s", (_, play) => {
  it("dialogue.json სცენარს ემთხვევა", async () => { const { d, s } = await load(play), lines = [...d.loadLines().values()]; expect(lines).toHaveLength(s.says().length); expect(voiceProblems(lines)).toEqual([]); expect(fs.readFileSync(s.P("dialogue.json"), "utf8") === d.dialogueJson(lines), `დაძველდა. გაუშვი: ${play && `PLAY=${play} `}npm run dialogue`).toBe(true); });
});
it("მითითების შეცვლა მხოლოდ იმ რეპლიკის დუბლს აძველებს, ძველი კი ადგილს ინარჩუნებს", async () => {
  const { s } = await load("akhaltsli"), part = { id: "line-014", say: example.text }, who = { name: "", description: "", casting: "ai" as const, voices: {} };
  const take = (id: string, line: DialogueLine, cer = 0) => ({ id, partId: part.id, who: "george" as never, kind: "ai" as const, provider: "gemini", model: "", params: {}, seed: 1, text: part.say, spoken: part.say, textHash: s.hash(part.say), createdAt: "", file: "", line, check: { asr: "", cer, sec: 1, expectSec: 1, f0: 0, ok: cer < 0.25, why: [], at: "" } });
  const old = take("old", example), sad: DialogueLine = { ...example, emotion: "sad" }, fresh = take("new", sad, 0.5);
  expect(s.upToDate(old, example)).toBe(true); expect(s.upToDate(old, { ...example, pauseAfterMs: 1 })).toBe(true); for (const x of [{ emotion: "sad" }, { delivery: "x" }, { pace: "fast" as const }, { voiceId: "x" }]) expect(s.upToDate(old, { ...example, ...x })).toBe(false);
  expect(s.pick(part, [old], who, "gemini", {}, sad)?.id).toBe("old"); expect(s.pick(part, [old, fresh], who, "gemini", {}, sad)?.id).toBe("new"); expect(s.pick(part, [old, fresh], who, "gemini", { "line-014": "old" }, sad)?.id).toBe("old");
});

/**
 * სარეკლამო მასალა სპექტაკლის მიქსიდან: 2 თრეილერი (ვერტიკალური და ჰორიზონტალური), 7 ბარათი ხმით, პოსტერი.
 *   npx tsx marketing/build.ts                         ყველაფერი → marketing/out
 *   npx tsx marketing/build.ts --only trailer|card|poster
 * თარიღი PREMIERE_AT-იდან მოდის. არაფერი ქვეყნდება.
 */
import fs from "node:fs"; import path from "node:path"; import { spawnSync } from "node:child_process"; import { parseArgs } from "node:util"; import type { Cue } from "../src/lib/release.ts"; import { decode, ff, SR, writeWav } from "../production/src/wav.ts";
const root = path.resolve(import.meta.dirname, ".."), V = path.join(root, "marketing/video"), O = path.join(root, "marketing/out"), PUB = path.join(V, "public"), src = path.join(root, "production/build/full"); fs.mkdirSync(O, { recursive: true }); try { process.loadEnvFile(path.join(root, ".env")); } catch {}
const { values: a } = parseArgs({ options: { only: { type: "string" }, date: { type: "string" }, url: { type: "string" } } }), mix = JSON.parse(fs.readFileSync(path.join(src, "mix.json"), "utf8")) as { cues: Cue[]; marks: { name: string; at: number }[]; voices: { character: string; kind: string; credit: string }[] }, ka = JSON.parse(fs.readFileSync(path.join(root, "src/messages/ka.json"), "utf8"));
const date = a.date ?? "თარიღი მალე", [L, R] = decode(path.join(src, "stereo.wav"), 2), theme = decode(path.join(root, "production/sfx/theme_slow.wav"))[0], cue = (id: string) => { const c = mix.cues.find((x) => x.id === id); if (!c) throw new Error(`${id} მიქსში არ არის`); return c; };
const remotion = (args: string[]) => { const r = spawnSync("npx", ["remotion", ...args, "--log=error"], { cwd: V, stdio: "inherit" }); if (r.status) throw new Error("remotion"); };
const props = (n: string, p: unknown) => { const f = path.join(V, `out/${n}.json`); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(p)); return f; };
/** ნაწყვეტი: მთელი რეპლიკა ან მხოლოდ ის წინადადებები, რომლებიც `has`-ს შეიცავს */
type Clip = { id: string; has?: string; gap: number } | { mark: string; gap: number; hold: number };
function trailer(name: string, clips: Clip[], silence: number, end: number) {
  const out: { who: string; text: string; start: number; end: number; az: number; dist: number }[] = [], parts: { from: number; to: number; at: number }[] = []; let t = 0.5, breakAt: number | null = null;
  for (const c of clips) { t += c.gap; if ("mark" in c) { const k = mix.marks.find((m) => m.name === c.mark)!; parts.push({ from: k.at - 0.05, to: k.at + c.hold, at: t }); breakAt = t + 0.05; t += c.hold; continue; } const q = cue(c.id), g = c.has ? (q.segs ?? []).filter((s) => s.t.includes(c.has!)) : [], s = g[0]?.s ?? q.start, e = g.at(-1)?.e ?? q.end; if (c.has && !g.length) throw new Error(`${c.id}: „${c.has}“ ვერ ვიპოვე`); parts.push({ from: s - 0.06, to: e + 0.3, at: t }); out.push({ who: q.who, text: g.length ? g.map((x) => x.t).join(" ") : q.text, start: t + 0.06, end: t + 0.06 + e - s, az: q.az, dist: q.dist }); t += e - s + 0.1; }
  const titleAt = t + silence, dur = titleAt + end, n = Math.ceil(dur * SR), x = [new Float32Array(n), new Float32Array(n)], fi = SR * 0.04, fo = SR * 0.24;
  for (const p of parts) { const i0 = Math.round(p.from * SR), m = Math.round((p.to - p.from) * SR), o = Math.round(p.at * SR); for (let i = 0; i < m && o + i < n; i++) { const g = Math.min(1, i / fi, (m - i) / fo); x[0][o + i] += (L[i0 + i] ?? 0) * g; x[1][o + i] += (R[i0 + i] ?? 0) * g; } }
  const o = Math.round((titleAt - 0.15) * SR); for (let i = 0; i < theme.length && o + i < n; i++) { const g = 0.4 * Math.min(1, (n - o - i) / (SR * 1.5)); x[0][o + i] += theme[i] * g; x[1][o + i] += theme[i] * g; }
  writeWav(path.join(PUB, "raw.wav"), x); ff(["-i", path.join(PUB, "raw.wav"), "-af", "loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000", path.join(PUB, `${name}.wav`)]); fs.rmSync(path.join(PUB, "raw.wav")); console.log(`${name}: ${dur.toFixed(1)} წმ`);
  const f = props(name, { audio: `${name}.wav`, lines: out, breakAt, titleAt, duration: dur, date }); for (const v of ["vertical", "horizontal"]) remotion(["render", `trailer-${v}`, path.join(O, `${name}-${v}.mp4`), `--props=${f}`, "--codec=h264", "--crf=20"]);
}
const want = (k: string) => !a.only || a.only === k;
if (want("trailer")) {
  trailer("trailer-30", [{ id: "L270.1", gap: 0 }, { id: "L271.1", gap: 0.25 }, { id: "L272.2", has: "გათხოვება", gap: 0.35 }, { id: "L279.1", gap: 0.3 }, { id: "L282.1", gap: 0.5 }], 1.3, 7);
  trailer("trailer-60", [{ id: "L004.1", gap: 0 }, { id: "L199.1", gap: 0.3 }, { id: "L126.1", gap: 0.4 }, { id: "L127.1", gap: 0.2 }, { mark: "cup-break", gap: 0.4, hold: 1.8 }, { id: "L239.1", has: "ოთხი", gap: 0.2 }, { id: "L260.1", gap: 0.4 }, { id: "L282.1", gap: 0.6 }], 1.4, 7.5);
  ff(["-i", path.join(PUB, "trailer-30.wav"), "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", path.join(root, "public/sound/trailer.m4a")]);
}
/* ბარათები: 10–15 წამი; ვინც ცოტას ლაპარაკობს, მასთან პაუზაც თამაშობს */
const CARDS: Record<string, string[]> = { marta: ["L197.2"], pelagia: ["L022.1"], natalia: ["L262.1"], darispan: ["L040.1"], karozhna: ["L273.1", "L279.1", "L282.1"], onisime: ["L114.1"], osiko: ["L126.1", "L200.1", "L247.1"] };
if (want("card")) for (const [who, ids] of Object.entries(CARDS)) {
  const cs = ids.map(cue), pad = 0.5, gap = 0.9, dur = pad + cs.reduce((s, c) => s + c.end - c.start, 0) + gap * (cs.length - 1) + 1.4, n = Math.ceil(dur * SR), x = [new Float32Array(n), new Float32Array(n)]; let t = pad;
  for (const c of cs) { const i0 = Math.round((c.start - 0.08) * SR), m = Math.round((c.end - c.start + 0.4) * SR), o = Math.round((t - 0.08) * SR); for (let i = 0; i < m && o + i < n; i++) { const g = Math.min(1, i / 1500, (m - i) / 9000); x[0][o + i] += (L[i0 + i] ?? 0) * g; x[1][o + i] += (R[i0 + i] ?? 0) * g; } t += c.end - c.start + gap; }
  const f = path.join(PUB, `card-${who}.wav`); writeWav(f + ".raw.wav", x); ff(["-i", f + ".raw.wav", "-af", "loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000", f]); fs.rmSync(f + ".raw.wav"); const y = decode(f)[0], w = SR / 25, levels = Array.from({ length: Math.floor(y.length / w) }, (_, i) => { let s = 0; for (let k = 0; k < w; k++) s += y[i * w + k] ** 2; return +Math.min(1, Math.sqrt(s / w) * 5).toFixed(3); });
  const v = mix.voices.find((q) => q.character === who)!, p = props(`card-${who}`, { who, about: ka.cast[who].about, text: cs.map((c) => c.text).join("\n"), voice: v.kind === "ai" ? "ხმა: ხელოვნური ინტელექტი" : `ხმა: ${v.credit}`, audio: `card-${who}.wav`, levels, duration: dur });
  remotion(["render", "card", path.join(O, `card-${who}.mp4`), `--props=${p}`, "--codec=h264", "--crf=20"]); remotion(["still", "card", path.join(O, `card-${who}.png`), `--props=${p}`, "--frame=40"]); console.log(`ბარათი ${who}: ${dur.toFixed(1)} წმ`);
}
if (want("poster")) { const p = props("poster", { date, url: a.url ?? "" }); remotion(["still", "poster", path.join(O, "poster.png"), `--props=${p}`]); remotion(["still", "poster", path.join(O, "poster-print.png"), `--props=${p}`, "--scale=2"]); console.log("პოსტერი მზადაა"); }

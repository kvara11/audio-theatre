/**
 * დიალოგი ერთ მოთხოვნაში: Gemini-ს უფასო რეჟიმს დღეში 10 მოთხოვნა აქვს, და ერთად წაკითხული რეპლიკები ერთმანეთს უკეთ პასუხობს.
 * ერთ მოთხოვნაში მაქსიმუმ 2 ხმაა (plays/<PLAY>/batches.json). მიღებულ ხმას local-tts/align.py რეპლიკებად ჭრის.
 *   PLAY=akhaltsli npm run batch                              → მხოლოდ ფასი და გეგმა
 *   PLAY=akhaltsli npm run batch -- --approve-usd 0.1 [--only door,owl] [--lite]
 *   PLAY=akhaltsli npm run batch -- --cut                     → უკვე მიღებულის ხელახლა დაჭრა, მოთხოვნის გარეშე
 */
import fs from "node:fs"; import path from "node:path"; import { spawnSync } from "node:child_process"; import { parseArgs } from "node:util";
import { PROVIDERS } from "./providers/index.ts"; import { describe } from "../../src/audio/index.ts"; import { loadLines } from "./dialogue.ts"; import { hash, loadCast, P, saveTake, says, spoken, type SayRef } from "./store.ts"; import { decode, SR, writeWav } from "./wav.ts";
try { process.loadEnvFile(path.resolve(import.meta.dirname, "../../.env")); } catch {}
const gemini = PROVIDERS.gemini;
const { values: a } = parseArgs({ options: { only: { type: "string" }, lite: { type: "boolean" }, cut: { type: "boolean" }, "approve-usd": { type: "string" } } });
const model = a.lite ? "gemini-3.8-flash-lite-tts" : gemini.model, provider = a.lite ? "gemini-lite" : "gemini", cast = loadCast(), lines = loadLines("gemini"), all = says(), dir = P("takes/batch"); fs.mkdirSync(dir, { recursive: true });
const num = (r: SayRef) => Number(r.line.id.slice(1));
function match(r: SayRef, q: string) { const [h, w] = q.split(":"); if (!w) { const [x, y] = h.split("-").map((s) => Number(s.slice(1))); return num(r) >= x && num(r) <= (y ?? x); } if (w === "*") return r.line.who === h; return r.scene.id === h && w.split(",").includes(r.line.who); }
const plan = (JSON.parse(fs.readFileSync(P("batches.json"), "utf8")) as { name: string; parts: string[] }[]).map((b) => ({ ...b, rows: all.filter((r) => b.parts.some((q) => match(r, q))) }));
{ // ყოველი რეპლიკა ზუსტად ერთ ჯგუფშია
  const n = new Map<string, number>(); for (const b of plan) for (const r of b.rows) n.set(r.part.id, (n.get(r.part.id) ?? 0) + 1); const bad = all.filter((r) => n.get(r.part.id) !== 1).map((r) => `${r.part.id}(${r.line.who}):${n.get(r.part.id) ?? 0}`); if (bad.length) throw new Error(`ჯგუფებში ერთხელ არ არის: ${bad.join(", ")}`);
  for (const b of plan) if (new Set(b.rows.map((r) => r.line.who)).size > 2) throw new Error(`${b.name}: ორზე მეტი ხმაა`); }
const todo = plan.filter((b) => !a.only || a.only.split(",").includes(b.name)), chars = todo.reduce((s, b) => s + b.rows.reduce((q, r) => q + r.part.say.length, 0), 0), usd = gemini.estimateUsd(chars);
for (const b of todo) console.log(`${b.name}: ${b.rows.length} რეპლიკა, ${[...new Set(b.rows.map((r) => cast[r.line.who].name))].join(" + ")}`);
if (!a.cut) { console.log(`${model}: ${todo.length} მოთხოვნა, ${chars} ნიშანი. უფასო გასაღებით $0, ფასიანით ~$${usd.toFixed(2)}`); if (!(Number(a["approve-usd"]) >= usd)) { console.log(`არ დაწყებულა. თანხმობისთვის: --approve-usd ${Math.ceil(usd * 100) / 100}`); process.exit(0); } }

for (const b of todo) {
  const who = [...new Set(b.rows.map((r) => r.line.who))], voice = (w: string) => (cast[w as keyof typeof cast].voices.gemini as { voice: string }).voice, have = fs.readdirSync(dir).filter((f) => f.startsWith(`${b.name}-${provider}-`) && f.endsWith(".wav")).sort(); let file: string;
  if (a.cut) { if (!have.length) continue; file = have.at(-1)!; }
  else {
    file = `${b.name}-${provider}-${String(have.length + 1).padStart(2, "0")}.wav`;
    const content = b.rows.map((r) => ({ type: "text", text: `${r.part.vocal ? r.part.vocal + " " : ""}${spoken(r.part.say, "gemini")}`, annotations: [{ type: "speech_metadata", ...(who.length > 1 ? { speaker: r.line.who } : {}), style: describe(lines.get(r.part.id)!) }] }));
    const body = { model, input: [{ type: "user_input", content }], response_format: { type: "audio" }, generation_config: { speech_config: who.length > 1 ? { speakers: who.map((w) => ({ speaker: w, voice: voice(w) })) } : [{ voice: voice(who[0]) }] } };
    let ok = false; for (let i = 0; i < 6 && !ok; i++) {
      const res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", { method: "POST", headers: { "x-goog-api-key": process.env.GEMINI_API_KEY!, "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(280_000) });
      if (res.ok) { const j = (await res.json()) as { steps?: { type: string; content?: { type: string; data?: string }[] }[] }, data = j.steps?.filter((s) => s.type === "model_output").flatMap((s) => s.content ?? []).filter((c) => c.type === "audio").map((c) => c.data).filter(Boolean) ?? []; if (!data.length) throw new Error("პასუხში აუდიო არ არის"); fs.writeFileSync(path.join(dir, file), Buffer.from(data.at(-1)!, "base64")); ok = true; break; }
      const e = (await res.text()).slice(0, 300), w = e.match(/retry in ([\d.]+)s/); if ((res.status === 429 && w && !/per day/.test(e)) || res.status >= 500) { await new Promise((f) => setTimeout(f, (Number(w?.[1] ?? 8) + 1) * 1000)); continue; } throw new Error(`Gemini ${res.status}: ${e}`);
    } if (!ok) throw new Error("ვერ მივიღე პასუხი");
  }
  const src = path.join(dir, file), r = spawnSync(path.join(P("local-tts"), ".venv/bin/python"), ["align.py"], { cwd: P("local-tts"), input: JSON.stringify({ file: src, texts: b.rows.map((x) => x.part.say) }), encoding: "utf8", maxBuffer: 1 << 26 });
  if (r.status) throw new Error(`align: ${r.stderr.slice(-600)}`); const cuts = JSON.parse(r.stdout.trim().split("\n").at(-1)!) as { from: number; to: number; score: number }[], x = decode(src)[0];
  for (const [i, c] of cuts.entries()) { const { part, line } = b.rows[i], n = file.match(/(\d+)\.wav$/)![1], id = `${part.id}-${provider}-${n}-${hash(part.say).slice(0, 4)}`, rel = `takes/${line.id}/${id}.wav`; fs.mkdirSync(path.dirname(P(rel)), { recursive: true }); writeWav(P(rel), [x.slice(Math.round(c.from * SR), Math.round(c.to * SR))]);
    saveTake({ id, partId: part.id, who: line.who, kind: "ai", provider, model, params: { batch: file, voice: voice(line.who), style: describe(lines.get(part.id)!), vocal: part.vocal, align: c.score }, seed: 0, text: part.say, spoken: part.say, textHash: hash(part.say), createdAt: new Date().toISOString(), file: rel, line: { ...lines.get(part.id)!, provider, model } }); }
  console.log(`${file}: ${(x.length / SR).toFixed(1)} წმ → ${cuts.length} რეპლიკა; ყველაზე სუსტი დამთხვევა ${Math.min(...cuts.map((c) => c.score)).toFixed(2)} (${b.rows[cuts.reduce((m, c, i) => (c.score < cuts[m].score ? i : m), 0)].part.id})`);
}

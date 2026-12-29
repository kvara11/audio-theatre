/**
 * დუბლების გენერაცია. ერთი რეპლიკის შეცვლა მხოლოდ იმ რეპლიკას აგენერირებს თავიდან (textHash).
 *   npm run voices -- --scene s16,s17 --takes 3
 *   npm run voices -- --provider elevenlabs --scene s16,s17 --takes 3            → მხოლოდ ფასს აჩვენებს
 *   npm run voices -- --provider elevenlabs --scene s16,s17 --takes 3 --approve-usd 1
 *   --only L272.2   ერთი ნაწილი;  --retry   მხოლოდ საეჭვოები ახალი დუბლით
 */
import fs from "node:fs"; import path from "node:path"; import { parseArgs } from "node:util";
import { PROVIDERS } from "./providers/index.ts"; import { hash, loadCast, loadTakes, P, pick, saveTake, says, spoken } from "./store.ts";
try { process.loadEnvFile(path.resolve(P(".."), ".env")); } catch {}
const { values: a } = parseArgs({ options: { provider: { type: "string", default: "zonos" }, scene: { type: "string" }, only: { type: "string" }, who: { type: "string" }, takes: { type: "string", default: "1" }, "approve-usd": { type: "string" }, retry: { type: "boolean" }, workers: { type: "string", default: "1" }, shard: { type: "string" } } });
const prov = PROVIDERS[a.provider!]; if (!prov) throw new Error(`პროვაიდერი არ არსებობს: ${a.provider}`);
const cast = loadCast(), takes = loadTakes(), N = Number(a.takes), [si, sn] = (a.shard ?? "0/1").split("/").map(Number);
const jobs = says().filter((r) => (!a.scene || a.scene.split(",").includes(r.scene.id)) && (!a.only || a.only.split(",").includes(r.part.id)) && (!a.who || a.who.split(",").includes(r.line.who)) && (cast[r.line.who].casting === "ai" || a.only || a.scene)).flatMap((r) => {
  const have = takes.filter((t) => t.partId === r.part.id && t.provider === prov.id && t.textHash === hash(r.part.say)); const best = pick(r.part, takes, { ...cast[r.line.who], casting: "ai" }, prov.id);
  const need = a.retry ? (best?.check && !best.check.ok ? N : 0) : Math.max(0, N - have.length); return Array.from({ length: need }, (_, i) => ({ r, n: have.length + i + 1 }));
}).filter((_, i) => i % sn === si);
const chars = jobs.reduce((s, j) => s + j.r.part.say.length, 0), usd = prov.estimateUsd(chars);
console.log(`${prov.id} (${prov.model}): ${jobs.length} დუბლი, ${chars} ნიშანი, სავარაუდო ფასი $${usd.toFixed(2)}`);
if (usd > 0 && !(Number(a["approve-usd"]) >= usd)) { console.log(`ფასიანი გენერაცია არ დაწყებულა. თანხმობისთვის: --approve-usd ${Math.ceil(usd * 100) / 100}`); process.exit(0); }
const no = prov.ready(); if (no) { console.error(no); process.exit(1); }
let done = 0, bad = 0; const t0 = Date.now(), q = [...jobs];
await Promise.all(Array.from({ length: Number(a.workers) }, async () => { for (let j; (j = q.shift()); ) {
  const { part, line } = j.r, seed = 1000 + j.n * 7919 + parseInt(hash(part.id), 16) % 100000, id = `${part.id}-${prov.id}-${String(j.n).padStart(2, "0")}-${hash(part.say).slice(0, 4)}`, rel = `takes/${line.id}/${id}.wav`, out = P(rel); fs.mkdirSync(path.dirname(out), { recursive: true });
  const say = spoken(part.say, prov.id), voice = cast[line.who].voices[prov.id] ?? {};
  try { const params = await prov.generate({ partId: part.id, who: line.who, text: say, emotion: part.emotion ?? "natural", aside: !!part.aside, prev: j.r.prev, next: j.r.next, voice, seed, out });
    saveTake({ id, partId: part.id, who: line.who, kind: "ai", provider: prov.id, model: prov.model, params, seed, text: part.say, spoken: say, textHash: hash(part.say), createdAt: new Date().toISOString(), file: rel }); }
  catch (e) { bad++; console.error(`${id}: ${(e as Error).message}`); }
  if (++done % 10 === 0 || done === jobs.length) console.log(`${done}/${jobs.length} (${Math.round((Date.now() - t0) / 1000)} წმ)`);
} }));
prov.close?.(); if (bad) { console.error(`${bad} ვერ შეიქმნა`); process.exitCode = 1; }

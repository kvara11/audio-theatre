/**
 * ხმის გამოცდა: ერთი და იგივე სცენა ყველა პროვაიდერით, ბრმა მოსასმენი გვერდისთვის (/testi?k=…).
 * მონაწილეობს ყველა, ვისაც სცენის ყველა რეპლიკა აქვს. გაშვება: npm run voice-test [-- --scene s16,s17]
 */
import fs from "node:fs"; import path from "node:path"; import { spawnSync } from "node:child_process"; import { parseArgs } from "node:util"; import type { VoiceTest } from "../../src/lib/voicetest.ts";
import { PROVIDERS } from "./providers/index.ts"; import { hash, loadCast, loadTakes, P, says } from "./store.ts"; import { ff } from "./wav.ts";
const { values: a } = parseArgs({ options: { scene: { type: "string", default: "s16,s17" } } }), scenes = a.scene!.split(","), parts = says().filter((r) => scenes.includes(r.scene.id)), takes = loadTakes(), cast = loadCast(), dir = P("../media/voice-test");
const about = [...new Set(parts.map((r) => cast[r.line.who].name))].join(", ") + ". ყაბალახის ძებნა, ჩხუბი და პაუზა. მუსიკისა და ეფექტების გარეშე.", versions: VoiceTest["versions"] = [];
fs.mkdirSync(dir, { recursive: true });
for (const p of Object.values(PROVIDERS)) {
  const n = parts.map((r) => takes.filter((t) => t.partId === r.part.id && t.provider === p.id && t.textHash === hash(r.part.say)).length), min = Math.min(...n); if (!min) { console.log(`${p.id}: გამოტოვებულია, დუბლი აკლია ${n.filter((x) => !x).length} ნაწილს`); continue; } if (min < 3) console.log(`${p.id}: ზოგ რეპლიკას მხოლოდ ${min} დუბლი აქვს, წესია 3`);
  const name = `vt-${p.id}`, r = spawnSync("npx", ["tsx", P("src/mix.ts"), "--bare", "--scene", a.scene!, "--provider", p.id, "--name", name], { stdio: "inherit" }); if (r.status) throw new Error(`მიქსი ვერ შედგა: ${p.id}`);
  // ფაილის სახელი პროვაიდერს არ ამხელს
  const id = hash(`${p.id}:${p.model}`).slice(0, 6), file = `${id}.m4a`; ff(["-i", P("build", name, "stereo.wav"), "-map_metadata", "-1", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", path.join(dir, file)]); versions.push({ id, label: `${p.id} · ${p.model}`, file, kind: "ai", roles: [...new Set(parts.map((x) => x.line.who))] });
}
if (!versions.length) { console.error("არცერთ პროვაიდერს სცენა ბოლომდე არ აქვს"); process.exit(1); }
const m: VoiceTest = { scene: a.scene!, title: "დარისპანი და კაროჟნა ყაბალახს ეძებენ", about, versions }; fs.writeFileSync(path.join(dir, "manifest.json"), JSON.stringify(m, null, 1)); console.log(`გვერდი მზადაა: ${versions.length} ვერსია. ბმული: /testi?k=VOICE_TEST_TOKEN`);

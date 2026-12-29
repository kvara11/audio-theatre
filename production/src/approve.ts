/**
 * რეჟისორის ხელმოწერა კონკრეტულ მიქსზე. ახალი მიქსი თანხმობას აუქმებს.
 *   npm run approve -- "სახელი გვარი"
 * თუ მთავარ როლში AI-ა, ბრმა ტესტი ჩაბარებული უნდა იყოს (ოთხივე საშუალო ≥ 4). შეგნებული გამონაკლისი: --despite-test "მიზეზი", ის ფაილში რჩება.
 */
import fs from "node:fs"; import { parseArgs } from "node:util"; import Database from "better-sqlite3"; import type { VoiceTest } from "../../src/lib/voicetest.ts"; import { loadCast, P } from "./store.ts";
const { values: a, positionals } = parseArgs({ allowPositionals: true, options: { "despite-test": { type: "string" } } }), by = positionals.join(" ").trim(), f = P(`../media/plays/${process.env.PLAY || "darispani"}/release.json`); if (!by) { console.error('გამოყენება: npm run approve -- "სახელი გვარი"'); process.exit(1); }
const r = JSON.parse(fs.readFileSync(f, "utf8")) as { buildId: string; voices: { character: string; kind: string; credit: string }[]; approved: unknown }, cast = loadCast() as Record<string, { name: string; main?: boolean }>, leads = r.voices.filter((v) => v.kind === "ai" && cast[v.character]?.main);
const passed = () => {
  let vt: VoiceTest, db: Database.Database; try { vt = JSON.parse(fs.readFileSync(P("../media/voice-test/manifest.json"), "utf8")); db = new Database(process.env.DB_FILE ?? P("../data/theatre.db"), { readonly: true }); } catch { return () => false; }
  return (model: string) => vt.versions.some((v) => { if (!v.label.includes(model)) return false; const q = db.prepare("SELECT count(*) n, avg(natural_) a, avg(emotion) b, avg(pronunciation) c, avg(keep_going) d FROM ratings WHERE scene=? AND version=?").get(vt.scene, v.id) as Record<"n" | "a" | "b" | "c" | "d", number>; return q.n > 0 && [q.a, q.b, q.c, q.d].every((x) => x >= 4); });
};
const ok = passed(), fail = leads.filter((v) => !v.credit.split(", ").every(ok));
if (fail.length && !a["despite-test"]) { console.error(`ვერ დამტკიცდა. AI-ის ხმას ბრმა ტესტი არ ჩაუბარებია, მთავარი როლებია: ${fail.map((v) => cast[v.character].name).join(", ")}.\nჩაატარე ტესტი (/testi) ან ეს როლები მსახიობებს მიეცი. შეგნებული გამონაკლისი: --despite-test "მიზეზი"`); process.exit(1); }
r.approved = { by, at: new Date().toISOString(), ...(fail.length ? { despiteTest: a["despite-test"] } : {}) }; fs.writeFileSync(f, JSON.stringify(r, null, 1)); console.log(`${r.buildId} დაამტკიცა: ${by}`);

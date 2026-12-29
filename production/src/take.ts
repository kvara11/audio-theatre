/** დუბლის შეფასება ან მსახიობის ჩანაწერის დამატება.
 *  npm run take -- L272.2-zonos-01-ab12 ok|bad [შენიშვნა]
 *  npm run take -- import production/human/nino   → ფაილები სახელით L272.2.wav ან L272.2_3.wav */
import fs from "node:fs"; import path from "node:path"; import { ff } from "./wav.ts"; import { hash, loadCast, loadTakes, P, saveTake, says } from "./store.ts";
const [cmd, ...rest] = process.argv.slice(2);
if (cmd === "import") {
  const dir = path.resolve(P(".."), rest[0]), cast = loadCast(), refs = new Map(says().map((r) => [r.part.id, r])); let n = 0;
  for (const f of fs.readdirSync(dir)) { const m = f.match(/^(L\d{3}\.\d+)(?:_(\d+))?\.(wav|flac|aif|aiff|m4a|mp3)$/i), r = m && refs.get(m[1]); if (!m || !r) { console.log(`გამოვტოვე: ${f}`); continue; }
    const c = cast[r.line.who]; if (!c.consent || !fs.existsSync(path.resolve(P(".."), c.consent))) throw new Error(`${c.name}: cast.json-ში consent (წერილობითი თანხმობის ფაილი) აკლია. მის გარეშე ჩანაწერს არ ვიყენებთ.`);
    const id = `${m[1]}-human-${(m[2] ?? "1").padStart(2, "0")}-${hash(r.part.say).slice(0, 4)}`, rel = `takes/${r.line.id}/${id}.wav`; fs.mkdirSync(path.dirname(P(rel)), { recursive: true }); ff(["-i", path.join(dir, f), "-ac", "1", "-ar", "48000", "-c:a", "pcm_f32le", P(rel)]);
    saveTake({ id, partId: m[1], who: r.line.who, kind: "human", provider: "human", model: c.actor ?? "მსახიობი", params: { source: f }, seed: 0, text: r.part.say, spoken: r.part.say, textHash: hash(r.part.say), createdAt: new Date().toISOString(), file: rel }); n++; }
  console.log(`დაემატა ${n} ჩანაწერი. შემდეგ: npm run verify`);
} else { const t = loadTakes().find((x) => x.id === cmd); if (!t || !["ok", "bad"].includes(rest[0])) { console.error("გამოყენება: take <დუბლის ID> ok|bad [შენიშვნა]"); process.exit(1); } t.human = { verdict: rest[0] as "ok" | "bad", note: rest.slice(1).join(" ") || undefined }; saveTake(t); console.log("შენახულია"); }

/** დუბლების ავტომატური შემოწმება: ხმა → ტექსტი → შედარება. საეჭვოები მოსასმენად მიდის: build/listen.html. გაშვება: npm run verify */
import { spawn } from "node:child_process"; import fs from "node:fs"; import path from "node:path"; import readline from "node:readline";
import { CHARS_PER_SEC } from "./providers/index.ts"; import { loadLines } from "./dialogue.ts"; import { loadCast, loadTakes, P, pick, saveTake, says, type Take } from "./store.ts";
/** შედარებისას მხოლოდ ასოები რჩება */
export const letters = (s: string) => s.replace(/[^ა-ჰ]/g, "");
export function cer(ref: string, hyp: string) { const a = letters(ref), b = letters(hyp); let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return a.length ? p[b.length] / a.length : 0; }
export function judge(text: string, asr: string, sec: number) {
  const c = cer(text, asr), expect = letters(text).length / CHARS_PER_SEC + 0.4, why: string[] = [], short = letters(text).length < 14;
  if (c > (short ? 0.6 : 0.25)) why.push(`სიტყვები არ ემთხვევა (${Math.round(c * 100)}%)`); if (sec < expect * 0.55) why.push("საეჭვოდ მოკლეა: ტექსტი შეიძლება აკლდეს"); if (sec > expect * 2.1 + 0.8) why.push("საეჭვოდ გრძელია: შეიძლება ზედმეტი ხმაა");
  return { asr, cer: +c.toFixed(3), sec, expectSec: +expect.toFixed(2), ok: !why.length, why };
}
if (process.argv[1] === import.meta.filename) {
  const dir = P("local-tts"), all = loadTakes(), todo = all.filter((t) => (!t.check || process.argv.includes("--all")) && fs.existsSync(P(t.file)));
  console.log(`შესამოწმებელია ${todo.length} დუბლი`);
  if (todo.length) await new Promise<void>((res, rej) => {
    const p = spawn(path.join(dir, ".venv/bin/python"), ["asr_worker.py"], { cwd: dir, stdio: ["pipe", "pipe", "ignore"] }), by = new Map(todo.map((t) => [t.id, t])); let n = 0;
    p.on("exit", (c) => (c ? rej(new Error(`asr ${c}`)) : res()));
    readline.createInterface({ input: p.stdout }).on("line", (l) => { let j; try { j = JSON.parse(l); } catch { return; } if (j.ready) { for (const t of todo) p.stdin.write(JSON.stringify({ id: t.id, file: P(t.file) }) + "\n"); p.stdin.end(); return; } const t = by.get(j.id); if (!t || j.error) return; t.check = { ...judge(t.text, j.text, j.sec), f0: j.f0, at: new Date().toISOString() }; saveTake(t); if (++n % 20 === 0) console.log(`${n}/${todo.length}`); });
  });
  report();
}
/** მოსასმენი გვერდი რეჟისორისთვის: მხოლოდ ის, რაც მიქსში წავიდოდა და მაინც საეჭვოა */
export function report() {
  const cast = loadCast(), lines = loadLines(), takes = loadTakes(), rows: string[] = []; let missing = 0, ok = 0, sum = 0, cnt = 0;
  for (const r of says()) { const c = cast[r.line.who], prov = c.provider ?? "zonos", t = pick(r.part, takes, c, prov, undefined, lines.get(r.part.id)); if (!t) { missing++; continue; } if (t.check) { sum += t.check.cer; cnt++; } if (!t.check || t.check.ok || t.human?.verdict === "ok") { ok++; continue; } rows.push(row(r.part.id, c.name, t, takes.filter((x) => x.partId === r.part.id && x.id !== t.id))); }
  function row(id: string, who: string, t: Take, alt: Take[]) { const a = (x: Take) => `<audio controls preload=none src="../${x.file}"></audio><code>${x.id}</code> ${x.check ? Math.round(x.check.cer * 100) + "%" : ""}`; return `<article><h2>${id} ${who}</h2><p>${t.text}</p><p><small>გაიგონა: ${t.check?.asr}</small></p><p><b>${t.check?.why.join("; ")}</b></p>${a(t)}${alt.map((x) => `<br>${a(x)}`).join("")}</article>`; }
  fs.mkdirSync(P("build"), { recursive: true });
  fs.writeFileSync(P("build/listen.html"), `<!doctype html><html lang="ka"><meta charset="utf-8"><title>მოსასმენი რეპლიკები</title><style>body{font:16px/1.5 sans-serif;max-width:50rem;margin:2rem auto;padding:0 1rem}article{border-top:1px solid #ccc;padding:1rem 0}h2{font-size:1rem}</style><h1>მოსასმენი რეპლიკები: ${rows.length}</h1><p>აარჩიე დუბლი: production/selects.json → { "ნაწილის ID": "დუბლის ID" }. მოწონებულის დადასტურება ან დაწუნება: npm run take -- ID ok | bad</p>${rows.join("")}</html>`);
  console.log(`კარგია ${ok}, მოსასმენია ${rows.length}, აკლია ${missing}; საშუალო ცდომილება ${((sum / Math.max(1, cnt)) * 100).toFixed(1)}%. იხ. production/build/listen.html`);
}

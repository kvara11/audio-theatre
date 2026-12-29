import { spawn, type ChildProcess } from "node:child_process";
import path from "node:path";
import readline from "node:readline";
import fs from "node:fs"; import type { TtsProvider } from "./index.ts"; import { decode, SR, writeWav } from "../wav.ts";
/** ლოკალური, უფასო, Apache-2.0. ერთი Python პროცესი ცოცხალია მთელი სესიის განმავლობაში */
const dir = path.resolve(import.meta.dirname, "../../local-tts");
let proc: ChildProcess | null = null; const wait = new Map<string, (r: { ok: boolean; error?: string; sec?: number }) => void>(); let up: Promise<void> | null = null;
function start() {
  return (up ??= new Promise<void>((res, rej) => {
    proc = spawn(path.join(dir, ".venv/bin/python"), ["zonos_worker.py"], { cwd: dir, stdio: ["pipe", "pipe", "ignore"], env: { ...process.env, HF_HUB_OFFLINE: "1" } });
    proc.on("exit", (c) => { rej(new Error(`zonos გაითიშა (${c})`)); for (const f of wait.values()) f({ ok: false, error: "worker exit" }); wait.clear(); up = null; });
    readline.createInterface({ input: proc.stdout! }).on("line", (l) => { let j; try { j = JSON.parse(l); } catch { return; } if (j.ready) res(); else { wait.get(j.id)?.(j); wait.delete(j.id); } });
  }));
}
export const zonos: TtsProvider = {
  id: "zonos", model: "Zyphra/ZONOS3-Mini", estimateUsd: () => 0, ready: () => null,
  async generate(r) {
    await start(); const v = r.voice as { blend: Record<string, number>; rate?: number; loudness?: number }, id = `${r.partId}:${r.seed}`;
    // ლოკალური მოდელი ემოციის ტექსტს ვერ კითხულობს: ემოციიდან მხოლოდ ტემპსა და სიმძლავრეს ვიღებთ
    const e = r.emotion, fast = /hurried|breathless|frantic|furious|rushing|panick|explod|lively|scrambling|shouting/.test(e) ? 1.14 : /weary|tired|heavy|quiet|sober|despair|flat|sigh|defeated|resigned|slow/.test(e) ? 0.88 : 1;
    const rate = v.rate ? +(v.rate * fast).toFixed(2) : undefined, loudness = r.aside ? -28 : /furious|shout|explod|loud|storming/.test(e) ? -17 : (v.loudness ?? -21);
    const run = async (text: string, k: number, out: string) => { const key = `${id}:${k}`, p = new Promise<{ ok: boolean; error?: string }>((f) => wait.set(key, f)); proc!.stdin!.write(JSON.stringify({ id: key, text, voice: v, rate, loudness, seed: r.seed + k, out }) + "\n"); const x = await p; if (!x.ok) throw new Error(`zonos: ${x.error}`); };
    const parts = chunks(r.text, Number(process.env.ZONOS_CHUNK) || 200); /* ჯიუტ რეპლიკას უფრო წვრილად: ZONOS_CHUNK=40 */ const n = r.text.replace(/[^ა-ჰ]/g, "").length; if (parts.length === 1) { await run(r.text, 0, r.out); if (n < 16) writeWav(r.out, [cutTail(decode(r.out)[0], n / 13.5 + 0.15)]); }
    else {
      // გრძელ მონოლოგში მოდელი იბნევა: წინადადებებად ვწერთ და ბუნებრივი პაუზით ვაერთებთ
      const all: Float32Array[] = []; for (const [k, t] of parts.entries()) { const f = `${r.out}.${k}.wav`; await run(t, k, f); const x = trim(decode(f)[0]); fs.rmSync(f); all.push(x, new Float32Array(Math.round(SR * (k === parts.length - 1 ? 0 : 0.22 + ((r.seed + k) % 5) * 0.05)))); }
      const y = new Float32Array(all.reduce((n, x) => n + x.length, 0)); let o = 0; for (const x of all) { y.set(x, o); o += x.length; } writeWav(r.out, [y]);
    }
    return { blend: v.blend, rate, loudness, ...(parts.length > 1 ? { chunks: parts.length } : {}) };
  },
  close() { proc?.stdin?.end(); },
};

/** წინადადებების ჯგუფები, თითო მაქსიმუმ ~200 ნიშანი */
export function chunks(text: string, max = 200) {
  if (text.length <= max * 1.3) return [text]; const out: string[] = [];
  for (const s of text.match(/[^.!?…]+[.!?…]*\s*/g) ?? [text]) { if (out.length && (out.at(-1)! + s).length <= max) out[out.length - 1] += s; else out.push(s); }
  if (out.length > 1 && out.at(-1)!.trim().length < 25) { const l = out.pop()!; out[out.length - 1] += l; } return out.map((s) => s.trim());
}
function trim(x: Float32Array) { const w = SR / 100, n = Math.floor(x.length / w); let pk = 0; const e = Array.from({ length: n }, (_, i) => { let s = 0; for (let k = 0; k < w; k++) s += x[i * w + k] ** 2; s = Math.sqrt(s / w); pk = Math.max(pk, s); return s; }); const a = Math.max(0, e.findIndex((v) => v > pk * 0.03) - 3), b = Math.min(n, e.findLastIndex((v) => v > pk * 0.03) + 9); const y = x.slice(a * w, b * w), f = SR * 0.006; for (let i = 0; i < f && i < y.length; i++) { y[i] *= i / f; y[y.length - 1 - i] *= i / f; } return y; }
/** მოკლე შეძახილის შემდეგ მოდელი ზოგჯერ უაზროდ აგრძელებს. სიტყვის შემდეგ პირველ პაუზაზე ვჭრით */
function cutTail(x: Float32Array, min: number) {
  const w = SR / 100, n = Math.floor(x.length / w), e = Array.from({ length: n }, (_, i) => { let s = 0; for (let k = 0; k < w; k++) s += x[i * w + k] ** 2; return Math.sqrt(s / w); }), pk = Math.max(...e), a = e.findIndex((v) => v > pk * 0.08); let voiced = 0, quiet = 0;
  for (let i = a; i < n; i++) { if (e[i] > pk * 0.06) { voiced++; quiet = 0; } else if (++quiet >= 14 && voiced >= min * 70) return x.slice(Math.max(0, a - 4) * w, (i - 4) * w); } return x;
}

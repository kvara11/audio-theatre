/**
 * მიქსი: დუბლები + ეფექტები → ბინაურალური და სტერეო ვერსია + დროის ხაზი.
 *   npm run mix                                   მთელი სპექტაკლი → build/full
 *   npm run mix -- --scene s16,s17 --name test    ნაწყვეტი → build/test
 */
import fs from "node:fs"; import path from "node:path"; import { spawnSync } from "node:child_process"; import { parseArgs } from "node:util";
import type { Cue, SceneMark } from "../../src/lib/release.ts"; import { gapBefore } from "../../src/audio/index.ts"; import { loadLines } from "./dialogue.ts"; import { decode, ff, SR, writeWav } from "./wav.ts"; import { type CastEntry, loadCast, loadScript, loadTakes, P, pick, type SayPart } from "./store.ts"; import type { Position, SfxCue } from "./types.ts";
const { values: a } = parseArgs({ options: { scene: { type: "string" }, name: { type: "string", default: "full" }, provider: { type: "string" }, bare: { type: "boolean" }, partial: { type: "boolean" } } });
const cfg = JSON.parse(fs.readFileSync(P("mix.json"), "utf8")), out = P("build", a.name!); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(path.join(out, "tmp"), { recursive: true });
const db = (x: number) => 10 ** (x / 20), script = loadScript(), cast = loadCast(), takes = loadTakes(), lines = loadLines(a.provider), choose = (p: SayPart, c: CastEntry) => pick(p, takes, c, a.provider ?? c.provider ?? "zonos", undefined, lines.get(p.id)), want = a.scene?.split(","), scenes = script.scenes.filter((s) => !want || want.includes(s.id));
const hrtfEq = fs.readFileSync(P("assets/hrtf-eq.txt"), "utf8").trim(), sofa = P("assets/MIT_KEMAR_normal_pinna.sofa");

interface Ev { x: Float32Array; at: number; pos: Position; gain: number }
const evs: Ev[] = [], cues: Cue[] = [], marks: { name: string; at: number }[] = [], sceneMarks: SceneMark[] = [], amb: { kind: string; from: number }[] = [], missing: string[] = [];
let t = a.bare ? 0.6 : cfg.introSec; const hold: Record<string, number> = {};
const sfxCache = new Map<string, Float32Array>(); const sfx = (n: string) => { if (!sfxCache.has(n)) sfxCache.set(n, decode(P(`sfx/${n}.wav`))[0]); return sfxCache.get(n)!; };

/** კიდეებზე სიჩუმის მოჭრა და საერთო სიმძლავრე: მსახიობი და AI ერთნაირად ჟღერს */
function voice(file: string, aside: boolean, extra = 0) {
  const x = decode(P(file), 1, cfg.voice.filter)[0], w = SR / 100, n = Math.floor(x.length / w), e = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < w; k++) s += x[i * w + k] ** 2; e[i] = Math.sqrt(s / w); }
  const pk = e.reduce((m, v) => Math.max(m, v), 1e-6), on = (v: number) => v > pk * 0.03; let i0 = e.findIndex(on), i1 = e.findLastIndex(on); i0 = Math.max(0, i0 - 4); i1 = Math.min(n - 1, i1 + 12);
  let s = 0, c = 0; for (let i = i0; i <= i1; i++) if (e[i] > pk * 0.1) { s += e[i] ** 2; c++; }
  const g = db(cfg.voice.rmsDb + extra + (aside ? cfg.voice.asideDb : 0)) / Math.sqrt(s / Math.max(1, c)), y = x.slice(i0 * w, (i1 + 1) * w); const f = SR * 0.008; for (let i = 0; i < y.length; i++) y[i] *= g * Math.min(1, i / f, (y.length - i) / (f * 4));
  return { y, env: e.slice(i0, i1 + 1), pk };
}
/** ეკრანის ტექსტი წინადადებებად; დროს ხმის პაუზებს ვახვედრებთ */
function segments(text: string, start: number, env: Float32Array, pk: number) {
  const sent = text.match(/[^.!?…]+[.!?…]*\s*/g)?.map((x) => x.trim()).filter(Boolean) ?? [text], g: string[] = []; for (const s of sent) { const l = g.at(-1); if (l && (l.length + s.length < 95 || s.replace(/[^ა-ჰ]/g, "").length < 6)) g[g.length - 1] = `${l} ${s}`; else g.push(s); }
  const total = env.length / 100, L = g.map((s) => s.replace(/[^ა-ჰ]/g, "").length + 4), sum = L.reduce((p, c) => p + c, 0), gaps: number[] = []; for (let i = 0, r = -1; i < env.length; i++) { if (env[i] < pk * 0.05) { if (r < 0) r = i; } else { if (r >= 0 && i - r >= 11) gaps.push(((r + i) / 2) / 100); r = -1; } }
  let acc = 0, prev = 0; return g.map((s, i) => { acc += L[i]; let e = i === g.length - 1 ? total : (acc / sum) * total; if (i < g.length - 1) { const c = gaps.filter((x) => x > prev + 0.4 && Math.abs(x - e) < 1.6).sort((p, q) => Math.abs(p - e) - Math.abs(q - e))[0]; if (c) e = c; } const r = { s: +(start + prev).toFixed(2), e: +(start + e).toFixed(2), t: s }; prev = e; return r; });
}
function playSfx(list: SfxCue[] = []) {
  for (const c of list) {
    if (c.sound.startsWith("hold_")) { t = Math.max(t, hold[c.sound] ?? t) + 0.5; continue; }
    const x = sfx(c.sound), at = t + (c.offsetMs ?? 0) / 1000; evs.push({ x, at, pos: c.pos ?? { az: 0, dist: 1.5 }, gain: db(cfg.sfxDb + (c.gainDb ?? 0)) }); if (c.mark) marks.push({ name: c.mark, at: +(at + 0.05).toFixed(2) });
    if (c.sound.startsWith("garmon_dance")) { hold[`hold_dance_${c.sound.at(-1)}`] = at + x.length / SR - 0.4; } if (!c.under) t = at + Math.min(x.length / SR, 2.4) * 0.72;
  }
  if (list.some((c) => c.sound === "garmon_dance_a" || c.sound === "garmon_dance_b")) t += 3.2; // ცეკვა ჯერ მარტო ისმის
}
for (const [si, scene] of scenes.entries()) {
  if (si) t += cfg.gaps.sceneMs / 1000; sceneMarks.push({ id: scene.id, title: scene.title, present: scene.present, start: si ? +t.toFixed(2) : 0 }); amb.push({ kind: scene.ambience ?? "evening", from: si ? t : 0 }); let last: SayPart | null = null;
  for (const item of scene.items) {
    if (item.type === "direction") { playSfx(item.sfx); continue; } let first = true;
    for (const p of item.parts) {
      if ("dir" in p) { playSfx(p.sfx); if (p.pauseMs) t += p.pauseMs / 1000; continue; }
      const c = cast[item.who], take = choose(p as SayPart, c); if (!take) { missing.push(p.id); continue; }
      const { y, env, pk } = voice(take.file, !!p.aside, p.gainDb), gap = gapBefore(p, first, cfg.gaps, last); t += (last || !first ? gap : 0) / 1000 - (p.overlapMs ?? 0) / 1000;
      const pos = p.pos ?? item.pos ?? { az: 0, dist: 1.4 }, dur = y.length / SR; evs.push({ x: y, at: t, pos, gain: 1 });
      cues.push({ id: p.id, who: item.who, scene: si, start: +t.toFixed(2), end: +(t + dur).toFixed(2), az: pos.az, dist: pos.dist, text: p.say, segs: segments(p.original ?? p.say, t, env, pk) }); t += dur; first = false; last = p;
    }
  }
}
if (missing.length && !a.partial) { console.error(`დუბლი აკლია ${missing.length} ნაწილს: ${missing.slice(0, 12).join(", ")}…\nნამუშევარი ვერსიისთვის: --partial`); process.exit(1); }
const endSpeech = t, total = t + (a.bare ? 1.2 : cfg.outroSec), n = Math.ceil(total * SR); console.log(`${cues.length} რეპლიკა, ${evs.length} მოვლენა, ${(total / 60).toFixed(1)} წუთი`);

/* ── სივრცე ── */
const bus = () => new Float32Array(n), bin = [bus(), bus()], ste = [bus(), bus()], send = bus(), far = bus();
const mixIn = (d: Float32Array, x: Float32Array, at: number, g: number) => { const o = Math.round(at * SR), m = Math.min(x.length, n - o); for (let i = Math.max(0, -o); i < m; i++) d[o + i] += x[i] * g; };
function hrtf(x: Float32Array, az: number, near: boolean): Float32Array[] {
  const i = path.join(out, "tmp/e.wav"); const pad = new Float32Array(x.length + 2048); pad.set(x); writeWav(i, [pad]); const deg = ((Math.round(az) % 360) + 360) % 360;
  const y = decode(i, 2, `aformat=channel_layouts=mono,pan=3.0|FL=0*c0|FR=0*c0|FC=c0,sofalizer=sofa=${sofa}:type=time:speakers=FL 30 0|FR 330 0|FC ${deg} 0:gain=0:radius=1.4,${hrtfEq}${near ? ",bass=g=3.5:f=180" : ""}`);
  if (near) { const s = Math.sin((az * Math.PI) / 180), quiet = y[s > 0 ? 1 : 0]; for (let k = 0; k < quiet.length; k++) quiet[k] *= db(-6 * Math.abs(s)); } return y;
}
const memo = new Map<string, Float32Array[]>(); let ref = 0;
{ const q = hrtf(sfx("steps_in"), 0, false), r = (x: Float32Array) => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length); ref = r(sfx("steps_in")) / ((r(q[0]) + r(q[1])) / 2); }
for (const [k, e] of evs.entries()) {
  const d = cfg.distance, near = e.pos.dist < 0.55, out2 = e.pos.room === "balcony", g = e.gain * Math.min(db(d.maxBoostDb), (d.refM / Math.max(0.3, e.pos.dist)) ** d.power) * (out2 ? 0.75 : 1), key = `${sfxCache.size && [...sfxCache.values()].indexOf(e.x)}:${Math.round(e.pos.az)}`, isSfx = !key.startsWith("-1");
  let x = e.x; if (out2) { const y = new Float32Array(x.length); let z = 0, z2 = 0; const c = 1 - Math.exp((-2 * Math.PI * 3200) / SR); for (let i = 0; i < x.length; i++) { z += c * (x[i] - z); z2 += c * (z - z2); y[i] = z2 * 1.25; } x = y; }
  let y = isSfx && !out2 ? memo.get(key) : undefined; if (!y) { y = hrtf(x, e.pos.az, near); if (isSfx && !out2) memo.set(key, y); }
  mixIn(bin[0], y[0], e.at, g * ref); mixIn(bin[1], y[1], e.at, g * ref);
  const pan = Math.sin((Math.max(-90, Math.min(90, e.pos.az)) * Math.PI) / 180) * (near ? 0.8 : 0.62), th = ((1 - pan) * Math.PI) / 4; mixIn(ste[0], x, e.at, g * Math.cos(th) * 1.2); mixIn(ste[1], x, e.at, g * Math.sin(th) * 1.2);
  mixIn(out2 || Math.abs(e.pos.az) > 130 ? far : send, x, e.at + 0.004, e.gain * d.wetBase * e.pos.dist ** d.wetPower * (near ? 0.4 : 1)); if (k % 100 === 99) console.log(`სივრცე ${k + 1}/${evs.length}`);
}
/* ატმოსფერო: გამოსვლებს შორის ნელა იცვლება */
const add2 = (L: Float32Array, R: Float32Array, at: number, g: number) => { for (const b of [bin, ste]) { mixIn(b[0], L, at, g); mixIn(b[1], R, at, g); } };
{ const kinds = [...new Set(amb.map((x) => x.kind.split("_")[0]))]; for (const kind of kinds) { const [L, R] = decode(P(`sfx/amb_${kind}.wav`), 2); let g = 0; const step = 1 / (4 * SR), G = db(cfg.ambienceDb); let j = 0; for (let i = 0; i < n; i++) { const s = i / SR; while (j + 1 < amb.length && s >= amb[j + 1].from) j++; const tgt = amb[j].kind.startsWith(kind) && s < total - 5 ? 1 : 0; g += Math.max(-step, Math.min(step, tgt - g)); if (g > 0) { const q = i % L.length, v = G * g * g * (3 - 2 * g); bin[0][i] += L[q] * v; bin[1][i] += R[q] * v; ste[0][i] += L[q] * v; ste[1][i] += R[q] * v; } } } }
{ const from = scenes.findIndex((s) => s.id === "s06"), to = scenes.findIndex((s) => s.id === "s09"); if (from >= 0) { const z = sfx("snore"), y = hrtf(z, 150, false), e = to > 0 ? sceneMarks[to].start - 3 : total; for (let q = sceneMarks[from].start + 6; q + z.length / SR < e; q += z.length / SR + 3) { mixIn(bin[0], y[0], q, 0.32 * ref); mixIn(bin[1], y[1], q, 0.32 * ref); mixIn(ste[0], z, q, 0.18); mixIn(ste[1], z, q, 0.22); mixIn(far, z, q, 0.1); } } }
if (!a.bare) { const th = sfx("theme_slow"), g = db(cfg.musicDb), intro = th.slice(0, 7.5 * SR); for (let i = 0; i < intro.length; i++) intro[i] *= Math.min(1, i / (0.5 * SR), (intro.length - i) / (3 * SR)); add2(intro, intro, 0.6, g * 0.55); mixIn(send, intro, 0.6, g * 0.25); add2(th, th, endSpeech + 3.4, g); mixIn(send, th, endSpeech + 3.4, g * 0.3); }

/* ── საერთო აკუსტიკა: პატარა ხის ოთახი და „გარეთა“ სივრცე ── */
function ir(file: string, rt: number, damp: number, early: [number, number, number][]) { const m = Math.ceil(rt * 1.3 * SR), ch = [new Float32Array(m), new Float32Array(m)]; let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1; for (const [c, x] of ch.entries()) { let z = 0; for (let i = 0; i < m; i++) { const u = i / SR, k = Math.exp((-2 * Math.PI * (900 + damp * Math.exp(-u / 0.12))) / SR); z = k * z + (1 - k) * r(); x[i] = u > 0.009 ? z * 10 ** ((-3 * u) / rt) * Math.min(1, (u - 0.009) / 0.012) * 0.9 : 0; } for (const [ms, g, pan] of early) x[Math.round((ms / 1000) * SR)] += g * (c ? 0.5 + pan / 2 : 0.5 - pan / 2); let e = 0; for (const v of x) e += v * v; e = Math.sqrt(e); for (let i = 0; i < m; i++) x[i] /= e; } writeWav(file, ch); }
const T = (f: string) => path.join(out, "tmp", f); ir(T("room.wav"), 0.42, 7000, [[5.2, 0.7, -0.6], [7.9, 0.6, 0.7], [11.3, 0.5, -0.2], [14.8, 0.45, 0.4], [19.6, 0.35, -0.7]]); ir(T("far.wav"), 0.8, 2600, [[12, 0.5, 0.3], [23, 0.4, -0.5]]);
// გამოძახილის დონე ლაპარაკით იზომება: თეთრ ხმაურზე გათვლილი ბოხ, შორეულ ხმას ზედმეტად აძლიერებდა
for (const f of ["room", "far"]) { const v = evs.filter((e) => cues.some((c) => c.start === +e.at.toFixed(2))).slice(0, 12).map((e) => e.x), y = new Float32Array(v.reduce((q, x) => q + x.length, 0) + SR); let o = 0; for (const x of v) { y.set(x, o); o += x.length; } if (!o) break; const rms = (x: Float32Array) => Math.sqrt(x.reduce((q, z) => q + z * z, 0)); writeWav(T("probe.wav"), [y]); ff(["-i", T("probe.wav"), "-i", T(`${f}.wav`), "-filter_complex", "[0:a]aformat=channel_layouts=stereo[a];[a][1:a]afir=irnorm=-1:irgain=1[o]", "-map", "[o]", "-c:a", "pcm_f32le", T("probe-out.wav")]); const w = decode(T("probe-out.wav"), 2), k = rms(y) / ((rms(w[0]) + rms(w[1])) / 2), h = decode(T(`${f}.wav`), 2); for (const c of h) for (let i = 0; i < c.length; i++) c[i] *= k; writeWav(T(`${f}.wav`), h); console.log(`${f}: გამოძახილი გასწორდა ${(20 * Math.log10(k)).toFixed(1)} dB-ით`); }
writeWav(T("send.wav"), [send]); writeWav(T("far-send.wav"), [far]);
export const measure = (f: string) => { const r = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", f, "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"], { encoding: "utf8" }).stderr, s = r.slice(r.lastIndexOf("Summary")); return { lufs: Number(s.match(/I:\s+(-?[\d.]+) LUFS/)![1]), lra: Number(s.match(/LRA:\s+([\d.]+)/)![1]), peak: Number(s.match(/Peak:\s+(-?[\d.]+) dBFS/)![1]) }; };
const loud: Record<string, ReturnType<typeof measure>> = {};
for (const [name, b] of [["binaural", bin], ["stereo", ste]] as const) {
  writeWav(T("dry.wav"), b as Float32Array[]);
  ff(["-i", T("dry.wav"), "-i", T("send.wav"), "-i", T("room.wav"), "-i", T("far-send.wav"), "-i", T("far.wav"), "-filter_complex", "[1:a]aformat=channel_layouts=stereo[s];[3:a]aformat=channel_layouts=stereo[f];[s][2:a]afir=irnorm=-1:irgain=1[w];[f][4:a]afir=irnorm=-1:irgain=1[v];[0:a][w][v]amix=inputs=3:normalize=0:duration=first,highpass=f=35[o]", "-map", "[o]", "-c:a", "pcm_f32le", T("pre.wav")]);
  const final = path.join(out, `${name}.wav`); let g = cfg.target.lufs - measure(T("pre.wav")).lufs, m!: ReturnType<typeof measure>;
  for (let i = 0; i < 4; i++) { ff(["-i", T("pre.wav"), "-af", `volume=${g.toFixed(2)}dB,aresample=192000,alimiter=limit=${db(cfg.target.truePeak - 0.6).toFixed(4)}:attack=4:release=90:level=disabled,aresample=48000`, "-c:a", "pcm_s24le", final]); m = measure(final); if (Math.abs(m.lufs - cfg.target.lufs) < 0.15) break; g += cfg.target.lufs - m.lufs; }
  loud[name] = m; console.log(`${name}: ${m.lufs} LUFS, პიკი ${m.peak} dBTP, დიაპაზონი ${m.lra} LU`);
}
const voices = Object.entries(cast).filter(([w]) => cues.some((c) => c.who === w)).map(([w]) => { const used = [...new Set(cues.filter((c) => c.who === w).map((c) => { const p = script.scenes.flatMap((s) => s.items).flatMap((i) => (i.type === "line" ? i.parts : [])).find((x) => x.id === c.id) as SayPart; return choose(p, cast[w as keyof typeof cast])!; }).map((k) => `${k.kind}|${k.model}`))]; return { character: w, kind: used.some((u) => u.startsWith("ai")) ? "ai" : "human", credit: used.map((u) => u.split("|")[1]).join(", ") }; });
fs.writeFileSync(path.join(out, "mix.json"), JSON.stringify({ durationMs: Math.round(total * 1000), scenes: sceneMarks, cues, marks, loud, voices, missing }, null, 1)); fs.rmSync(path.join(out, "tmp"), { recursive: true });

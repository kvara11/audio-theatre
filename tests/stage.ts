/** რეპეტიციის საერთო ნაწილი: დროებითი თეატრი სატესტო ხმით, ნამდვილი სერვერი, ნამდვილი Chrome */
import { spawn } from "node:child_process"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { chromium, type BrowserContext, type Page } from "playwright";
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms)), shots = path.resolve("docs/rehearsal"), buildId = "rehearsal001";
fs.mkdirSync(shots, { recursive: true });
const ff = (a: string[]) => new Promise<void>((ok, no) => { let e = ""; const p = spawn("ffmpeg", ["-v", "error", "-y", ...a], { stdio: ["ignore", "ignore", "pipe"] }); p.stderr.on("data", (d) => (e += d)); p.on("close", (c) => (c ? no(new Error(e)) : ok())); });

async function release(root: string, slug: string, who: string[], dur: number, breakAt: number) {
  const rel = path.join(root, "media/plays", slug), tone = ["-f", "lavfi", "-i", `sine=f=220:beep_factor=4:d=${dur}`, "-ac", "2", "-ar", "48000", "-c:a", "aac"];
  await Promise.all(["binaural", "stereo"].flatMap((mix) => {
    fs.mkdirSync(path.join(rel, "download"), { recursive: true });
    const q = ([["low", 48], ["mid", 96], ["high", 160]] as const).map(([q, k]) => { const d = path.join(rel, "hls", mix, q); fs.mkdirSync(d, { recursive: true }); return ff([...tone, "-b:a", `${k}k`, "-f", "hls", "-hls_time", "6", "-hls_playlist_type", "vod", "-hls_segment_type", "fmp4", "-hls_fmp4_init_filename", "init.mp4", "-hls_segment_filename", path.join(d, "seg_%04d.m4s"), path.join(d, "index.m3u8")]); });
    fs.writeFileSync(path.join(rel, "hls", mix, "master.m3u8"), "#EXTM3U\n#EXT-X-VERSION:7\n" + [["mid", 96], ["low", 48], ["high", 160]].map(([q, k]) => `#EXT-X-STREAM-INF:BANDWIDTH=${+k * 1150},CODECS="mp4a.40.2"\n${q}/index.m3u8`).join("\n") + "\n");
    return [...q, ff([...tone, "-b:a", "128k", "-movflags", "+faststart", path.join(rel, "download", `${mix}.m4a`)])];
  }));
  const cues = Array.from({ length: Math.floor(dur / 4) - 1 }, (_, i) => ({ id: `T${i}`, who: who[i % who.length], scene: 1 + i * 4 < dur / 2 ? 0 : 1, start: 1 + i * 4, end: 4 + i * 4, az: -60 + (i % 5) * 30, dist: 1.2, text: `სატესტო რეპლიკა ნომერი ${i + 1}.` }));
  fs.writeFileSync(path.join(rel, "timeline.json"), JSON.stringify({ buildId, durationMs: dur * 1000, scenes: [{ id: "s01", title: "პირველი სცენა", present: "ორნი", start: 0 }, { id: "s02", title: "მეორე სცენა", present: "ყველა", start: dur / 2 }], cues, marks: [{ name: "cup-break", at: breakAt }] }));
  fs.writeFileSync(path.join(rel, "release.json"), JSON.stringify({ buildId, durationMs: dur * 1000, createdAt: new Date().toISOString(), approved: null, voices: who.map((w) => ({ character: w, kind: "ai", credit: "სატესტო ტონი" })), loudness: {} }));
}

export async function stage(o: { name: string; port: number; dur: number; breakAt: number; opens: () => string }) {
  const U = `http://localhost:${o.port}`, root = fs.mkdtempSync(path.join(os.tmpdir(), `${o.name}-`)), results: { ok: boolean; name: string; note: string }[] = [], errors: string[] = [];
  const check = (name: string, ok: boolean, note: string | number = "") => { results.push({ ok, name, note: String(note) }); console.log(`${ok ? "✓" : "✗"} ${name}${note !== "" ? `  (${note})` : ""}`); };
  await Promise.all([release(root, "darispani", ["marta", "pelagia", "natalia", "darispan", "karozhna"], o.dur, o.breakAt), release(root, "akhaltsli", ["narrator", "magdana", "gigola", "shakro", "data"], o.dur, o.breakAt)]);
  fs.writeFileSync(path.join(root, "repertoire.json"), JSON.stringify({ currency: "₾", plays: [{ slug: "akhaltsli", opens: "now", price: 5 }, { slug: "darispani", opens: o.opens(), price: 7.5 }] }));
  const env = { ...process.env, APP_ROOT: root, DB_FILE: path.join(root, "t.db"), REHEARSAL: "1", PAYMENTS: "test", ADMIN_TOKEN: "rehearsal", MAIL_MODE: "outbox", PUBLIC_URL: U, SMTP_URL: "" };
  const server = spawn("npx", ["next", "start", "-p", String(o.port)], { env, stdio: ["ignore", "ignore", "inherit"], detached: true }); for (let i = 0; i < 60; i++) { try { if ((await fetch(`${U}/api/plays/akhaltsli/clock`)).ok) break; } catch {} await sleep(200); }
  const browser = await chromium.launch({ channel: "chrome", args: ["--autoplay-policy=user-gesture-required", "--mute-audio"] });
  async function person(name: string, opts: { clock?: number; mobile?: boolean } = {}): Promise<{ ctx: BrowserContext; page: Page }> {
    const ctx = await browser.newContext(opts.mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 800 } });
    await ctx.addInitScript(`globalThis.__name ??= (f) => f;`); await ctx.addInitScript((shift) => { const A = window.Audio, all: HTMLAudioElement[] = []; (window as any).__a = all; window.Audio = function (...x: [string?]) { const a = new A(...x); all.push(a); return a; } as unknown as typeof Audio; if (shift) { const D = Date; const F = function (this: unknown, ...x: unknown[]) { return x.length ? new (D as any)(...x) : new D(D.now() + shift); } as any; F.prototype = D.prototype; F.now = () => D.now() + shift; F.parse = D.parse; F.UTC = D.UTC; window.Date = F; } }, opts.clock ?? 0);
    const page = await ctx.newPage(); page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`)); page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|ERR_INTERNET|net::/.test(m.text())) errors.push(`${name}: ${m.text()}`); }); return { ctx, page };
  }
  /** ყიდვა იმავე მისამართებით, რომლებსაც გვერდი იყენებს */
  async function buy(ctx: BrowserContext, play: string, email: string) {
    const r = await ctx.request.post(`${U}/api/orders`, { data: JSON.stringify({ play, email }) }), { go } = (await r.json()) as { go: string };
    const back = await ctx.request.post(`${U}/api/salaro`, { form: { order: go.split("/").pop()!, pay: "ok" } }); return back.url().match(/bileti\/([\w-]{24})/)![1];
  }
  const enter = async (p: Page, play: string) => { if (!p.url().includes(`/${play}/darbazi`)) await p.goto(`${U}/${play}/darbazi`); await p.locator(".hall-door > button.btn").first().click(); };
  async function end(title: string) {
    check("ბრაუზერში შეცდომა არ ყოფილა", !errors.length, errors.slice(0, 5).join(" | "));
    await browser.close(); try { process.kill(-server.pid!); } catch {} fs.rmSync(root, { recursive: true, force: true });
    const bad = results.filter((r) => !r.ok).length; fs.writeFileSync(path.join(shots, `${o.name}.md`), `# ${title}\n\n${new Date().toISOString()} · Chrome · სატესტო ხმა ${o.dur} წმ\n\n| | შემოწმება | გაზომილი |\n|---|---|---|\n${results.map((r) => `| ${r.ok ? "✓" : "✗"} | ${r.name} | ${r.note.replaceAll("|", "/").replaceAll("\n", " ")} |`).join("\n")}\n`);
    console.log(bad ? `\n${o.name}: ჩავარდა ${bad}` : `\n${o.name}: ყველაფერი გავიდა`); process.exit(bad ? 1 : 0);
  }
  return { U, root, check, person, buy, enter, end, errors, code: async (u: string, ctx?: BrowserContext) => (ctx ? (await ctx.request.get(U + u)).status() : (await fetch(U + u)).status) };
}

/** აპის საჯარო ხმები, ხატულები და გაზიარების სურათი. გაშვება: npm run assets (ჯერ: npm run sfx) */
import fs from "node:fs"; import path from "node:path"; import { spawnSync } from "node:child_process"; import { chromium } from "playwright";
import { band, motifSvg, PALETTE as P, type Motif } from "../src/design/motifs.ts"; import akhaltsli from "../src/plays/akhaltsli.json" with { type: "json" }; import darispani from "../src/plays/darispani.json" with { type: "json" }; import type { Play } from "../src/plays/index.ts";
const PLAYS = { akhaltsli, darispani } as Record<string, unknown> as Record<string, Play>;
const root = path.resolve(import.meta.dirname, ".."), S = path.join(root, "production/sfx"), O = path.join(root, "public/sound"), I = path.join(root, "public/icons"); fs.mkdirSync(O, { recursive: true }); fs.mkdirSync(I, { recursive: true });
const ff = (a: string[]) => { const r = spawnSync("ffmpeg", ["-v", "error", "-y", ...a]); if (r.status) throw new Error(String(r.stderr)); };
for (const n of [1, 2, 3]) ff(["-i", `${S}/bell_${n}.wav`, "-ac", "1", "-b:a", "96k", `${O}/bell-${n}.m4a`]);
for (let i = 1; i <= 6; i++) ff(["-i", `${S}/clap_${i}.wav`, "-ar", "44100", "-c:a", "pcm_s16le", `${O}/clap-${i}.wav`]);
ff(["-i", `${S}/amb_evening.wav`, "-af", "volume=-4dB", "-b:a", "96k", `${O}/hush.m4a`]);
for (const [s, pan] of [["left", "stereo|c0=c0|c1=0*c0"], ["right", "stereo|c0=0*c0|c1=c0"]]) ff(["-i", `${S}/spoon_stir.wav`, "-af", `aformat=channel_layouts=mono,pan=${pan},volume=8dB`, "-b:a", "128k", `${O}/check-${s}.m4a`]);
const b = await chromium.launch({ channel: "chrome" }), pg = await b.newPage();
const icon = (pad: number) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="${P.lila}"/>${motifSvg("glass", pad, pad, 512 - 2 * pad, P.lila, P.tea)}</svg>`;
for (const [n, size, pad] of [["icon-192", 192, 60], ["icon-512", 512, 60], ["maskable-512", 512, 120], ["apple-180", 180, 80]] as const) { await pg.setViewportSize({ width: size, height: size }); await pg.setContent(`<style>*{margin:0}svg{display:block;width:100vw;height:100vh}</style>${icon(pad)}`); await pg.screenshot({ path: path.join(I, n + ".png") }); }
const nm = path.join(root, "node_modules"), font = (f: string) => `data:font/woff2;base64,${fs.readFileSync(path.join(nm, f)).toString("base64")}`;
await pg.setViewportSize({ width: 1200, height: 630 }); fs.mkdirSync(path.join(root, "public/og"), { recursive: true });
const FONTS = `@font-face{font-family:S;src:url(${font("@fontsource-variable/noto-serif-georgian/files/noto-serif-georgian-georgian-standard-normal.woff2")});font-weight:100 900;font-stretch:62.5% 100%}@font-face{font-family:F;src:url(${font("@fontsource/firago/files/firago-georgian-500-normal.woff2")})}*{margin:0}body{width:1200px;height:630px;color:${P.linen};overflow:hidden;position:relative}`;
async function card(file: string, ground: string, seq: Motif[], mark: Motif, over: string, title: string[], line: string) {
  await pg.setContent(`<style>${FONTS}body{background:${ground}}</style><svg width="1200" height="110" style="display:block">${band(1200, 110, seq, ground, P.linen, 18)}</svg><div style="padding:44px 64px 0"><div style="font:500 32px F">${over}</div><div style="font:900 128px/1.02 S;font-stretch:62.5%;margin:10px 0 26px">${title.join("<br>")}</div><div style="font:500 32px/1.3 F;color:${P.tea};max-width:790px">${line}</div></div><svg width="300" height="300" viewBox="0 0 100 100" style="position:absolute;right:48px;bottom:44px">${motifSvg(mark, 0, 0, 100, ground, P.linen)}</svg>`);
  await pg.evaluate(() => document.fonts.ready); await pg.screenshot({ path: path.join(root, "public", file) });
}
for (const p of Object.values(PLAYS)) await card(`og/${p.slug}.png`, P[p.theme], p.motifs.band, p.motifs.mark, p.author, p.titleCaps, p.lead);
await card("og.png", P.lila, ["hen", "glass", "fish", "cutlery", "wheel", "sprig"], "hen", "სპექტაკლები ყურსასმენისთვის", ["ᲐᲣᲓᲘᲝ", "ᲗᲔᲐᲢᲠᲘ"], "აირჩიე, იყიდე ბილეთი და მოუსმინე");
await b.close();
/* ნაწყვეტები აფიშისთვის: მიქსიდან, რომ მსმენელმა ყიდვამდე ნამდვილი ხმა გაიგოს. სპექტაკლი, რომლის ხმებიც ჯერ იცვლება, აქ არ წერია */
const PREVIEW: Record<string, { from: number; to: number }> = { akhaltsli: { from: 76.6, to: 109.15 } };
fs.mkdirSync(path.join(O, "preview"), { recursive: true });
for (const [slug, { from, to }] of Object.entries(PREVIEW)) { const wav = path.join(root, "production", slug === "darispani" ? "build/full" : `plays/${slug}/build/full`, "binaural.wav"); if (fs.existsSync(wav)) ff(["-ss", String(from), "-i", wav, "-t", String(to - from), "-af", `afade=in:d=0.4,afade=out:st=${to - from - 0.7}:d=0.7`, "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", path.join(O, "preview", `${slug}.m4a`)]); else console.warn(`${slug}: მიქსი არ არის, ნაწყვეტი არ შეიქმნა`); }
console.log("მზადაა");

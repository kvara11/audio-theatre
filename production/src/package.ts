/** მიქსი → HLS (3 ხარისხი × 2 ვერსია), ოფლაინ ფაილები, დროის ხაზი. შედეგი media/plays/<slug>-შია, public-ში არა. გაშვება: npm run package, სხვა სპექტაკლი: PLAY=akhaltsli npm run package */
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { spawn } from "node:child_process"; import type { Release, Timeline } from "../../src/lib/release.ts"; import { P } from "./store.ts"; 
/** კოდირება პარალელურად მიდის: რვა დამოუკიდებელი ფაილია */
const jobs: Promise<void>[] = [], ff = (a: string[]) => void jobs.push(new Promise((ok, no) => { let err = ""; const p = spawn("ffmpeg", ["-v", "error", "-y", ...a], { stdio: ["ignore", "ignore", "pipe"] }); p.stderr.on("data", (d) => (err += d)); p.on("error", no); p.on("close", (c) => (c ? no(new Error(err)) : ok())); }));
const cfg = JSON.parse(fs.readFileSync(P("mix.json"), "utf8")).hls, src = P("build/full"), mix = JSON.parse(fs.readFileSync(path.join(src, "mix.json"), "utf8")), slug = process.env.PLAY || "darispani", media = P("../media/plays"), tmp = path.join(media, `${slug}.new`), dst = path.join(media, slug);
if (mix.missing.length) console.warn(`ყურადღება: ${mix.missing.length} ნაწილი აკლია`);
fs.rmSync(tmp, { recursive: true, force: true }); const h = crypto.createHash("sha256");
for (const m of ["binaural", "stereo"]) {
  const wav = path.join(src, m + ".wav"); h.update(fs.readFileSync(wav)); const Q = [["low", cfg.low], ["mid", cfg.mid], ["high", cfg.high]] as [string, number][];
  for (const [q, k] of Q) { const d = path.join(tmp, "hls", m, q); fs.mkdirSync(d, { recursive: true }); ff(["-i", wav, "-c:a", "aac", "-b:a", `${k}k`, "-ar", "48000", "-f", "hls", "-hls_time", String(cfg.segmentSec), "-hls_playlist_type", "vod", "-hls_segment_type", "fmp4", "-hls_fmp4_init_filename", "init.mp4", "-hls_segment_filename", path.join(d, "seg_%04d.m4s"), path.join(d, "index.m3u8")]); }
  // საშუალო ხარისხი პირველია: Safari პირველით იწყებს
  fs.writeFileSync(path.join(tmp, "hls", m, "master.m3u8"), ["#EXTM3U", "#EXT-X-VERSION:7", "#EXT-X-INDEPENDENT-SEGMENTS", ...[Q[1], Q[0], Q[2]].flatMap(([q, k]) => [`#EXT-X-STREAM-INF:BANDWIDTH=${Math.round(k * 1150)},AVERAGE-BANDWIDTH=${k * 1040},CODECS="mp4a.40.2"`, `${q}/index.m3u8`])].join("\n") + "\n");
  fs.mkdirSync(path.join(tmp, "download"), { recursive: true }); ff(["-i", wav, "-c:a", "aac", "-b:a", `${cfg.download}k`, "-movflags", "+faststart", path.join(tmp, "download", m + ".m4a")]);
}
await Promise.all(jobs);
const buildId = h.digest("hex").slice(0, 12), old = (() => { try { return JSON.parse(fs.readFileSync(path.join(dst, "release.json"), "utf8")) as Release; } catch { return null; } })();
const rel: Release = { buildId, durationMs: mix.durationMs, createdAt: new Date().toISOString(), approved: old?.buildId === buildId ? old.approved : null, voices: mix.voices, loudness: { binaural: mix.loud.binaural, stereo: mix.loud.stereo } };
const tl: Timeline = { buildId, durationMs: mix.durationMs, scenes: mix.scenes, cues: mix.cues, marks: mix.marks };
fs.writeFileSync(path.join(tmp, "release.json"), JSON.stringify(rel, null, 1)); fs.writeFileSync(path.join(tmp, "timeline.json"), JSON.stringify(tl)); fs.rmSync(dst, { recursive: true, force: true }); fs.renameSync(tmp, dst); console.log(`გამოშვება ${buildId}. პრემიერამდე ადამიანმა უნდა მოისმინოს და დაამტკიცოს: ${process.env.PLAY ? `PLAY=${slug} ` : ""}npm run approve -- "სახელი"`);

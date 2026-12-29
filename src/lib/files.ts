import "server-only";
import fs from "node:fs";
import { Readable } from "node:stream";
const TYPES: Record<string, string> = { m3u8: "application/vnd.apple.mpegurl", mp4: "audio/mp4", m4s: "audio/mp4", m4a: "audio/mp4" };
/** ფაილის გაცემა Range-ის მხარდაჭერით (Safari მის გარეშე აუდიოს არ უკრავს) */
export async function sendFile(req: Request, file: string, cacheControl: string) {
  let st: fs.Stats; try { st = await fs.promises.stat(file); } catch { return new Response(null, { status: 404 }); }
  const h: Record<string, string> = { "Content-Type": TYPES[file.split(".").pop()!] ?? "application/octet-stream", "Cache-Control": cacheControl, "Accept-Ranges": "bytes" };
  const r = req.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
  let a = 0, b = st.size - 1, status = 200;
  if (r && (r[1] || r[2])) {
    if (r[1]) { a = +r[1]; if (r[2]) b = Math.min(+r[2], b); } else a = Math.max(0, st.size - +r[2]);
    if (a > b) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${st.size}` } });
    status = 206; h["Content-Range"] = `bytes ${a}-${b}/${st.size}`;
  }
  h["Content-Length"] = String(b - a + 1); h["X-Size"] = String(st.size); // Next სტრიმს Content-Length-ს აცლის, ოფლაინ ჩამოტვირთვას კი ზომა სჭირდება
  return new Response(Readable.toWeb(fs.createReadStream(file, { start: a, end: b })) as ReadableStream, { status, headers: h });
}

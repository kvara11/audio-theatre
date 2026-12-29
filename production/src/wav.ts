import fs from "node:fs";
import { spawnSync } from "node:child_process";
export const SR = 48000;

export function writeWav(file: string, channels: Float32Array[], sr = SR) {
  const n = channels[0].length, c = channels.length, buf = Buffer.alloc(44 + n * c * 4);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * c * 4, 4); buf.write("WAVEfmt ", 8); buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(3, 20); buf.writeUInt16LE(c, 22); buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * c * 4, 28); buf.writeUInt16LE(c * 4, 32); buf.writeUInt16LE(32, 34);
  buf.write("data", 36); buf.writeUInt32LE(n * c * 4, 40);
  const out = new Float32Array(buf.buffer, buf.byteOffset + 44, n * c);
  for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) out[i * c + k] = channels[k][i];
  fs.writeFileSync(file, buf);
}

/** ნებისმიერი აუდიო → float32 არხები 48 kHz-ზე, სურვილისამებრ ფილტრით */
export function decode(file: string, channels = 1, filter?: string, sr = SR): Float32Array[] {
  const r = spawnSync("ffmpeg", ["-v", "error", "-i", file, ...(filter ? ["-af", filter] : []), "-ac", String(channels), "-ar", String(sr), "-f", "f32le", "-"], { maxBuffer: 4e9 });
  if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr}`);
  const all = new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + (r.stdout.length & ~3)));
  if (channels === 1) return [all];
  const n = Math.floor(all.length / channels);
  return Array.from({ length: channels }, (_, k) => { const x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = all[i * channels + k]; return x; });
}
export function ff(args: string[]) {
  const r = spawnSync("ffmpeg", ["-v", "error", "-y", ...args], { maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`ffmpeg ${args.join(" ")}\n${r.stderr}`);
}

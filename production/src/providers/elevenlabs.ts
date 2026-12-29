import fs from "node:fs";
import type { TtsProvider } from "./index.ts";
const MODEL = "eleven_v4", USD_PER_1K = 0.08; // elevenlabs.io/pricing/api, 2026-12-28
export const elevenlabs: TtsProvider = {
  id: "elevenlabs", model: MODEL,
  estimateUsd: (chars) => (chars / 1000) * USD_PER_1K,
  ready: () => (process.env.ELEVENLABS_API_KEY ? null : "ELEVENLABS_API_KEY აკლია .env-ს"),
  async generate(r) {
    const v = r.voice as { voiceId?: string; stability?: number; similarity_boost?: number; style?: number; speed?: number };
    if (!v.voiceId) throw new Error(`cast.json: ${r.who} → elevenlabs.voiceId ცარიელია. აირჩიე ხმა ბიბლიოთეკიდან`);
    const settings = { stability: v.stability ?? 0.4, similarity_boost: v.similarity_boost ?? 0.75, style: v.style ?? 0.35, use_speaker_boost: true, speed: v.speed ?? 1 };
    // v4-ში SSML გამორთულია; ემოცია კვადრატულ ფრჩხილებში იწერება
    const body = { text: `[${r.emotion}] ${r.text}`, model_id: MODEL, language_code: "ka", voice_settings: settings, seed: r.seed, previous_text: r.prev, next_text: r.next };
    for (let i = 0; ; i++) {
      const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${v.voiceId}?output_format=wav_48000`, { method: "POST", headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY!, "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (res.ok) { fs.writeFileSync(r.out, Buffer.from(await res.arrayBuffer())); return { voiceId: v.voiceId, ...settings, tag: r.emotion }; }
      if ((res.status === 429 || res.status >= 500) && i < 5) { await new Promise((f) => setTimeout(f, 1500 * 2 ** i)); continue; }
      throw new Error(`ElevenLabs ${res.status}: ${(await res.text()).slice(0, 300)}`);
    }
  },
};

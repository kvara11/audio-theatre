import fs from "node:fs";
import { CHARS_PER_SEC, type TtsProvider } from "./index.ts";
const MODEL = "gemini-3.8-flash-tts";
/** აუდიოს ტოკენი: 25 წამში. ფასი 2027-01-01-დან ორმაგდება (aistudio.google.com/docs/pricing) */
const usdPerM = () => (Date.now() < Date.parse("2027-01-01") ? { out: 9, in: 0.5 } : { out: 18, in: 1 });
export const gemini: TtsProvider = {
  id: "gemini", model: MODEL,
  estimateUsd: (chars) => { const p = usdPerM(); return ((chars / CHARS_PER_SEC) * 25 * p.out + chars * p.in) / 1e6; },
  ready: () => (process.env.GEMINI_API_KEY ? null : "GEMINI_API_KEY აკლია .env-ს"),
  async generate(r) {
    const v = r.voice as { voice?: string; persona?: string }; if (!v.voice) throw new Error(`cast.json: ${r.who} → gemini.voice ცარიელია`);
    const style = `${v.persona ?? ""} Rural Imeretian Georgian, stage comedy of 1903, natural and unhurried, never announcer-like. ${r.emotion}.`.trim();
    const body = { model: MODEL, input: [{ type: "user_input", content: [{ type: "text", text: r.text, annotations: [{ type: "speech_metadata", style }] }] }], response_format: { type: "audio" }, generation_config: { speech_config: [{ voice: v.voice }] } };
    for (let i = 0; ; i++) {
      const res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", { method: "POST", headers: { "x-goog-api-key": process.env.GEMINI_API_KEY!, "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (res.ok) {
        const j = (await res.json()) as { steps?: { type: string; content?: { type: string; data?: string }[] }[] };
        const data = j.steps?.filter((s) => s.type === "model_output").flatMap((s) => s.content ?? []).filter((c) => c.type === "audio").at(-1)?.data;
        if (!data) throw new Error("Gemini: პასუხში აუდიო არ არის"); fs.writeFileSync(r.out, Buffer.from(data, "base64")); return { voice: v.voice, style };
      }
      if ((res.status === 429 || res.status >= 500) && i < 5) { await new Promise((f) => setTimeout(f, 1500 * 2 ** i)); continue; }
      throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 300)}`);
    }
  },
};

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
    const v = r.voice as { voice?: string; persona?: string; style?: string }; if (!v.voice) throw new Error(`cast.json: ${r.who} → gemini.voice ცარიელია`);
    // Google-ის რჩევა: მოკლე style. ასაკი, სახელი და გრძელი პერსონა ხმას არყევს
    const style = [v.style, r.emotion].filter(Boolean).join(", "), text = r.vocal ? `${r.vocal} ${r.text}` : r.text;
    const body = { model: MODEL, input: [{ type: "user_input", content: [{ type: "text", text, annotations: [{ type: "speech_metadata", style }] }] }], response_format: { type: "audio" }, generation_config: { speech_config: [{ voice: v.voice }] } };
    for (let i = 0; ; i++) {
      const res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", { method: "POST", headers: { "x-goog-api-key": process.env.GEMINI_API_KEY!, "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (res.ok) {
        const j = (await res.json()) as { steps?: { type: string; content?: { type: string; data?: string }[] }[] };
        const data = j.steps?.filter((s) => s.type === "model_output").flatMap((s) => s.content ?? []).filter((c) => c.type === "audio").at(-1)?.data;
        if (!data) throw new Error("Gemini: პასუხში აუდიო არ არის"); fs.writeFileSync(r.out, Buffer.from(data, "base64")); return { voice: v.voice, style, ...(r.vocal ? { vocal: r.vocal } : {}) };
      }
      const err = (await res.text()).slice(0, 400), wait = err.match(/retry in ([\d.]+)\s*(ms|s|m|h)?/i), sec = wait ? Number(wait[1]) * ({ ms: 0.001, s: 1, m: 60, h: 3600 }[wait[2] ?? "s"] ?? 1) : 2 ** i;
      // უფასო რეჟიმი: წუთში 3 მოთხოვნა. იმდენს ველოდებით, რამდენსაც თვითონ გვეუბნება; დღიურ ლიმიტზე ვჩერდებით
      if ((res.status === 429 || res.status >= 500) && i < 12 && sec <= 120 && !/per day/i.test(err)) { await new Promise((f) => setTimeout(f, (sec + 1) * 1000)); continue; }
      throw new Error(`Gemini ${res.status}: ${err}`);
    }
  },
};

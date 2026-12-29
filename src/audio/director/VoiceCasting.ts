import type { Character, DialogueLine } from "../types";
export interface CastVoices { name: string; casting: "ai" | "human"; actor?: string; provider?: string; voices: Record<string, Record<string, unknown>> }
/** cast.json → პერსონაჟის ხმა. პროფილი ერთხელ იქმნება და იყინება, ამიტომ სცენიდან სცენაში ხმა ვერ შეიცვლება */
export class VoiceCasting {
  private made = new Map<string, Character>();
  constructor(private cast: Record<string, CastVoices>, private models: Record<string, string>, private fallback: string) {}
  character(id: string): Character {
    const old = this.made.get(id); if (old) return old; const c = Object.hasOwn(this.cast, id) ? this.cast[id] : null; if (!c) throw new Error(`cast.json: პერსონაჟი არ არსებობს: ${id}`);
    const provider = c.casting === "human" ? "human" : (c.provider ?? this.fallback), v = c.voices[provider] ?? {};
    const voiceId = provider === "human" ? id : (v.voiceId || v.voice || (v.blend && Object.keys(v.blend).join("+"))); if (typeof voiceId !== "string" || !voiceId) throw new Error(`cast.json: ${id} → ${provider}-ის ხმა ცარიელია`);
    const made: Character = Object.freeze({ id, name: c.name, voice: Object.freeze({ voiceId, provider, model: provider === "human" ? (c.actor ?? "მსახიობი") : (this.models[provider] ?? provider) }) }); this.made.set(id, made); return made;
  }
}
/** ერთ პერსონაჟს ყველგან ერთი ხმა აქვს და ერთი ხმა ორ პერსონაჟს არ აქვს. აბრუნებს პრობლემებს */
export function voiceProblems(lines: DialogueLine[]): string[] {
  const by = new Map<string, Set<string>>(), who = new Map<string, Set<string>>(), put = (m: typeof by, k: string, v: string) => m.set(k, (m.get(k) ?? new Set()).add(v)); for (const l of lines) { const v = `${l.provider}/${l.model}/${l.voiceId}`; put(by, l.characterId, v); put(who, v, l.characterId); }
  return [...[...by].filter(([, v]) => v.size > 1).map(([c, v]) => `${c}: რამდენიმე ხმა აქვს (${[...v].join(", ")})`), ...[...who].filter(([, c]) => c.size > 1).map(([v, c]) => `${v}: ერთი ხმა რამდენიმე პერსონაჟს აქვს (${[...c].join(", ")})`)];
}

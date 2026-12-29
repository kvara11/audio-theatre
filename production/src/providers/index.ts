import type { CharacterId } from "../types.ts";
import { elevenlabs } from "./elevenlabs.ts";
import { gemini } from "./gemini.ts";
import { zonos } from "./zonos.ts";

/** ყველა პროვაიდერი ერთ ინტერფეისს ემორჩილება: დანარჩენმა კოდმა არ იცის, ვინ ლაპარაკობს */
export interface TtsRequest { partId: string; who: CharacterId; text: string; emotion: string; vocal?: string; aside: boolean; prev?: string; next?: string; voice: Record<string, unknown>; seed: number; out: string }
export interface TtsProvider {
  id: string; model: string;
  /** ფასი USD-ში; 0 = უფასო. ფასიანი პროვაიდერი --approve-usd-ის გარეშე არ ირთვება */
  estimateUsd(chars: number): number;
  ready(): string | null;
  /** წერს WAV-ს req.out-ში და აბრუნებს გამოყენებულ პარამეტრებს */
  generate(req: TtsRequest): Promise<Record<string, unknown>>;
  close?(): void;
}
export const PROVIDERS: Record<string, TtsProvider> = { zonos, elevenlabs, gemini };
/** ქართულის სავარაუდო ტემპი ხარჯის გამოსათვლელად */
export const CHARS_PER_SEC = 13.5;

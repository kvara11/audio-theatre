export type CharacterId = "marta" | "pelagia" | "natalia" | "darispan" | "karozhna" | "onisime" | "osiko" | "narrator" | "magdana" | "gigola" | "shakro" | "data";

/** ადგილი სივრცეში მსმენელის მიმართ. az: გრადუსი, 0 წინ, 90 მარცხნივ, -90 მარჯვნივ; dist: მეტრი. */
export interface Position { az: number; dist: number; room?: "main" | "side" | "balcony" }

/** რეპლიკის ნაწილი: ან ითქმის, ან რემარკაა. გენერაციის ერთეული არის `say` ნაწილი. */
export type Part =
  | { id: string; say: string; /** წყაროს ზუსტი ტექსტი, თუ `say` შეცვლილია */ original?: string; emotion?: string; /** როგორ ამბობს: quiet_intense, whispering. ცარიელი = ემოციიდან გამოდის */ delivery?: string; pace?: "slow" | "normal" | "fast"; /** სიჩუმე ამ ნაწილის შემდეგ; მომდევნოს pauseBeforeMs-ს სჯობნის */ pauseAfterMs?: number; /** არასიტყვიერი ხმა რეპლიკის წინ, მხოლოდ gemini: <sigh>, <gasp> */ vocal?: string; pauseBeforeMs?: number; overlapMs?: number; gainDb?: number; aside?: boolean; pos?: Position }
  | { id: string; dir: string; sfx?: SfxCue[]; pauseMs?: number };

export interface SfxCue { sound: string; pos?: Position; gainDb?: number; offsetMs?: number; /** გადაფარვა: არ აყოვნებს მომდევნო რეპლიკას */ under?: boolean; mark?: string }

export interface LineItem { type: "line"; id: string; who: CharacterId; pos?: Position; parts: Part[] }
export interface DirectionItem { type: "direction"; id: string; dir: string; sfx?: SfxCue[]; pauseMs?: number }
export interface Scene { id: string; title: string; present: string; setting?: string; ambience?: string; items: (LineItem | DirectionItem)[] }
export interface Script { version: 1; title: string; subtitle: string; author: string; source: { url: string; revision: number; file: string }; scenes: Scene[] }

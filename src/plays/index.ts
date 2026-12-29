import type { Motif } from "@/design/motifs";
import akhaltsli from "./akhaltsli.json";
import darispani from "./darispani.json";

/** ერთი სპექტაკლის შიგთავსი. ახალი სპექტაკლი: დაამატე <slug>.json, ჩაწერე PLAYS-ში და repertoire.json-ში */
export interface Play {
  slug: string; theme: "lila" | "madder";
  author: string; title: string; titleCaps: string[]; subtitle: string; description: string;
  lead: string; storyTitle: string; story: string[]; headphones: string; castTitle: string; seat: string;
  motifs: { seat: Motif; mark: Motif; center?: Motif; band: Motif[] };
  /** ვინ ზის აფიშის წრეში, მსმენელის მარცხნიდან საათის ისრის მიმართულებით */
  seats: string[]; broken?: { who: string; mark: string };
  cast: Record<string, { name: string; full: string; about: string }>;
  glossary: string[][]; textCredit: string; soundCredit: string; shareTitle: string; shareText: string;
  mail?: Partial<Record<"ticket" | "day" | "soon" | "thanks" | "missed", { subject?: string; lines?: string[] }>>;
}
export const PLAYS: Record<string, Play> = { akhaltsli: akhaltsli as Play, darispani: darispani as Play };

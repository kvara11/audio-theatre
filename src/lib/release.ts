export type Mix = "binaural" | "stereo";
export interface Cue { id: string; who: string; scene: number; start: number; end: number; az: number; dist: number; text: string; dir?: string; segs?: { s: number; e: number; t: string }[] }
export interface SceneMark { id: string; title: string; present: string; start: number }
export interface Timeline { buildId: string; durationMs: number; scenes: SceneMark[]; cues: Cue[]; marks: { name: string; at: number }[] }
export interface Release {
  buildId: string; durationMs: number; createdAt: string;
  /** მხატვრული თანხმობა: სანამ ადამიანი არ მოისმენს და არ დაამტკიცებს, პრემიერაზე არ უკრავს */
  approved: { by: string; at: string } | null;
  voices: { character: string; kind: "human" | "ai"; credit: string }[];
  loudness: Record<Mix, { lufs: number; peak: number }>;
}

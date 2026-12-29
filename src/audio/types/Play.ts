import type { Character } from "./Character"; import type { DialogueLine } from "./DialogueLine"; import type { Scene } from "./Scene";
/** ჩასაწერი სპექტაკლი. აფიშის ტექსტი სხვაგანაა: src/plays */
export interface Play { title: string; author: string; characters: Record<string, Character>; scenes: Scene[] }
export const linesOf = (play: Play): DialogueLine[] => play.scenes.flatMap((s) => s.lines);

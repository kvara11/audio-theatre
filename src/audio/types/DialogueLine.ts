import { z } from "zod";
export const PACES = ["slow", "normal", "fast"] as const;
export type Pace = (typeof PACES)[number];
/** სამსახიობო მითითება. emotion და delivery თავისუფალი ტექსტია: „restrained_anger“, „quiet_intense“ */
export interface ActingInstructions { emotion: string; delivery: string; pace: Pace }
/**
 * ერთი რეპლიკა: ყველაფერი, რაც მის ჩასაწერად და გასამეორებლად საჭიროა.
 * ეს ფორმატი მყარია: dialogue.json, დუბლების ჟურნალი და ყოველი ახალი ხმის სერვისი მას ეყრდნობა. ველის დამატება შეიძლება, სახელის შეცვლა არა.
 */
export const DialogueLine = z.strictObject({
  sceneId: z.string().min(1), lineId: z.string().min(1), characterId: z.string().min(1), text: z.string().min(1),
  emotion: z.string().min(1), delivery: z.string().min(1), pace: z.enum(PACES),
  /** სიჩუმე მომდევნო რეპლიკამდე. სცენის ბოლო რეპლიკაზე 0: იქ სცენებს შორის პაუზაა */ pauseAfterMs: z.number().int().min(0),
  voiceId: z.string().min(1), provider: z.string().min(1), model: z.string().min(1),
});
export type DialogueLine = z.infer<typeof DialogueLine>;

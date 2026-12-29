import type { ActingInstructions, Pace } from "../types";
const FAST = /hurried|breathless|frantic|furious|rushing|panick|explod|lively|scrambling|shouting/, SLOW = /weary|tired|heavy|quiet|sober|despair|flat|sigh|defeated|resigned|slow/;
const DELIVERY: [string, RegExp][] = [["whispering", /whisper|hushed/], ["shouting", /shout|scream|yell|explod/], ["laughing", /laugh|giggl|chuckl/], ["crying", /\bcry|sob|weep|tearful/]];
const PACE: Record<Pace, string> = { slow: "slow", normal: "steady pace", fast: "hurried" };
const words = (s: string) => s.replaceAll("_", " ").trim();
export const paceOf = (emotion: string): Pace => (FAST.test(emotion) ? "fast" : SLOW.test(emotion) ? "slow" : "normal");
export const deliveryOf = (emotion: string) => DELIVERY.find(([, r]) => r.test(emotion))?.[0] ?? "natural";
/** სცენარის მითითება → სრული მითითება. რაც სცენარში წერია, ის იმარჯვებს; რაც არა, ემოციის ტექსტიდან გამოდის */
export function direct(x: { emotion?: string; delivery?: string; pace?: Pace }): ActingInstructions { const emotion = x.emotion?.trim() || "natural"; return { emotion, delivery: x.delivery?.trim() || deliveryOf(words(emotion)), pace: x.pace ?? paceOf(words(emotion)) }; }
/** მოკლე ტექსტი ხმის მოდელისთვის. რასაც ემოცია უკვე ამბობს, აღარ მეორდება: გრძელი მითითება ხმას არყევს */
export function describe(a: ActingInstructions) { const e = words(a.emotion); return [e, a.delivery !== deliveryOf(e) && words(a.delivery), a.pace !== paceOf(e) && PACE[a.pace]].filter(Boolean).join(", "); }

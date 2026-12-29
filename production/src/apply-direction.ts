/** ერთჯერადი: script.json-ის ჩონჩხს ამატებს ემოციას, სივრცეს, პაუზებსა და ეფექტებს. შემდეგ script.json ხელით იცვლება. */
import fs from "node:fs";
import path from "node:path";
import type { CharacterId, Position, Script, SfxCue } from "./types.ts";

const file = path.resolve(import.meta.dirname, "../script.json");
const script: Script = JSON.parse(fs.readFileSync(file, "utf8"));

/* ── ემოცია: რეპლიკა → მოკლე სარეჟისორო მითითება (ინგლისურად, რადგან პროვაიდერები ასე უკეთ იგებენ) ── */
const E = `
001 brisk, conspiratorial, excited|002 fervent, pleading, breathless|003 laughing|004 lamenting, talkative|005 meaningful, proud|006 fervent, waving it off
007.1 calculating, lowering voice|007.3 matter-of-fact|008 sighing, resigned|009 firm, instructing, warning|010.1 hurried, grateful|010.3 anxious, sudden thought|011 brief, amused
012 fussing, unsure of the fancy word|013 correcting, patronising|014.1 adoring, self-deprecating|014.3 timid, circling around the subject|015 curt, puzzled|016 timid, apologetic|017 impatient|018 frightened, small
019 exasperated|020 bursting out, then anxious|021 scolding, confident|022 frightened, confessing, rambling|023 decisive, shooing|024 rushing off, flustered
025.2 peering, surprised, displeased|025.4 loud, falsely delighted|026 hearty, tired from the road|027 gushing welcome|028 weary, warm|029 polite, probing|030 hesitant, evasive|031 consoling, conventional|032 worldly, persistent
033 flattering|034 complaining comically, building up|035 kind, instructing|036 boasting, then prompting|037 dull, flat, shy|038 covering up quickly|039 indifferent, polite|040 earnest, tired
041 whispering, anxious|042 introducing, flustered at forgetting|043 prompting, a little hurt|044 embarrassed, laughing it off|045 ceremonious|046 sweet, purposeful
047 stiffly polite|048 polite, humble|049.1 polite|049.3 making conversation, proud|050 fervent praise|051 pompous, pleased|052 agreeing politely|053 pompous agreement|054 modest|055 boasting, swelling|056 dry politeness
057 boasting, carried away, then prompting daughter|058 flat, one word|059 quickly picking it up, boasting|060 dry politeness|061 boasting, then curious|062 heavy, curious|063 caught off guard, then blustering|064 sincere, heavy
065 blustering, recovering|066 bitter, quiet|067 forced cheerfulness|068.1 polite|068.3 sighing, wistful
069 kind, distracted|070.1 ordering gently|070.3 quiet, confiding, tired|071 obliging|072 tired, calling
073 giggling|074 scolding in a hushed voice|075 sulky, mocking|076.1 sharp hiss|076.3 anxious|077 calm|078 anxious|079 unconcerned|080 worried, gossiping|081 amused, incredulous|082 breathless, impressed|083 mocking, amused
084.1 dazed|084.3 confessing, laughing at herself|085.1 dry, ironic|085.3 warm at first, then sober and serious|086 nagging, pleading|087 snapping|088 nagging bitterly|089 soothing|090 despairing|091 soothing, hopeful|092 broken, disbelieving|093 encouraging, instructing|094 obedient, dry
095 warm, admiring, coaching|096.2 hushed alarm, excited|096.4 frantic whisper|097 composed, stage-ready|098 frantic, fussing|099 annoyed, hushed|100 firm, calming|101 praying in a whisper, trembling
102 beaming welcome|103 jovial, booming|104 gushing, charming|105 shy, minimal|106 weighty, approving|107 nostalgic, gushing|108 gossiping gravely|109 persuasive, sly|110 whispered delight, to herself|111 assured|112 dry, practical
113 whispered venom, to herself|114 stubborn, practical|115 persuasive, sweet|116 smiling, minimal|117 approving, laughing|118 persuasive, building|119 yielding, indulgent|120.1 playful|120.3 brisk, introducing in passing|120.5 playful, insisting
121 minimal, embarrassed|122 triumphant|123 teasing|124 grand, laughing
125 low, amused, knowing|126 flat, curious|127 low, cutting, amused
128 formal, self-important, just woken|129 recognising, friendly|130 delighted, embarrassed, then pompous|131 agreeing|132 pompous, weary of duty|133 agreeing|134 boasting, warming up|135 boasting back, savouring|136.1 boasting|136.3 self-satisfied, laughing
137 pompous, complaining happily|138.1 stoic|138.3 casual, probing|139 flat, deflated|140 hollow politeness|141 shrugging, blustering|142 blustering dignity|143 agreeing, hollow
144.2 hostess charm|144.4 teasing, tender|145 courteous|146 pleased|147 ordering loudly for show|148 politely annoyed|149 boasting|150 firm, sweet|151.1 insisting|151.3 whispering, conspiratorial|152 whispering, evasive|153 whispering, urgent|154 whispering, wary
155 whispering, eager|156 whispering, stalling|157 whispering, stubborn|158 whispering, cornered|159.1 cold politeness|159.3 muttering bitterly to himself|160 whispering, suspicious|161 dismissive|162 whispering, begging|163.1 brushing off|163.3 hostess charm
164 apologising grandly as if host|165 courteous, distracted|166.1 flirtatious on behalf of another|166.3 teasing, sly|167 smiling, minimal|168 kind, absent-minded|169 flat, quiet|170.1 gushing|170.3 mock scolding|170.5 fishing for a compliment|171 smiling, minimal
172.1 knowing, laughing|172.3 selling|173 ordering, eager|174 sweeping, playful|175 exploding, ashamed|176 smoothing over|177 scrambling to excuse her, scolding|178 reproachful|179 flustered, defending her|180.1 jovial, consoling|180.3 inviting
181 lively, organising|182 mouth full, pleased|183 casual|184 quiet, a small light|185 proud|186 bustling|187 defensive, flustered|188 dry, faintly pleased|189 offended|190 low, amused|191 flat|192 low, knowing
193 lively|194 whispering, alarmed|195 lively, commanding|196 whispering, hissing|197.2 close, selling|197.4 calling out|198 embarrassed|199 insisting, laughing|200 giving in, embarrassed|201 commanding, merry|202 whispering, panicking
203 hissing, then loudly cheering|204 approving|205 pushing, eager|206 sweetly poisonous|207 stubborn, instructing|208 muttering, contemptuous|209 urging, desperate|210 falsely sweet, stopping it|211 insisting|212 flat, final
213 cold|214 wounded, accusing|215 irritated|216 bitter|217 irritated|218 accusing, getting louder|219 furious, icy politeness|220 cold denial|221 furious, high|222 shocked, hushing|223 sarcastic, furious|224 defiant, stiff
225 accusing|226 defiant, challenging|227 horrified, pleading, hushed|228 storming off, shouting|229 blustering|230 stern, low|231 pleading and angry|232 indignant|233 accusing|234 exasperated
235 pouring out grievances|236 placating|237 defiant, desperate|238 giving up|239 bitter, shaking with anger|240.1 muttering, furious|240.3 instantly sweet|241 minimal
242.1 tender, inviting|242.3 sly, intimate, persuasive, building|243 embarrassed, stuck|244 pressing|245 awkward, blurting|246 shock, instantly covered with false joy|247 embarrassed
248 teasing|249 reproachful, sugar-coated|250 stunned|251 explaining, apologetic, smoothing|252 dry, cutting|253 weakly echoing|254 hurried farewell|255 icy courtesy|256 embarrassed farewell|257 hearty farewell|258 flat, defeated
259 seething|260 bitter, humiliated|261 bitter|262 desperate, sharp|263 desperate, cornered, then sarcastic|264 cutting|265 wailing, bitter|266 exhausted, pleading|267 despairing, building|268 defiant, broken|269 weeping with bitterness
270 flat, tired|271 practical, quiet|272.2 absent, then bitter|273 quiet reproach|274 bitter joke, half tender
275 polite, relieved|276 apologetic, tired|277 indignant, mocking|278 rising despair, exhausted, then breaking|279 quiet, hurt|280 tender|281 exasperated|282 quiet, dignified|283 bitter, then frightened for her|284 tender, consoling|285 grateful, quiet|286 calling out
287 conciliatory, dignified|288 stiff, softening|289 smoothing over|290 allied, chuckling bitterly|291 smug|292 ceremonious, hopeful against hope|293 kind, not believing it|294.1 cheerful at first, voice failing, then polite again|294.3 quiet prayer, weary
`.trim().split(/[|\n]/).map((x) => x.trim()).filter(Boolean);
const emotion = new Map(E.map((x) => { const i = x.indexOf(" "); return [x.slice(0, i), x.slice(i + 1)]; }));

/* ── სივრცე: მსმენელი სუფრასთან ზის. az 0 წინ, + მარცხნივ, − მარჯვნივ ── */
type Map7 = Partial<Record<CharacterId, Position>>;
const TABLE: Map7 = {
  osiko: { az: 0, dist: 1.5 }, marta: { az: 38, dist: 1.3 }, natalia: { az: 72, dist: 1.5 }, pelagia: { az: 105, dist: 1.2 },
  onisime: { az: -36, dist: 1.4 }, darispan: { az: -70, dist: 1.2 }, karozhna: { az: -112, dist: 1.6 },
};
const SEATS: Record<string, Map7> = {
  s01: { marta: { az: 25, dist: 1.3 }, pelagia: { az: -35, dist: 1.2 } },
  s02: { marta: { az: 35, dist: 1.4 }, darispan: { az: -25, dist: 1.4 }, karozhna: { az: -75, dist: 1.9 } },
  s03: { marta: { az: 25, dist: 1.5 }, darispan: { az: -40, dist: 1.4 }, pelagia: { az: 60, dist: 1.5 } },
  s04: { darispan: { az: -40, dist: 1.2 }, pelagia: { az: 45, dist: 1.2 }, karozhna: { az: -95, dist: 1.8 } },
  s05: { marta: { az: 10, dist: 1.8 }, darispan: { az: -40, dist: 1.2 } },
  s06: { pelagia: { az: 40, dist: 1.1 }, natalia: { az: -50, dist: 1.5 }, marta: { az: -5, dist: 1.4 } },
  s08: { onisime: { az: -28, dist: 0.9 }, osiko: { az: 22, dist: 1.1 } },
  s09: { onisime: { az: -5, dist: 1.3 }, darispan: { az: -60, dist: 1.2 } },
  s12: { marta: { az: 5, dist: 1.3 }, darispan: { az: -50, dist: 1.1 }, pelagia: { az: 60, dist: 1.1 } },
  s13: { marta: { az: 22, dist: 0.9 }, osiko: { az: -15, dist: 1.1 } },
  s15: { pelagia: { az: 45, dist: 1.1 }, natalia: { az: -45, dist: 1.2 } },
  s16: { darispan: { az: 20, dist: 1.1 }, karozhna: { az: -45, dist: 1.4 } },
  s17: { darispan: { az: 20, dist: 1.1 }, karozhna: { az: -50, dist: 1.2 }, marta: { az: 65, dist: 1.4 } },
  s18: { darispan: { az: 5, dist: 1.4 }, marta: { az: 55, dist: 1.4 }, pelagia: { az: -55, dist: 1.4 } },
};
/** ჩურჩული ყურთან: ყურსასმენის მთავარი ეფექტი */
const EAR_L: Position = { az: 98, dist: 0.32 }, EAR_R: Position = { az: -98, dist: 0.32 };
const PART_POS: Record<string, Position> = {
  "041": EAR_L, "101": { az: 85, dist: 0.5 }, "110": EAR_L, "113": EAR_L, "160": EAR_L, "162": EAR_L, "194": EAR_L, "196": EAR_L, "202": EAR_L,
  "151.3": EAR_R, "152": { az: -60, dist: 0.6 }, "153": EAR_R, "154": { az: -60, dist: 0.6 }, "155": EAR_R, "156": { az: -60, dist: 0.6 }, "157": EAR_R, "158": { az: -60, dist: 0.6 }, "159.3": { az: -100, dist: 0.7 },
  "190": { az: -30, dist: 0.6 }, "191": { az: 0, dist: 0.8 }, "192": { az: -30, dist: 0.6 }, "208": { az: 40, dist: 0.7 },
  "025.4": { az: -15, dist: 4.5, room: "balcony" }, "026": { az: -15, dist: 5, room: "balcony" }, "102": { az: -10, dist: 3.5, room: "balcony" }, "103": { az: -18, dist: 3.2 },
  "024": { az: -30, dist: 2.6 }, "072": { az: -20, dist: 3 }, "071": { az: -15, dist: 2.4 }, "228": { az: 50, dist: 2.2 }, "239": { az: -45, dist: 1.8 },
  "240.3": { az: -10, dist: 2.8 }, "241": { az: -12, dist: 4, room: "balcony" }, "269": { az: 35, dist: 1.8 }, "286": { az: 40, dist: 3 }, "294.3": { az: -8, dist: 3.6 },
};
/* ── პაუზები რეპლიკის წინ (მწ) ── */
const PAUSE: Record<string, number> = {
  "037": 900, "058": 700, "063": 900, "066": 700, "085.3": 900, "126": 700, "139": 1100, "140": 700, "176": 1300, "184": 700, "188": 800, "191": 500,
  "200": 700, "212": 900, "213": 1400, "220": 600, "229": 1300, "243": 900, "245": 700, "246": 1300, "250": 900, "253": 700, "259": 2000, "260": 900, "268": 700,
  "270": 1800, "271": 900, "272.2": 900, "274": 1100, "279": 1300, "282": 1100, "283": 1500, "285": 900, "288": 900, "293": 900, "294.3": 2600,
};
const OVERLAP: Record<string, number> = { "003": 250, "024": 200, "076.1": 300, "087": 250, "099": 200, "175": 350, "222": 300, "225": 250, "227": 300, "232": 200, "246": 0, "262": 150, "264": 250 };

/* ── ეფექტები: რემარკის ID → ხმები ── */
const door: Position = { az: -15, dist: 4 }, inner: Position = { az: 150, dist: 3 }, table: Position = { az: 5, dist: 0.8 };
const S = (sound: string, pos?: Position, o: Partial<SfxCue> = {}): SfxCue => ({ sound, pos, ...o });
const SFX: Record<string, SfxCue[]> = {
  "L010.2": [S("steps_quick", { az: -25, dist: 2.2 })], "L012.1": [S("door_creak", door, { under: true })], "L014.2": [S("steps_quick", { az: -25, dist: 2.4 })],
  "L024.2": [S("door_creak", door), S("steps_away", door), S("door_close", door)],
  "L025.1": [S("steps_in", { az: 20, dist: 2 })], "L025.3": [S("door_creak", door)],
  "L041.1": [S("door_creak", door), S("steps_two", { az: 10, dist: 3 }), S("door_close", door)], "L045.2": [S("bench", { az: -40, dist: 1.4 })],
  "L046.2": [S("steps_two", { az: 140, dist: 2.6 }), S("door_close", inner)],
  "L047.1": [S("spoon_table", { az: -30, dist: 1 }, { offsetMs: 900 })], "L049.2": [S("bench", { az: 45, dist: 1.2 })],
  "L071.2": [S("steps_in", { az: 145, dist: 2.6 })], "L072.2": [S("steps_two", inner), S("door_close", inner)],
  "L079.2": [S("cloth", { az: -50, dist: 1.6 })], "L096.1": [], "L096.3": [S("cloth", { az: -40, dist: 1.2 })], "L097.3": [S("steps_quick", { az: -5, dist: 2 }, { under: true })],
  "L098.3": [S("cloth", { az: -45, dist: 1.3 })], "L100.2": [S("door_creak", door), S("steps_two", door)], "L101.2": [S("window", { az: 70, dist: 1.2 })], "L101.4": [S("cloth", { az: 80, dist: 0.9 })],
  "L104.1": [S("steps_two", { az: -10, dist: 2.2 }), S("door_close", door)], "L109.2": [S("bench", { az: 0, dist: 1.5 })],
  "L120.2": [S("door_close", inner), S("steps_in", { az: -140, dist: 2 }, { under: true })], "L120.4": [S("bench", { az: -112, dist: 1.6 })],
  "L124.2": [S("steps_two", { az: 140, dist: 2.4 }), S("steps_in", { az: 150, dist: 3 }), S("door_close", inner)],
  "L125.1": [S("bench", { az: -28, dist: 1 }, { offsetMs: 500 })], "L138.2": [S("bench", { az: -60, dist: 1.2 }, { offsetMs: 300 })],
  "L144.1": [S("cloth_spread", table), S("plates", { az: 30, dist: 0.9 }), S("glass_set", { az: -20, dist: 0.8 })], "L146.2": [S("steps_in", { az: -20, dist: 1.4 })],
  "L151.2": [S("plates", { az: -80, dist: 1 }, { under: true })], "L163.2": [S("tea_pour", { az: 35, dist: 0.8 }), S("glass_set", { az: 10, dist: 0.8 })],
  "L166.2": [S("glass_set", { az: 5, dist: 0.9 }), S("spoon_stir", { az: 0, dist: 1.1 }, { under: true })], "L166.4": [S("glass_set", { az: 0, dist: 1 })],
  "L169.2": [S("steps_in", { az: 90, dist: 1.8 }, { under: true })], "L170.2": [S("plates", { az: 10, dist: 0.7 })], "L170.4": [S("cloth", { az: 40, dist: 1.2 })],
  "L173.2": [S("tea_pour", { az: -90, dist: 0.9 }), S("steps_in", { az: -70, dist: 1.2 }, { under: true })],
  "L174.2": [S("cup_break", { az: -45, dist: 1 }, { mark: "cup-break" })], "L175.3": [S("shards", { az: -45, dist: 1.1 })],
  "L180.2": [S("steps_in", { az: -60, dist: 1.4 }), S("bench", { az: -70, dist: 1.2 })], "L182.1": [S("spoon_table", { az: -36, dist: 1.1 })], "L186.2": [S("steps_two", { az: 140, dist: 2.4 })],
  "L195.2": [S("cloth", { az: 60, dist: 1.4 })], "L196.2": [S("garmon_dance_a", { az: -112, dist: 1.6 }, { under: true, mark: "dance", gainDb: -4 }), S("dance_steps_a", { az: 20, dist: 2.2 }, { under: true, gainDb: -8 })],
  "L197.3": [S("hold_dance_a")], "L201.2": [S("garmon_dance_b", { az: -112, dist: 1.6 }, { under: true, gainDb: -4 }), S("dance_steps_b", { az: 5, dist: 2.2 }, { under: true, gainDb: -8 })],
  "L203.2": [S("hold_dance_b"), S("steps_in", { az: 40, dist: 2 })],
  "L209.2": [S("garmon_squeak", { az: -112, dist: 1.4 })], "L210.2": [S("steps_two", door), S("door_creak", door)], "L212.2": [S("steps_quick", door), S("door_close", door)],
  "L219.1": [S("bench", { az: 60, dist: 1.1 })], "L228.2": [S("steps_quick", { az: 140, dist: 2.4 }), S("door_slam", inner)], "L239.2": [S("steps_quick", door), S("door_slam", door)],
  "L240.2": [S("steps_in", { az: -5, dist: 2 }), S("door_creak", door)], "L241.2": [S("steps_in", { az: -10, dist: 2 }), S("door_close", door)],
  "L242.2": [S("bench", { az: -15, dist: 1.1 })], "D001": [S("steps_two", { az: 20, dist: 2 }), S("steps_two", door), S("door_close", door)], "L258.2": [S("steps_two", inner), S("door_close", inner)],
  "L269.2": [S("steps_quick", { az: 140, dist: 2.4 }), S("door_slam", inner)], "L273.2": [S("steps_in", { az: -50, dist: 2 }), S("cloth", { az: 0, dist: 0.8 })],
  "L284.1": [S("cloth", { az: -40, dist: 1 })], "L286.1": [S("door_creak", inner)], "L294.2": [S("steps_two", door), S("door_creak", door)],
};
const AMB: Record<string, string> = { s01: "afternoon", s02: "afternoon", s03: "afternoon", s04: "afternoon", s05: "dusk", s06: "dusk_snore" };

for (const scene of script.scenes) {
  scene.ambience = AMB[scene.id] ?? "evening";
  const seats = { ...TABLE, ...SEATS[scene.id] };
  for (const item of scene.items) {
    if (item.type === "direction") { item.sfx = SFX[item.id]; continue; }
    const num = item.id.slice(1);
    item.pos = PART_POS[num] ?? seats[item.who];
    for (const p of item.parts) {
      const key = p.id.slice(1);
      const single = item.parts.filter((x) => "say" in x).length === 1;
      if ("say" in p) {
        p.emotion = emotion.get(key) ?? emotion.get(num);
        if (!p.emotion) throw new Error(`ემოცია აკლია: ${p.id}`);
        const pp = PART_POS[key]; if (pp) (p as { pos?: Position }).pos = pp;
        if (/whisper|hiss/.test(p.emotion)) p.aside = true;
        const pause = PAUSE[key] ?? (single || p === item.parts.find((x) => "say" in x) ? PAUSE[num] : undefined);
        if (pause) p.pauseBeforeMs = pause;
        const ov = OVERLAP[key] ?? (single ? OVERLAP[num] : undefined);
        if (ov) p.overlapMs = ov;
      } else {
        if (SFX[p.id]?.length) p.sfx = SFX[p.id];
        if (/სიჩუმ/.test(p.dir)) p.pauseMs = 2200;
      }
    }
  }
}
for (const k of Object.keys(SFX)) if (!JSON.stringify(script).includes(`"${k}"`)) throw new Error(`რემარკა არ არსებობს: ${k}`);

/* აშკარა ბეჭდვითი შეცდომის ერთადერთი შესწორება; ჩაწერილია docs/TEXT-CHANGES.md-ში */
for (const s of script.scenes) for (const i of s.items) if (i.type === "line") for (const p of i.parts) if ("say" in p && p.say.includes("ყმწვილს")) { p.original = p.say; p.say = p.say.replace("ყმწვილს", "ყმაწვილს"); }

fs.writeFileSync(file, JSON.stringify(script, null, 1) + "\n");
console.log("მზადაა");

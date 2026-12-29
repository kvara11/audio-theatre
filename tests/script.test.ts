/** სცენარი წყაროს ერთგულია: კლდიაშვილის ტექსტს არც აკლია და არც ემატება არაფერი */
import fs from "node:fs"; import { expect, it } from "vitest"; import type { Script } from "../production/src/types"; import { cer, judge, letters } from "../production/src/verify"; import { spoken } from "../production/src/store";
const s: Script = JSON.parse(fs.readFileSync("production/script.json", "utf8")), src = fs.readFileSync("production/source/wikisource-73131.txt", "utf8");
it("ყველა რეპლიკა და რემარკა წყაროში იმავე რიგით დგას და შუაში ტექსტი არ იკარგება", () => {
  const all = letters(src.slice(src.indexOf("<poem>"))); let at = 0, n = 0;
  const step = (id: string, text: string) => { const t = letters(text), i = all.indexOf(t, at), gap = all.slice(at, i); expect(i, id).toBeGreaterThanOrEqual(0); if (gap.length > 12) expect(gap, `${id} წინ გამოტოვებულია ტექსტი`).toMatch(/გამოსვლა|გამოეთხოვებიან/); at = i + t.length; };
  for (const sc of s.scenes) for (const it of sc.items) { if (it.type === "direction") { step(it.id, it.dir); continue; } for (const p of it.parts) { if ("say" in p) { step(p.id, p.original ?? p.say); n++; } else step(it.id, p.dir); } }
  expect(n).toBe(322); expect(all.slice(at)).toMatch(/^ფარდა/);
});
it("ID-ები უნიკალურია", () => { const ids = s.scenes.flatMap((x) => x.items.flatMap((i) => (i.type === "line" ? i.parts.map((p) => p.id) : [i.id]))); expect(new Set(ids).size).toBe(ids.length); });
it("ასოთა ცდომილება", () => { expect(cer("სად არის?", "სად არის")).toBe(0); expect(cer("აბგდ", "აბგ")).toBe(0.25); expect(judge("ხომ არაფერი დაგვიწყებია, ბოშო?", "ხომ არაფერი დაგვიწყებია ბოშო", 2.4).ok).toBe(true); expect(judge("ხომ არაფერი დაგვიწყებია, ბოშო?", "სულ სხვა რამე", 2.4).ok).toBe(false); });
it("წასაკითხ ტექსტში ტირე პაუზად იქცევა", () => expect(spoken("ბიძაშვილის - ედუკიას", "zonos")).toBe("ბიძაშვილის, ედუკიას"));
it("მონოლოგის დაყოფა ტექსტს არ კარგავს", async () => { const { chunks } = await import("../production/src/providers/zonos"); for (const sc of s.scenes) for (const it of sc.items) if (it.type === "line") for (const p of it.parts) if ("say" in p) { const c = chunks(p.say); expect(letters(c.join(""))).toBe(letters(p.say)); expect(Math.max(...c.map((x) => x.length))).toBeLessThan(360); } });

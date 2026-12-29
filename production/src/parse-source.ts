/**
 * ერთჯერადი: წყაროდან აწყობს script.json-ის ჩონჩხს მუდმივი ID-ებით.
 * თუ script.json უკვე არსებობს, აღარ გადააწერს (ID-ები მუდმივია). ძალით: --force
 */
import fs from "node:fs";
import path from "node:path";
import type { CharacterId, Part, Scene, Script } from "./types.ts";

const root = path.resolve(import.meta.dirname, "..");
export const NAMES: Record<string, CharacterId> = {
  "მართა": "marta", "პელაგია": "pelagia", "ნატალია": "natalia", "დარისპან": "darispan",
  "კაროჟნა": "karozhna", "ონისიმე": "onisime", "ოსიკო": "osiko",
};
const pad = (n: number, w = 3) => String(n).padStart(w, "0");

export function parse(raw: string): Scene[] {
  const start = raw.indexOf("გამოსვლა პირველი");
  const end = raw.indexOf("\nფარდა");
  const lines = raw.slice(start, end).split("\n").map((l) => l.trim()).filter((l) => l && l !== ".");
  const scenes: Scene[] = [];
  let scene!: Scene;
  let n = 0, d = 0;
  let cur: { id: string; who: CharacterId; buf: string } | null = null;
  const flush = () => {
    if (!cur) return;
    const parts: Part[] = [];
    let k = 0;
    for (const m of cur.buf.matchAll(/\(([^)]*)\)\.?|([^()]+)/g)) {
      const id = () => `${cur!.id}.${++k}`;
      if (m[1] !== undefined) parts.push({ id: id(), dir: m[1].trim() });
      else if (/[ა-ჰ]/.test(m[2])) parts.push({ id: id(), say: m[2].trim() });
    }
    scene.items.push({ type: "line", id: cur.id, who: cur.who, parts });
    cur = null;
  };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (l.startsWith("გამოსვლა ")) {
      flush();
      scene = { id: `s${pad(scenes.length + 1, 2)}`, title: l, present: "", items: [] };
      scenes.push(scene);
      if (scenes.length === 1) scene.setting = lines[++i];
      scene.present = lines[++i];
      continue;
    }
    const m = l.match(/^([ა-ჰ]+)\s*(\([^)]*\)\.?)?$/);
    if (m && NAMES[m[1]]) {
      flush();
      cur = { id: `L${pad(++n)}`, who: NAMES[m[1]], buf: m[2] ? m[2] + " " : "" };
      continue;
    }
    if (cur && l.startsWith("(") && l.endsWith(").") && /[ა-ჰ]/.test(cur.buf.replace(/\([^)]*\)/g, ""))) {
      flush();
      scene.items.push({ type: "direction", id: `D${pad(++d)}`, dir: l.replace(/^\(|\)\.$/g, "") });
      continue;
    }
    if (!cur) throw new Error(`რეპლიკა მოქმედი პირის გარეშე: ${l}`);
    cur.buf += (cur.buf ? " " : "") + l;
  }
  flush();
  return scenes;
}

if (process.argv[1] === import.meta.filename) {
  const out = path.join(root, "script.json");
  if (fs.existsSync(out) && !process.argv.includes("--force")) { console.error("script.json უკვე არსებობს; ID-ები მუდმივია."); process.exit(1); }
  const file = "source/wikisource-73131.txt";
  const script: Script = {
    version: 1, title: "დარისპანის გასაჭირი", subtitle: "სურათი ერთ მოქმედებად", author: "დავით კლდიაშვილი",
    source: { url: "https://ka.wikisource.org/w/index.php?title=დარისპანის_გასაჭირი&oldid=73131", revision: 73131, file },
    scenes: parse(fs.readFileSync(path.join(root, file), "utf8")),
  };
  fs.writeFileSync(out, JSON.stringify(script, null, 1) + "\n");
  const items = script.scenes.flatMap((s) => s.items);
  const says = items.flatMap((i) => (i.type === "line" ? i.parts : [])).filter((p) => "say" in p);
  console.log(`${script.scenes.length} გამოსვლა, ${items.filter((i) => i.type === "line").length} რეპლიკა, ${says.length} სათქმელი ნაწილი, ${says.reduce((a, p) => a + ("say" in p ? p.say.length : 0), 0)} ნიშანი`);
}

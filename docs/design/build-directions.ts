/** სამი ვიზუალური მიმართულების ესკიზი → docs/design/*.html და *.png. გაშვება: npx tsx docs/design/build-directions.ts */
import fs from "node:fs"; import path from "node:path"; import { chromium } from "playwright";
import { band, motifSvg, PALETTE as P } from "../../src/design/motifs.ts";
const dir = import.meta.dirname, nm = path.resolve(dir, "../../node_modules");
const fonts = `@font-face{font-family:S;src:url(file://${nm}/@fontsource-variable/noto-serif-georgian/files/noto-serif-georgian-georgian-standard-normal.woff2);font-weight:100 900;font-stretch:62.5% 100%}@font-face{font-family:N;src:url(file://${nm}/@fontsource-variable/noto-sans-georgian/files/noto-sans-georgian-georgian-standard-normal.woff2);font-weight:100 900;font-stretch:62.5% 100%}${[400, 500, 700].map((w) => `@font-face{font-family:F;font-weight:${w};src:url(file://${nm}/@fontsource/firago/files/firago-georgian-${w}-normal.woff2)}@font-face{font-family:F;font-weight:${w};src:url(file://${nm}/@fontsource/firago/files/firago-latin-${w}-normal.woff2);unicode-range:U+20-7E}`).join("")}*{margin:0;box-sizing:border-box}body{width:390px;height:844px;overflow:hidden;position:relative;font-family:F}`;
const page = (css: string, body: string) => `<!doctype html><html lang="ka"><meta charset="utf-8"><style>${fonts}${css}</style><body>${body}</body></html>`;

/* A. ლურჯი სუფრა */
const seat = (i: number, n: number, r: number) => { const a = Math.PI / 2 + ((i + 1) * 2 * Math.PI) / (n + 1); return [150 + r * Math.cos(a), 150 + r * Math.sin(a)]; };
const A = page(`body{background:${P.lila};color:${P.linen}}.t{font:900 55px/1 S;font-stretch:62.5%;padding:0 22px;letter-spacing:-.5px}.b{background:${P.tea};color:${P.night};font:700 18px F;padding:16px;margin:0 22px;text-align:center}`,
`<svg width="390" height="76" style="display:block">${band(390, 76, ["hen", "glass", "fish", "cutlery"], P.lila, P.linen)}</svg>
<div style="padding:20px 22px 8px;font:500 17px F">დავით კლდიაშვილი</div><div class="t">ᲓᲐᲠᲘᲡᲞᲐᲜᲘᲡ<br>ᲒᲐᲡᲐᲭᲘᲠᲘ</div>
<svg viewBox="0 0 300 300" width="330" style="display:block;margin:10px auto 0"><circle cx="150" cy="150" r="82" fill="none" stroke="${P.linen}" stroke-width="1.5" stroke-dasharray="3 5"/>${Array.from({ length: 7 }, (_, i) => { const [x, y] = seat(i, 7, 112); return motifSvg("glass", x - 22, y - 22, 44, P.lila, P.linen); }).join("")}<circle cx="150" cy="262" r="24" fill="none" stroke="${P.tea}" stroke-width="2.5" stroke-dasharray="5 4"/>
<text x="150" y="146" text-anchor="middle" fill="${P.linen}" style="font:700 21px F">პრემიერა</text><text x="150" y="172" text-anchor="middle" fill="${P.washed}" style="font:500 15px F">ცხრა საღამოში</text></svg>
<div style="text-align:center;font:500 16px F;color:${P.linen};margin:4px 0 14px">მერვე ადგილი შენია</div><div class="b">დაიკავე ადგილი</div>`);

/* B. გზა */
const B = page(`body{background:#39443a;color:#f0d873}.t{position:absolute;left:22px;top:54px;font:800 58px/1 N;font-stretch:62.5%}`,
`<svg width="390" height="844" style="position:absolute;inset:0"><rect width="390" height="844" fill="#4d5a55"/><circle cx="292" cy="318" r="46" fill="#f0d873"/><path d="M0 390 C70 330 130 352 200 330 S330 300 390 340 V844 H0Z" fill="#35423a"/><path d="M0 470 C90 420 180 452 260 424 S360 410 390 420 V844 H0Z" fill="#26312b"/><path d="M250 428 C236 470 330 492 300 548 C262 620 60 610 74 716 C80 770 170 800 210 844 H390 C330 800 196 764 206 716 C222 650 372 640 352 548 C344 500 262 470 262 426Z" fill="#a89a6c"/>
<g fill="#121a16"><path d="M176 560 c0-9 4-15 10-15 s10 6 10 15 l5 34 h-7 l-2 26 h-5 l-1-22 l-3 22 h-5 l-1-26 h-6Z"/><circle cx="186" cy="538" r="8"/><path d="M178 536 q8-14 17 0 l6 14 q-16-6 -27 1Z"/><path d="M128 584 c0-8 4-13 9-13 s9 5 9 13 l7 36 h-32Z"/><circle cx="137" cy="565" r="7"/><path d="M129 563 q8-11 16 1 l2 12 q-10-5-20 0Z"/></g></svg>
<div class="t">დარისპანის<br>გასაჭირი</div><div style="position:absolute;left:22px;top:186px;font:500 17px F">დავით კლდიაშვილი</div><div style="position:absolute;left:22px;right:22px;bottom:34px;background:#f0d873;color:#121a16;font:700 18px F;padding:16px;border-radius:40px;text-align:center">გამოჰყევი გზას</div><div style="position:absolute;right:22px;bottom:118px;font:500 16px F;color:#121a16">ჭიშკრამდე ცხრა დღეა</div>`);

/* C. გარმონი */
const pleat = Array.from({ length: 13 }, (_, i) => `<path d="M${i * 30} 0 h15 v844 h-15Z" fill="${i % 2 ? "#6d1026" : "#7f1730"}"/><path d="M${i * 30 + 15} 0 h15 v844 h-15Z" fill="${i % 2 ? "#470817" : "#53091c"}"/>`).join("");
const C = page(`body{background:#470817;color:#f3e9ef}`, `<svg width="390" height="844" style="position:absolute;inset:0">${pleat}<rect y="250" width="390" height="214" fill="#1c0a12"/><g>${Array.from({ length: 9 }, (_, i) => `<rect x="${20 + i * 39.5}" y="640" width="33" height="120" rx="16" fill="#f3e9ef"/>${i % 7 !== 2 && i % 7 !== 6 ? `<circle cx="${56 + i * 39.5}" cy="628" r="11" fill="#1c0a12" stroke="#c9a24b" stroke-width="2"/>` : ""}`).join("")}</g></svg>
<div style="position:absolute;top:278px;left:0;right:0;text-align:center;font:900 57px/1.05 S;font-stretch:62.5%">დარისპანის<br>გასაჭირი</div><div style="position:absolute;top:418px;left:0;right:0;text-align:center;font:500 17px F">დავით კლდიაშვილი</div><div style="position:absolute;top:560px;left:0;right:0;text-align:center;font:700 19px F">დააჭირე და მოისმინე პირველი ჰანგი</div>`);

const b = await chromium.launch({ channel: "chrome" }), pg = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
for (const [n, h] of [["a-lurji-supra", A], ["b-gza", B], ["c-garmoni", C]] as const) { const f = path.join(dir, n + ".html"); fs.writeFileSync(f, h.replaceAll(`file://${nm}`, "../../node_modules")); await pg.goto("file://" + f); await pg.evaluate(() => document.fonts.ready); await pg.screenshot({ path: path.join(dir, n + ".png") }); }
await pg.setViewportSize({ width: 1230, height: 884 });
await pg.setContent(`<body style="margin:20px;display:flex;gap:10px;background:#ddd">${["a-lurji-supra", "b-gza", "c-garmoni"].map((n) => `<img width=390 src="data:image/png;base64,${fs.readFileSync(path.join(dir, n + ".png")).toString("base64")}">`).join("")}`);
await pg.screenshot({ path: path.join(dir, "directions.png") }); await b.close();

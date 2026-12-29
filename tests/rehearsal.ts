/**
 * გენერალური რეპეტიცია: ერთი პრემიერა ყველასთვის. ნამდვილი სერვერი, ნამდვილი Chrome და მოკლე სატესტო ხმა.
 * ბილეთი → ფოიე → ფარდა → დაგვიანება → პაუზა → ქსელის გათიშვა → არასწორი საათი → ფინალი → ტაში → მეტრიკები.
 * გაშვება: npm run build && npm run rehearsal. ყიდვასა და თავისუფალ მოსმენას tests/visit.ts ამოწმებს, ერთდროულად შეიძლება
 */
import fs from "node:fs"; import path from "node:path"; import type { Page } from "playwright"; import { buildId, shots, sleep, stage } from "./stage.ts";
const DUR = 60, LEAD = 36; let T = 0;
const { U, root, check, person, buy, code, end, enter: enterAny } = await stage({ name: "rehearsal", port: 3190, dur: DUR, breakAt: 40, opens: () => new Date((T = Date.now() + LEAD * 1000)).toISOString() });
/** ხმის წამი მინუს დარბაზის წამი */
const drift = async (p: Page) => { const a = Date.now(), t = await p.evaluate(() => { const x = (window as any).__a.at(-1) as HTMLAudioElement; return { t: x.currentTime, paused: x.paused }; }), b = Date.now(); return { ...t, d: t.t - ((a + b) / 2 - T) / 1000 }; };
const until = (sec: number) => sleep(Math.max(0, T + sec * 1000 - Date.now()));
try {
  /* 1. ფარდამდე */
  const A = `/api/plays/darispani/audio/${buildId}`, files = [`${A}/binaural/master.m3u8`, `${A}/stereo/mid/seg_0000.m4s`, `${A}/download/binaural.m4a`, "/api/plays/darispani/timeline"];
  const before = await Promise.all(files.map((f) => code(f))); check("ფარდამდე ხმა და ტექსტი პირდაპირი ბმულითაც დაკეტილია", before.every((c) => c === 403), before.join(" "));
  check("გარეთ გასვლის ბმული არ მუშაობს", [403, 404].includes(await code(`${A}/..%2f..%2frelease.json`)));
  const a = await person("ანა", { mobile: true }), wrong = await person("არასწორი საათი", { clock: 3 * 86_400_000 + 7_000_000 }), crowd = await Promise.all(Array.from({ length: 6 }, (_, i) => person(`მსმენელი ${i + 1}`)));
  const all0 = [a, wrong, ...crowd], tokens = await Promise.all(all0.map((x, i) => buy(x.ctx, "darispani", `m${i}@example.com`))), tk = { token: tokens[0] }; check("რვავემ ბილეთი იყიდა", new Set(tokens).size === 8);
  check("ბილეთიც ვერ ხსნის ხმას ფარდამდე", (await code(files[0], a.ctx)) === 403);
  await a.page.goto(`${U}/bileti/${tk.token}`); await a.page.screenshot({ path: `${shots}/1-ticket.png` }); const ics = await a.page.request.get(`${U}/api/tickets/${tk.token}/ics`), itext = await ics.text(); check("კალენდრის ფაილი", ics.ok() && itext.includes("BEGIN:VEVENT") && itext.includes(new Date(T).toISOString().replace(/[-:]/g, "").slice(0, 15)));
  await a.page.goto(`${U}/darispani/foie`); await a.page.waitForSelector(".bells"); await a.page.screenshot({ path: `${shots}/2-foyer.png`, fullPage: true }); await a.page.click(".foyer-head .btn[href='/darispani/darbazi']");
  const enter = (p: Page) => enterAny(p, "darispani");
  await Promise.all([a, wrong, ...crowd].map((x) => enter(x.page))); await a.page.waitForTimeout(500); check("ფარდამდე შესული ელოდება", Date.now() < T && (await a.page.locator(".hall-door .btn").count()) === 0); await a.page.screenshot({ path: `${shots}/3-waiting.png` });
  /* 2. ფარდა */
  await until(6); const all = await Promise.all([a, wrong, ...crowd].map((x) => drift(x.page))), ds = all.map((x) => x.d); check("8 მსმენელს ერთად დაეწყო", all.every((x) => !x.paused && Math.abs(x.d) < 0.8), `ცდომილება წამებში: ${ds.map((d) => d.toFixed(2)).join(" ")}`); const fake = await wrong.page.evaluate(() => Date.now()); check("არასწორი საათი (3 დღით წინ) ხელს არ უშლის", fake - Date.now() > 2 * 86_400_000 && !all[1].paused && Math.abs(all[1].d) < 0.8, all[1].d.toFixed(2));
  await a.page.screenshot({ path: `${shots}/4-hall.png` }); await crowd[0].page.screenshot({ path: `${shots}/4-hall-desktop.png` });
  check("პრემიერის დროს გადახვევა არ არის", (await a.page.locator("input[type=range]").count()) === 0 && (await a.page.locator(".extras").count()) === 0); check("პრემიერის დროს ჩამოტვირთვა დაკეტილია", (await code(files[2], a.ctx)) === 403);
  const t0 = (await drift(crowd[5].page)).t; await crowd[5].page.locator("body").press("ArrowRight"); await sleep(400); check("ისრებიც არ გადაახვევს", (await drift(crowd[5].page)).t - t0 < 2);
  check("უბილეთოს ხმა პრემიერის დროსაც არ ეძლევა", (await code(files[0])) === 402 && (await code(files[3])) === 402 && (await code(files[0], a.ctx)) === 200);
  /* 3. დაგვიანება, პაუზა, ქსელი */
  await until(11); const late = await person("დაგვიანებული", { mobile: true }); await buy(late.ctx, "darispani", "late@example.com"); await late.page.goto(`${U}/darispani/darbazi`); await late.page.screenshot({ path: `${shots}/5-late.png` }); await enter(late.page); await sleep(5000); const l = await drift(late.page); check("დაგვიანებული იქ ხვდება, სადაც დარბაზია", !l.paused && Math.abs(l.d) < 1, l.d.toFixed(2));
  await crowd[1].page.click("button.play"); await crowd[2].page.click("button.play"); const cut = crowd[3]; await cut.ctx.setOffline(true); await sleep(9000); const dc = await drift(cut.page); check("ქსელის 9-წამიანი გათიშვა არ ისმის", !dc.paused && Math.abs(dc.d) < 1, dc.d.toFixed(2)); await cut.ctx.setOffline(false);
  await crowd[1].page.click("button.play"); await crowd[1].page.waitForSelector(".choice"); await crowd[1].page.screenshot({ path: `${shots}/6-choice.png` }); await crowd[1].page.click(".choice .btn:not(.quiet)"); await crowd[2].page.click("button.play"); await crowd[2].page.click(".choice .btn.quiet"); await sleep(2500);
  const c1 = await drift(crowd[1].page), c2 = await drift(crowd[2].page); check("პაუზის შემდეგ: დარბაზს დაეწია", !c1.paused && Math.abs(c1.d) < 1, c1.d.toFixed(2)); check("პაუზის შემდეგ: საკუთარი ადგილიდან გააგრძელა", !c2.paused && c2.d < -7, c2.d.toFixed(2));
  await crowd[2].page.locator(".note .link").click(); await sleep(1500); const c3 = await drift(crowd[2].page); check("მოგვიანებითაც შეუძლია დაეწიოს", Math.abs(c3.d) < 1, c3.d.toFixed(2));
  await until(46); await a.page.screenshot({ path: `${shots}/7-broken-glass.png` }); const mid = await Promise.all([a, wrong, cut, crowd[4]].map((x) => drift(x.page))); check("46-ე წამზე დარბაზი ისევ ერთადაა", mid.every((x) => Math.abs(x.d) < 0.8), mid.map((x) => x.d.toFixed(2)).join(" "));
  /* 4. ფინალი */
  await a.page.waitForURL("**/finali", { timeout: 30_000 }); await sleep(800); check("ბოლოს ფინალი იხსნება", true, `${((Date.now() - T) / 1000).toFixed(1)} წმ`); for (let i = 0; i < 5; i++) await a.page.click("button.clap"); await sleep(3000);
  const ap = (await (await fetch(`${U}/api/plays/darispani/applause`)).json()) as { total: number }; check("ტაში დაითვალა ზუსტად", ap.total === 5, ap.total); await a.page.screenshot({ path: `${shots}/8-finale.png`, fullPage: true });
  await a.page.fill("#fb", "რეპეტიციის შთაბეჭდილება"); await a.page.click(".feedback .btn"); await a.page.waitForSelector(".feedback [role=status]"); check("შთაბეჭდილება გაიგზავნა", (await a.page.locator("#fb").count()) === 0);
  /* 6. კულისები */
  const ad = await person("ადმინი"); await ad.page.goto(`${U}/kulisebi`); await ad.page.fill("input[type=password]", "rehearsal"); await ad.page.keyboard.press("Enter"); await sleep(800); await ad.page.goto(`${U}/kulisebi?p=darispani`); await ad.page.screenshot({ path: `${shots}/11-metrics.png`, fullPage: true }); const tab = (await ad.page.locator("table").first().innerText()).replace(/\s+/g, " "); check("მეტრიკებში ცხრავე მსმენელი ერთხელ ითვლება და ყველა ბოლომდეა", /მოვიდა \(ყველა\) 9/.test(tab) && /ბოლომდე 9/.test(tab), tab);
  const box = path.join(root, "data/outbox"); check("წერილები მხოლოდ საქაღალდეში დაიწერა, არავის გაეგზავნა", fs.existsSync(box) && fs.readdirSync(box).some((f) => f.includes("ticket")), fs.existsSync(box) ? fs.readdirSync(box).join(" ") : "");
} catch (e) { check("რეპეტიცია ბოლომდე მივიდა", false, String(e).slice(0, 600)); }
await end("გენერალური რეპეტიცია");

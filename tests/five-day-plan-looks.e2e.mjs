// Browser test of the three looks: real page + real sync handler; Google and Redis are faked.
// Run: PUBLIC_GOOGLE_CLIENT_ID=ours.apps.googleusercontent.com node tools/build.mjs five-day-plan
//      NODE_PATH=$(npm root -g) node tests/five-day-plan-looks.e2e.mjs
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url), { chromium, devices } = require("playwright");
Object.assign(process.env, { PUBLIC_GOOGLE_CLIENT_ID: "ours.apps.googleusercontent.com", KV_REST_API_URL: "https://redis.test", KV_REST_API_TOKEN: "t", REFLECTION_EMAILS: "owner@example.com" });
const { makeHandler } = await import("../api/five-day-plan.js"), F = require("../books/five-day-plan/src/fiveday.cjs");
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), ".."), html = fs.readFileSync(path.join(ROOT, "dist/five-day-plan/index.html"), "utf8");
if (!html.includes('"ours.apps.googleusercontent.com"')) throw new Error("Build with PUBLIC_GOOGLE_CLIENT_ID=ours.apps.googleusercontent.com first");
const TOKENS = Object.fromEntries(["owner", "guest"].map(n => [n, "h." + Buffer.from(JSON.stringify({ email: n + "@example.com", given_name: n })).toString("base64url") + ".s"])), db = new Map();
const handler = makeHandler(async (url, o = {}) => {
  if (url.includes("tokeninfo")) { const tk = decodeURIComponent(url.split("id_token=")[1]), who = Object.keys(TOKENS).find(k => TOKENS[k] === tk); return { ok: !!who, json: async () => ({ aud: process.env.PUBLIC_GOOGLE_CLIENT_ID, iss: "accounts.google.com", sub: who, email: who + "@example.com", email_verified: "true", exp: String(Math.floor(Date.now() / 1000) + 3600) }) }; }
  const [c, k, v] = JSON.parse(o.body), result = c === "GET" ? db.get(k) ?? null : c === "SET" ? (db.set(k, v), "OK") : (db.delete(k), 1);
  return { ok: true, json: async () => ({ result }) };
});
const server = http.createServer((q, r) => { if (q.url.split("?")[0] === "/api/five-day-plan") return handler(q, r); if (q.url.startsWith("/api/")) { r.statusCode = 503; return r.end("{}"); } r.setHeader("Content-Type", "text/html"); r.end(html); }).listen(0);
const base = `http://127.0.0.1:${server.address().port}/five-day-plan/`, expect = (c, m) => { if (!c) throw new Error("FAILED: " + m); }, step = n => console.log("✓", n);
// Began four weeks ago; reflections on days 1, 2 and 3.
const start = F.iso(F.addDays(F.nextSunday(new Date()), -28)), plan = JSON.stringify(F.cleanState({ start, nt: 1, on: true, st: 1, days: { 0: { done: true, note: "God spoke into the dark", t: 1 }, 1: { note: "Noah obeyed", t: 1 }, 2: { note: "Third day words", t: 1 } } }));
const saved = who => JSON.parse(db.get("five-day-plan:" + who));
const browser = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] }), errors = [];
async function open(who, opts, at) {
  const { defaultBrowserType, ...o } = opts, c = await browser.newContext({ reducedMotion: "reduce", ...o, permissions: ["microphone"] });
  if (at) await c.clock.setFixedTime(at);
  await c.route("https://accounts.google.com/gsi/client", r => r.fulfill({ contentType: "text/javascript", body: `window.google={accounts:{id:{initialize(o){this.cb=o.callback},prompt(){setTimeout(()=>this.cb({credential:${JSON.stringify(TOKENS[who])}}),30)},renderButton(){},disableAutoSelect(){}}}};` }));
  if (!process.env.FONTS) await c.route("https://fonts.googleapis.com/**", r => r.abort()); // FONTS=1: the real fonts, for measuring
  const p = await c.newPage(); p.setDefaultTimeout(9000); p.on("pageerror", e => errors.push(e.message)); await p.goto(base); return p;
}
const lookOf = p => p.evaluate(() => document.documentElement.dataset.look || "0"), fits = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const pick = async (p, n) => { await p.click("#lkBtn"); await p.click('#lkSheet button[data-pg="look"]'); await p.click(`#lkSheet [data-look="${n}"]`); };
const order = p => p.evaluate(() => [...document.querySelectorAll("#v-plan [id]")].map(e => e.id).filter(id => !/^lk/.test(id)).join(" "));
const noWide = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
try {
  db.set("five-day-plan:owner", plan); db.set("five-day-plan:guest", plan);
  const g = await open("guest", devices["iPhone 13"]); await g.waitForFunction(() => /guest/i.test(document.getElementById("acct").textContent)); await g.waitForSelector("#today h2");
  expect(await lookOf(g) === "0" && !(await g.isVisible("#lkBtn")) && !(await g.locator("#lkBack button").count()) && await g.isVisible("#setup") && await g.locator("#tabbar button").count() === 2, "others keep today's design and see no switch");
  await g.context().close(); step("another signed-in reader keeps the current design, with no switch");

  for (const [name, opts] of [["phone", devices["iPhone 13"]], ["desktop", { viewport: { width: 1200, height: 900 } }]]) {
    db.set("five-day-plan:owner", plan);
    const p = await open("owner", opts); await p.waitForSelector("#lkBtn:visible"); expect(await lookOf(p) === "1", "the owner starts on look 1");
    await pick(p, 0); expect(await lookOf(p) === "0" && await p.isVisible("#setup"), "back to the current design");
    expect(!(await p.locator(".lkf").count()) && await p.locator("#tabbar button").count() === 2, "the current design is put back whole");
    const before = await order(p);
    // The current design keeps a way back to the looks.
    await p.click("#acct"); await p.click('#lkBack [data-look="1"]'); expect(await lookOf(p) === "1", "back to a look from the account menu");
    await pick(p, 0); const nav = await p.evaluate(() => [...document.querySelectorAll(".wrap>nav:not(.tabbar)>*")].map(e => e.getBoundingClientRect()).filter(b => b.width && (b.left < 0 || b.right > innerWidth)).length);
    expect(await p.isVisible("#lkBtn") && !nav && await fits(p), "the menu button stays in the current design, and the top bar fits: " + nav);
    await p.click("#lkBtn"); expect(await p.isVisible("#lkBack"), "it opens the menu with the looks"); await p.click("#lkBtn"); expect(!(await p.isVisible("#lkBack")), "and closes it");
    await p.click("#lkBtn"); await p.click('#lkBack [data-look="1"]'); expect(await lookOf(p) === "1", "back to a look from the menu button");
    for (const L of [1, 2, 3]) {
      await pick(p, L); expect(await lookOf(p) === String(L) && await p.locator("#tabbar button").count() === 3 && await fits(p), "look " + L + " opens with three tabs");
      const was = await p.locator('#today .ck.on[data-part="o"], #today [data-part="o"][aria-pressed="true"], #today [data-part="o"][aria-checked="true"]').count();
      await p.click('#today [data-part="o"]'); const now = await p.locator('#today .ck.on[data-part="o"], #today [data-part="o"][aria-pressed="true"], #today [data-part="o"][aria-checked="true"]').count();
      expect(was !== now, `look ${L}: ticking a reading`);
      { // one tick for each chapter: reading goes on at the next one, and the last chapter ticks the whole reading
        const big = '#today .chr[data-part="o"]', chip = k => `#today .chn[data-l="o"][data-k="${k}"]`, on = s => p.locator(s).getAttribute("aria-checked"); if (await on(big) === "true") await p.click(big);
        const n = await p.locator('#today .chn[data-l="o"]').count(), nums = await p.locator('#today .chn[data-l="o"] .num').allInnerTexts(); expect(n > 1, "chapters to tick: " + n);
        await p.click(chip(0)); const href = await p.locator("#readBtn, a.kread").first().getAttribute("href"); expect(await on(chip(0)) === "true" && await on(big) === "false" && href.includes("." + nums[1] + "."), `look ${L}: Read goes on at chapter ${nums[1]}: ${href}`);
        await p.reload(); await p.waitForSelector(chip(0)); expect(await on(chip(0)) === "true" && await on(chip(1)) === "false", `look ${L}: the chapter stays ticked`);
        for (let k = 1; k < n; k++) await p.click(chip(k)); expect(await on(big) === "true", `look ${L}: all chapters make the reading read`);
        if (L === 3) { await p.click(big); expect(await on(big) === "false" && await on(chip(0)) === "false" && await fits(p), "look 3: the check on the finished card makes the reading unread"); }
        else { await p.click(chip(n - 1)); expect(await on(big) === "false" && await on(chip(0)) === "true" && await fits(p), `look ${L}: one chapter can be taken back`); } await p.click(big); expect(await on(chip(n - 1)) === "true", `look ${L}: the big circle ticks them all`); if (was === 0) await p.click(big);
      }
      await p.click("[data-kpen] >> nth=0"); expect(await p.isVisible("#today .rich"), `look ${L}: the invitation opens the writing box`);
      await p.click('#today [data-a="vDone"]'); expect(!(await p.locator("#today .rich").count()), `look ${L}: Done closes an empty box`);
      await p.click('#tabbar [data-v="journal"]'); await p.click('#jFold [data-fd="bible"]'); if (L === 3) { await p.click('[data-jb][aria-pressed="true"]'); expect(!(await p.locator('[data-jb][aria-pressed="true"]').count()), "look 3: tapping the chosen book again shows every book"); }
      if (L === 2) for (let n = 0; n < 3 && !(await p.locator('.ke[data-rk="1"]').count()); n++) await p.click(".kcal .kstep >> nth=0");
      await p.click('#journal :is([data-rk="1"],[data-co="1"]) >> nth=-1'); expect((await p.textContent("#reader")).includes("Noah obeyed"), `look ${L}: the reader opens that reflection`);
      await p.click("#rPrev"); expect((await p.textContent("#reader")).includes("God spoke into the dark"), `look ${L}: earlier reflection`); await p.click("#rX");
      await p.click("#kFind"); await p.fill("#jq", "noah"); await p.waitForFunction(() => document.querySelectorAll("#journal :is([data-rk],[data-co])").length === 1); await p.click("#kFind");
      await p.click('#tabbar [data-v="plan"]'); for (const id of ["books", "life", "week", "year", "days"]) if (!(await p.locator(`[data-lk="${id}"][open]`).count())) await p.click(`[data-lk="${id}"]>summary`);
      expect(await p.isVisible("#weeks") && await fits(p), `look ${L}: every plan section opens`); await p.click('#tabbar [data-v="today"]');
    }
    await pick(p, 1); await p.click("[data-kmic] >> nth=0"); await p.waitForSelector("[data-a=vStop]"); step(name + ": three looks: tick, journal, search, reader, plan; the round microphone records");
    await p.reload(); expect(await lookOf(p) === "1", "the look is remembered at once"); await p.waitForSelector("#today h2");
    await pick(p, 0); expect(await order(p) === before, "after all looks, the current design is still whole");
    expect(["0", "1", "2"].every(d => saved("owner").days[d].note === JSON.parse(plan).days[d].note), "no reflection changed"); await p.context().close(); step(name + ": switching back restores the current design and changes no words");
  }
  // Each text starts from its own language's side, whatever language the page is in, even when it opens with a word of the other one.
  for (const [lang, L] of ["en", "ar"].flatMap(l => [0, 1, 2, 3].map(n => [l, n]))) {
    const c = await browser.newContext({ ...devices["iPhone 13"], defaultBrowserType: undefined, reducedMotion: "reduce" }); await c.route(/^https:/, r => r.abort());
    const hash = s => { let h = 5381; for (const x of s) h = (h * 33 ^ x.codePointAt(0)) >>> 0; return h.toString(36) + "-" + s.length; };
    const V = { code: "GEN", ch: 1, from: 1, to: 1, en: "Genesis", ar: "التكوين", text: "" };
    const mk = (l, T, w) => ({ lang: l, title: T, passage: l === "ar" ? "تكوين 1" : "Genesis 1", saw: [w + " " + w], me: [w], verses: [V], src: hash(w), added: [], checked: true, study: { lang: l, checked: true, title: T, principle: w, question: w, sections: [{ heading: T, verse: V, observation: w, points: [w], apply: w }], live: [{ word: T, text: w }] } });
    const AR = "Genesis بيقول إن ربنا مش مستعجل في البنا بتاعه وكان بيشتغل يوم بيوم", EN = "الله is never in a hurry when He builds, and He worked one day at a time", S = JSON.parse(plan);
    S.start = F.iso(F.nextSunday(new Date())); S.days = { 0: { done: true, note: AR, sn: "a".repeat(24), t: 2, more: { 1: { note: EN, sn: "b".repeat(24) }, 2: { note: AR + " النهارده" } } } };
    const p = await c.newPage(); p.setDefaultTimeout(9000); p.on("pageerror", e => errors.push(e.message));
    await p.addInitScript(o => { for (const k in o) localStorage.setItem("five-day-plan-" + k, JSON.stringify(o[k])); }, { v1: S, looks: true, look: L, lang, ["sn-" + "a".repeat(24)]: mk("ar", "Genesis: ربنا مش مستعجل", AR), ["sn-" + "b".repeat(24)]: mk("en", "الله is never in a hurry", EN) });
    // Every line of text: does it read and start from the side of its own language?
    const sides = where => p.evaluate(w => { const bad = []; let seen = 0;
      for (const e of document.querySelectorAll(w)) for (const x of e.querySelectorAll(".ch b,.ch .small,h2[dir],h3,h4,h5,li,p:not(.small),.kt,.ks,.rtext")) { if (!x.getClientRects().length || x.closest(".trbar,.vx")) continue;
        const s = x.textContent, a = (s.match(/[\u0600-\u06ff]/g) || []).length, l = (s.match(/[a-z]/gi) || []).length; if (!a && !l || Math.min(a, l) * 3 > Math.max(a, l)) continue; seen++;
        const r = document.createRange(); r.selectNodeContents(x); const q = r.getClientRects()[0], b = x.getBoundingClientRect(), cs = getComputedStyle(x), rtl = a > l;
        const gap = rtl ? b.right - parseFloat(cs.paddingRight) - Math.max(...[...r.getClientRects()].filter(k => k.top < q.bottom).map(k => k.right)) : q.left - b.left - parseFloat(cs.paddingLeft);
        if (cs.direction !== (rtl ? "rtl" : "ltr") || gap > 6) bad.push([x.tagName + "." + x.className, cs.direction, Math.round(gap), s.slice(0, 30)]); }
      return { bad, seen }; }, where);
    const check = async (where, name) => { const r = await sides(where); expect(r.seen > (where === "#journal" ? 3 : 6) && !r.bad.length, `${name}, page ${lang}, look ${L}: ` + JSON.stringify(r)); };
    await p.goto(base); await p.waitForSelector("#today .rcard, #today h2");
    // Safari gives a list item its list's own side (match-parent), and what is inside inherits it. Chromium doesn't, so copy that here.
    await p.addStyleTag({ content: `.krail>li{text-align:${lang === "ar" ? "right" : "left"}}` });
    const edge = await p.evaluate(() => [...document.querySelectorAll("#today .card .ch b")].map(b => { const s = b.closest("summary").getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(b); const q = r.getBoundingClientRect(); return [getComputedStyle(b).direction, Math.round(s.right - q.right), Math.round(q.left - s.left)]; }));
    expect(edge.length === 3 && edge.every(([d, r, l]) => (d === "rtl" ? r : l) < 24), `titles sit at their own edge, page ${lang}, look ${L}: ` + JSON.stringify(edge));
    for (const s of await p.$$("#today .card > summary")) await s.click();
    await p.evaluate(() => document.querySelectorAll("#today details").forEach(d => { d.open = true; })); await check("#today", "Today"); expect(await fits(p), "no sideways scroll");
    await p.click('#tabbar [data-v="journal"]'); await p.click(`#jFold [data-fd="bible"]`); if (L) await check("#journal", "Journal");
    await p.click(L ? '#journal :is([data-rk="0"],[data-co="0"])' : "#journal .eh"); await p.evaluate(() => document.querySelectorAll("#reader details:not(.cmore)").forEach(d => { d.open = true; })); await check("#reader", "reader");
    if (L === 3) await p.click('[data-kseg="refl"]');
    expect(await p.locator("#reader .vraw").count() >= 1 && await p.evaluate(() => [...document.querySelectorAll("#reader .vraw")].every(e => e.previousElementSibling.matches(".vnote,.vfoot"))), `own words at the foot of the reflection, page ${lang}, look ${L}`);
    await c.close();
  }
  step("Arabic starts from the right and English from the left, in every look and both page languages; own words at the foot");
  // The story: every card's words fill most of a phone screen, without running over it.
  for (const lang of ["en", "ar"]) {
    const c = await browser.newContext({ ...devices["iPhone 13"], defaultBrowserType: undefined, reducedMotion: "reduce" }); await c.route(/^https:/, r => r.abort());
    const p = await c.newPage(); await p.addInitScript(l => { for (const [k, v] of [["looks", true], ["look", 1], ["lang", l]]) localStorage.setItem("five-day-plan-" + k, JSON.stringify(v)); }, lang); await p.goto(base); await p.waitForSelector(".scard.on");
    const bad = await p.evaluate(() => [...document.querySelectorAll(".scard:not(.send)")].map((c, i) => [i + 1, c.firstElementChild.offsetHeight / c.clientHeight, c.scrollHeight - c.clientHeight]).filter(([, fill, over]) => fill < .5 || over > 1));
    expect(!bad.length, `story cards fill the screen (${lang}): ` + JSON.stringify(bad)); await c.close();
  }
  step("the story's words fill each card on a phone, in both languages");
  // The last card, the birth year and the account card, on a phone that has never opened the plan.
  for (const [lang, w, h] of [["en", 393, 695], ["ar", 390, 664]]) {
    db.set("five-day-plan:owner", plan);
    const c = await browser.newContext({ ...devices["iPhone 13"], defaultBrowserType: undefined, viewport: { width: w, height: h } });
    let signIn = false; await c.route(/^https:/, r => signIn && r.request().url().includes("gsi/client") ? r.fulfill({ contentType: "text/javascript", body: `window.google={accounts:{id:{initialize(o){this.cb=o.callback},prompt(){setTimeout(()=>this.cb({credential:${JSON.stringify(TOKENS.owner)}}),30)},renderButton(){},disableAutoSelect(){}}}};` }) : r.abort());
    const p = await c.newPage(); p.setDefaultTimeout(9000); p.on("pageerror", e => errors.push(e.message));
    await p.addInitScript(l => { for (const [k, v] of [["looks", true], ["look", 1], ["lang", l]]) if (!localStorage.getItem("five-day-plan-" + k)) localStorage.setItem("five-day-plan-" + k, JSON.stringify(v)); }, lang); await p.goto(base);
    const at = () => p.evaluate(() => [...document.querySelectorAll(".scard")].findIndex(x => x.classList.contains("on"))), away = lang === "ar" ? 60 : w - 60, back = w - away;
    await p.waitForSelector(".scard.on"); await p.touchscreen.tap(away, 350); await p.waitForTimeout(500); expect(await at() === 1, "one tap, one card forward: " + await at());
    await p.touchscreen.tap(back, 350); await p.waitForTimeout(500); expect(await at() === 0, "a tap on the other side goes back");
    const cta = () => p.innerText("#setup"), [more, set] = lang === "ar" ? ["كمّل", "جهّز خطتي"] : ["Continue", "Set up my plan"];
    for (let i = 0; i < 11; i++) { expect(await at() === i && await cta() === more, `card ${i + 1} says ${more}: ` + await cta()); await p.click("#setup"); }
    await p.waitForSelector(".send.on"); expect(await cta() === set, "the last card says " + set); await p.fill("#lbyS", "1986"); await p.waitForTimeout(900);
    const card = await p.evaluate(() => { const b = document.getElementById("setup").getBoundingClientRect(), e = document.querySelector(".send"); return { cta: b.top > 0 && b.bottom <= innerHeight, over: e.scrollHeight - e.clientHeight, wide: [...e.querySelectorAll(".lln,.llb,.lpriv")].filter(x => x.scrollWidth > x.clientWidth + 1).length, rows: e.querySelectorAll(".lln").length }; });
    expect(card.cta && card.over <= 1 && !card.wide && card.rows === 4, `last card with a year (${lang}): ` + JSON.stringify(card));
    await p.reload(); await p.waitForSelector(".scard.on"); expect(await p.inputValue("#lbyS") === "1986", "the birth year is still there after a reload");
    // Signing in on this phone: the begun plan comes back, and the year joins it.
    signIn = true; await p.reload(); await p.waitForSelector("#today h2"); await p.waitForTimeout(500);
    expect(saved("owner").on && saved("owner").start === start && saved("owner").by === 1986 && saved("owner").days[0].done, "a begun plan wins over a new phone, and gets its birth year: " + JSON.stringify(saved("owner")).slice(0, 200));
    await p.click("#lkBtn"); await p.waitForTimeout(500); await p.click('button[data-pg="me"]'); const me = await p.innerText("#lkMe"), gives = await p.locator("#lkMe li").count(); await p.keyboard.press("Escape"); const box = await p.locator("#lkX").boundingBox(), sheet = await p.locator("#lkSheet").boundingBox();
    expect(me.includes("owner@example.com") && gives === 3 && !(await p.locator("#lkMe li").count()) && box.y >= sheet.y, "the menu shows who is signed in, my account what it gives, Escape goes back, and the whole top shows: " + me);
    await p.evaluate(() => { document.getElementById("lkSheet").scrollTop = 9999; }); expect((await p.locator("#lkX").boundingBox()).y >= sheet.y, "the menu's close button stays while it scrolls");
    await p.click("#lkX"); await p.click('#tabbar [data-v="plan"]');
    for (const [b, m] of [["otPick", "otMenu"], ["ntPick", "ntMenu"]]) { await p.click("#" + b); await p.click(`#${m} button >> nth=-1`); }
    const lines = await p.evaluate(() => [...document.querySelectorAll("#h1 .hl")].map(e => [e.offsetHeight < 1.6 * parseFloat(getComputedStyle(e).lineHeight), Math.max(...[...e.querySelectorAll(".pkb,.cm")].map(x => x.getBoundingClientRect().right)) <= innerWidth - 8, Math.min(...[...e.querySelectorAll(".pkb,.cm")].map(x => x.getBoundingClientRect().left)) >= 8]));
    expect(lines.length === 3 && lines.flat().every(Boolean), `each part of the plan sentence stays on one line (${lang}): ` + JSON.stringify(lines));
    await p.click("#lkBtn"); await p.click('button[data-pg="me"]'); await p.click("#lkOut"); await p.waitForTimeout(300); expect(await p.isVisible("#setup") || await p.isVisible("#acct"), "signed out from the account card"); await c.close();
  }
  step("last card, birth year, a begun plan on a new phone, the account card and the plan sentence, in both languages");
  // By book: the two cards side by side. A finished reading brings the other card forward.
  for (const lang of ["en", "ar"]) {
    db.set("five-day-plan:owner", plan); const p = await open("owner", { ...devices["iPhone 13"], reducedMotion: "no-preference" }); await p.waitForSelector("#lkBtn"); await p.waitForSelector("#today h2"); await pick(p, 3);
    if (lang === "ar") { await p.click("#lkBtn"); await p.click('[data-lkl="ar"]'); if (await p.isVisible("#lkX")) await p.click("#lkX"); }
    await p.click('#today .sd[data-j="5"]');
    const front = () => p.evaluate(() => { const b = document.querySelector(".kbooks"), r = b.getBoundingClientRect(), best = [...b.querySelectorAll(".ks")].map(e => { const q = e.getBoundingClientRect(); return [e.dataset.l, Math.min(q.right, innerWidth) - Math.max(q.left, 0)]; }).sort((x, y) => y[1] - x[1])[0]; return best[0]; });
    const until = l => p.waitForFunction(l => { const b = document.querySelector(".kbooks"), c = b.querySelector(`.ks[data-l="${l}"]`); if (!c) return false; const q = c.getBoundingClientRect(); return q.left >= 0 && q.right <= innerWidth; }, l);
    await until("o"); expect(await front() === "o" && await p.locator(".kdots i.on").count() === 1 && await fits(p), `side by side starts on the Old Testament (${lang})`);
    const veil = l => p.$eval(`.ks[data-l="${l}"] .kb`, e => { const v = getComputedStyle(e, "::after"), k = e.querySelector(".kdone"), a = e.getBoundingClientRect(), b = k && k.getBoundingClientRect(); return v.content !== "none" && /gradient/.test(v.backgroundImage) && !!k && Math.abs((a.left + a.right - b.left - b.right) / 2) < 2 && b.top > e.querySelector(".kfoot").getBoundingClientRect().bottom - 14 && !e.querySelector(".kread") && e.querySelector(".kun").getBoundingClientRect().top >= b.bottom && e.querySelector(".kun").getBoundingClientRect().bottom < a.bottom - 4; }); expect(!(await veil("o")), "a card still to read has no light"); const tall = () => p.$eval(".kbooks", e => e.getBoundingClientRect().height); { // two columns, on every day of the year: no name is cut, and two chapters share a line
      const bad = await p.evaluate(async () => { const out = []; let two = 0; for (let j = 0; j < 260; j++) { document.querySelector(`#strip .sd[data-j="${j}"]`).click(); for (const u of document.querySelectorAll(".kchs")) { const w = u.getBoundingClientRect(), li = [...u.children]; if (u.classList.contains("two")) { two++; if (li[0].offsetTop !== li[1].offsetTop) out.push(j + " not side by side"); } for (const b of u.querySelectorAll(".chn")) { const s = b.lastElementChild.getBoundingClientRect(), c = b.parentNode.getBoundingClientRect(); if (s.left < c.left - 1 || s.right > c.right + 1 || s.height > 34) out.push(j + " " + b.textContent); } } } document.querySelector('#strip .sd[data-j="5"]').click(); return [two, out.slice(0, 9)]; });
      expect(bad[0] > 200 && !bad[1].length, `the chapters fit their columns (${lang}): ` + JSON.stringify(bad)); await until("o"); } const h0 = await tall(); await p.click('.ks[data-l="o"] .chr'); await until("n"); expect(await veil("o") && !(await veil("n")), "a finished card has the green light, one check clear of the chapters line, “Mark unread” under it and no Read"); expect(Math.abs(await tall() - h0) < 1, "and stays as tall"); expect(await p.locator('.ks[data-l="n"] .kgood, .klate').count() === 1, "the other card slides in once the first is read");
    await p.evaluate(() => { const b = document.querySelector(".kbooks"); b.scrollLeft = 0; }); await until("o"); await p.waitForTimeout(200); await p.click('.ks[data-l="o"] .kdone'); await p.waitForTimeout(300);
    expect(await front() === "o" && await p.getAttribute('.ks[data-l="o"] .chn >> nth=0', "aria-checked") === "false", "a tap on the check makes it unread again, and the card stays"); await p.click('.ks[data-l="o"] .chr'); await until("n");
    await p.waitForTimeout(500); await p.evaluate(() => document.querySelector('.ks[data-l="o"] .kname').click()); await until("o"); await p.evaluate(() => document.querySelector('.ks[data-l="n"] .kname').click()); await until("n"); await p.waitForTimeout(400); // a tap on the card that peeks in
    expect(!(await p.locator("[data-lkc]").count()), "one way only: no switch in the menu"); await p.click('.ks[data-l="n"] .chr'); await p.waitForTimeout(1200); expect(await front() === "n" && saved("owner").days[5].done, "with both read, the last card stays"); await p.context().close();
  }
  step("by book: the two cards side by side, in both languages");
  // A plan begun on a Tuesday: Day 1 is today, the first week is short, and from Sunday every week is a whole one.
  for (const lang of ["en", "ar"]) {
    const at = d => { const x = F.addDays(F.nextSunday(new Date()), d); x.setHours(10); return x; };
    db.delete("five-day-plan:owner"); let p = await open("owner", devices["iPhone 13"], at(2)); await p.waitForSelector("#lkBtn"); await pick(p, 3);
    if (lang === "ar") { await p.click("#lkBtn"); await p.click('[data-lkl="ar"]'); if (await p.isVisible("#lkX")) await p.click("#lkX"); }
    for (let k = 0; k < 12 && !(await p.isVisible("#v-plan")); k++) await p.evaluate(() => document.getElementById("setup").click()); await p.waitForSelector("#begin:visible"); expect(await p.getAttribute("#start", "data-value") === F.iso(at(2)), "setup offers today: " + await p.getAttribute("#start", "data-value"));
    await p.click("#begin"); await p.waitForSelector("#today .strip"); await p.waitForTimeout(600); const wk = w => p.locator(`#strip .wkp >> nth=${w}`).evaluate(e => [...e.children].map(x => x.dataset.j === undefined ? "-" : +x.dataset.j + 1).join(" "));
    expect(await wk(0) === "- - 1 2 3" && await wk(1) === "4 5 6 7 8" && await wk(52) === "259 260 - - -", "the weeks: " + [await wk(0), await wk(1), await wk(52)]); expect(await p.evaluate(() => { const x = [...document.querySelector("#strip .wkp").children].map(e => e.getBoundingClientRect().left), g = x.slice(1).map((v, k) => Math.abs(v - x[k])); return Math.max(...g) - Math.min(...g) < 2 && g[0] > 40; }), "each day keeps its own place in the short week"); expect(await p.locator('#strip .sd.now.sel[data-j="0"]').count() === 1 && !(await p.locator(".klate").count()) && await fits(p), "today is Day 1, and nothing is late");
    const S = saved("owner"); expect(S.on && S.lag === 2, "kept: " + S.start + " " + S.lag); await p.screenshot({ path: `/tmp/j/t1-${lang}.png` }); await p.context().close();
    p = await open("owner", devices["iPhone 13"], at(7)); await p.waitForSelector("#lkBtn"); await p.waitForSelector("#today h2"); await pick(p, 3); await p.waitForTimeout(300); expect(/\b4\b/.test(await p.textContent("#today h2")) && await p.locator('#strip .sd.now[data-j="3"]').count() === 1, "Sunday is Day 4: " + await p.textContent("#today h2")); await p.context().close();
  }
  step("a plan begun on a Tuesday: Day 1 is today, Sunday goes on with Day 4");
  // Writing on a phone: the full page (P1) or the floating box (P2), always inside the space above the keyboard.
  for (const [way, theme] of [[1, "dark"], [2, "light"]]) {
    db.set("five-day-plan:owner", plan); const p = await open("owner", devices["iPhone 13"]); await p.waitForSelector("#lkBtn"); await p.waitForSelector("#today h2"); await pick(p, 3); const size = p.viewportSize();
    await p.click("#lkBtn"); await p.click(`[data-lkt="${theme}"]`); await p.click('button[data-pg="look"]'); await p.click(`[data-lkw="${way}"]`); expect(await p.getAttribute(`[data-lkw="${way}"]`, "aria-pressed") === "true", "the choice shows in the menu"); await p.click("#lkBk"); await p.click("#lkX");
    await p.click(".kpen"); await p.waitForSelector("#todayNote"); await p.click("#todayNote"); const at = () => p.evaluate(() => { const b = document.querySelector(".redit").getBoundingClientRect(), r = document.getElementById("todayNote"); return { on: document.documentElement.classList.contains("writing"), top: b.top, left: b.left, bottom: innerHeight - b.bottom, tabs: getComputedStyle(document.getElementById("tabbar")).visibility, end: r.scrollHeight - r.scrollTop - r.clientHeight, over: r.scrollHeight > r.clientHeight }; });
    await p.setViewportSize({ width: size.width, height: 370 }); await p.waitForTimeout(200); let q = await at(); expect(q.on && q.tabs === "hidden" && (way === 1 ? !q.top && !q.left && !q.bottom : q.top > 60 && Math.abs(q.left - 12) < 1 && Math.abs(q.bottom - 10) < 1), `writing ${way}: ` + JSON.stringify(q));
    for (let k = 0; k < 16; k++) { await p.keyboard.type("God is with me."); await p.keyboard.press("Enter"); } await p.keyboard.type("Amen."); await p.waitForTimeout(200); q = await at(); await p.screenshot({ path: `/tmp/j/wx-${way}.png` }); expect(q.top >= 0 && q.bottom >= 0 && q.over && q.end < 20, `a long text scrolls inside, with my line in view (${way}): ` + JSON.stringify(q));
    await p.click(".wx"); expect(await p.evaluate(() => !document.documentElement.classList.contains("writing") && !document.querySelector("#askSheet[open]") && !document.getElementById("todayNote")) && /Amen\./.test(JSON.stringify(saved("owner"))+ await p.evaluate(() => JSON.stringify(localStorage))), "the close icon keeps my words and asks nothing");
    await p.setViewportSize(size); await p.click("#refl .rcard > .card > summary >> nth=-1"); await p.click("#refl .rcard .cmore > summary >> nth=-1"); await p.click("#refl [data-edit] >> nth=-1"); await p.waitForSelector("#todayNote"); await p.click("#todayNote"); await p.setViewportSize({ width: size.width, height: 370 });
    await p.click("[data-a=vDone]"); await p.click("#askSheet [data-a=vMore]"); expect((await at()).on, "Continue editing goes back to writing"); await p.click("[data-a=vDone]"); await p.waitForSelector("#askSheet[open]"); await p.mouse.click(20, 20); await p.setViewportSize(size); expect(await p.isVisible("#tabbar") && await p.evaluate(() => !document.documentElement.classList.contains("writing")), "the page is back");
    await p.reload(); await p.waitForSelector("#today h2"); expect(await p.evaluate(() => document.documentElement.dataset.write) === String(way), "remembered"); await p.context().close();
  }
  step("writing on a phone: the full page and the floating box");
  // The writing box is in front of everything, cards and menu icon too (Kamel's screenshots, 30 Dec 2026): a new entry, an entry to
  // change, and the box on Today, right after the page has come in and later, with motion on.
  for (const way of [1, 2]) for (const L of ["en", "ar"]) {
    const words = JSON.parse(plan), old = Date.now() - 864e5; words.mine = { [old]: { note: "Coffee with Sam. I told him the truth.", t: old }, [old - 5000]: { note: "A walk by the river.", t: old } }; words.days = { ...words.days, 0: { ...(words.days || {})[0], note: "God called the light good.", t: 1 }, 1: { note: "God walked in the garden.", t: 1 } };
    db.set("five-day-plan:owner", JSON.stringify(words)); const p = await open("owner", { ...devices["iPhone 13"], reducedMotion: "no-preference" }); await p.waitForSelector("#lkBtn"); await p.waitForSelector("#today h2"); await pick(p, 3); await p.evaluate(([w, l]) => { localStorage.setItem("five-day-plan-write", w); localStorage.setItem("five-day-plan-lang", JSON.stringify(l)); }, [String(way), L]); await p.reload(); await p.waitForSelector("#today h2"); const size = p.viewportSize();
    const front = async (id, what) => { await p.waitForSelector("#" + id); await p.setViewportSize({ width: size.width, height: 460 }); await p.waitForTimeout(450);
      const bad = await p.evaluate(id => { const b = document.getElementById(id).closest(".redit"), r = b.getBoundingClientRect(), out = []; for (let x = r.left + 14; x < r.right - 8; x += 12) for (let y = r.top + 14; y < r.bottom - 8; y += 12) { const e = document.elementFromPoint(x, y); if (!b.contains(e)) out.push((e && (e.id || e.className)) + "@" + Math.round(x) + "," + Math.round(y)); } return { bad: out.slice(0, 4), wr: b.classList.contains("wr"), h: Math.round(r.height) }; }, id);
      await p.screenshot({ path: `/tmp/j/front-${way}-${L}-${what}.png` }); expect(bad.wr && !bad.bad.length && bad.h > 150, `writing ${way} ${L}, ${what}: the box is in front: ` + JSON.stringify(bad)); await p.click("#" + id + " >> xpath=.. >> .wx"); await p.setViewportSize(size); await p.waitForTimeout(100); };
    await p.click("#tabbar [data-v=journal]"); await p.click(".jplus"); await front("mineNote", "plus-at-once"); await p.waitForTimeout(1300); await p.click(".jplus"); await front("mineNote", "plus-later");
    const card = p.locator("#journal .jc").first(); await card.locator("summary").first().click(); await card.locator("[data-edit]").first().click(); await front("mineNote", "edit");
    await p.click("#tabbar [data-v=today]"); await p.waitForTimeout(1300); await p.click(".kpen"); await front("todayNote", "today"); await p.context().close();
  }
  step("the writing box is in front of the cards and the menu icon");
  // Each line turns to the side of its own language while it is written (Kamel's screenshot, 30 Dec 2026).
  { const words = JSON.parse(plan), old = Date.now() - 864e5; words.mine = { [old]: { note: "شربت القهوة مع سامي النهارده الصبح\nA quiet walk\nضحكنا كتير على أيام المدرسة", t: old } };
    db.set("five-day-plan:owner", JSON.stringify(words)); const p = await open("owner", devices["iPhone 13"]); await p.waitForSelector("#lkBtn"); await p.waitForSelector("#today h2"); await pick(p, 3); await p.click("#tabbar [data-v=journal]");
    const card = p.locator("#journal .jc").first(); await card.locator("summary").first().click(); await card.locator("[data-edit]").first().click(); await p.waitForSelector("#mineNote");
    const line = () => p.evaluate(() => { const n = getSelection().anchorNode, e = (n.nodeType === 1 ? n : n.parentElement).closest("li,div"); return [e.textContent, getComputedStyle(e).direction]; }), is = async (d, m) => { const l = await line(); expect(l[1] === d, m + ": " + l); };
    await p.evaluate(() => { const e = [...document.querySelectorAll("#mineNote div")].find(x => x.textContent === "A quiet walk"); getSelection().selectAllChildren(e); getSelection().collapseToEnd(); }); await is("ltr", "the English line starts on the left");
    await p.keyboard.press("Enter"); await p.keyboard.type("أنا فرحان"); await is("rtl", "an Arabic line after an English one starts on the right"); await p.keyboard.press("Enter"); await p.keyboard.type("Thank You"); await is("ltr", "and English after Arabic on the left");
    await p.keyboard.press("Enter"); await p.keyboard.insertText("سطر ملصوق"); await is("rtl", "a pasted Arabic line too"); for (let k = 0; k < 9; k++) await p.keyboard.press("Backspace"); await p.keyboard.type("Now in English"); await is("ltr", "a line written over again turns");
    await p.keyboard.press("Enter"); await p.click('[data-cmd="insertUnorderedList"]'); await p.keyboard.type("نقطة أولى"); await is("rtl", "an Arabic point starts on the right"); await p.context().close(); }
  step("every line turns to its own side while writing");
  // The latest reflection of a day stands first, and a new one goes after the last of its day even when an earlier one was removed.
  { const words = JSON.parse(plan); words.days = { 0: { note: "The day before", t: 1 }, 1: { note: "", t: 1, more: { 1: { note: "Second of the day" }, 2: { note: "Third of the day" } } } }; words.mine = {};
    db.set("five-day-plan:owner", JSON.stringify(words)); const p = await open("owner", devices["iPhone 13"]); await p.waitForSelector("#lkBtn"); await p.waitForSelector("#today h2"); await pick(p, 3); await p.click("#tabbar [data-v=journal]"); await p.waitForSelector("#journal .jc");
    const list = () => p.evaluate(() => [...document.querySelectorAll("#journal .jc")].map(e => e.dataset.ck).join(" ")); expect(await list() === "1.2 1.1 0", "newest first, inside a day too: " + await list()); await p.click('[data-fd="bible"]'); expect(/^1\.2 1\.1/.test(await list()), "and under its book: " + await list());
    await p.click('[data-fd="all"]'); await p.click('#journal [data-co="1.2"]'); await p.waitForSelector("#reader[open]"); await p.click("#rPrev"); expect((await p.textContent("#reader")).includes("Second of the day"), "the reader goes the same way"); await p.click("#rX"); await p.context().close(); }
  step("the latest reflection of a day first");
  // The plus in the Journal when the iPhone doesn't bring its keyboard (Kamel, 30 Dec 2026): the page is never left held still.
  for (const way of [1, 2]) {
    db.set("five-day-plan:owner", plan); const p = await open("owner", devices["iPhone 13"]); await p.waitForSelector("#lkBtn"); await p.waitForSelector("#today h2"); await pick(p, 3); await p.evaluate(w => localStorage.setItem("five-day-plan-write", w), String(way)); await p.reload(); await p.waitForSelector("#today h2"); const size = p.viewportSize();
    await p.click("#tabbar [data-v=journal]"); const on = () => p.evaluate(() => document.documentElement.classList.contains("writing")), here = () => p.evaluate(() => document.activeElement.id === "mineNote");
    const free = () => p.evaluate(() => { const e = new Event("touchmove", { bubbles: true, cancelable: true }); e.touches = [0]; document.getElementById("journal").dispatchEvent(e); return !e.defaultPrevented && getComputedStyle(document.documentElement).overflowY !== "hidden" && getComputedStyle(document.body).visibility === "visible"; });
    await p.click(".jplus"); expect(await on() && await here() && !(await free()), "the plus opens the writing at once"); await p.waitForTimeout(1200); expect(!(await on()) && await here() && await free() && await p.isVisible("#tabbar"), "no keyboard: the page is let go");
    await p.evaluate(() => { window.fc = 0; document.addEventListener("focusin", e => { if (e.target.id === "mineNote") window.fc++; }); }); await p.click(".jplus"); expect(await p.evaluate(() => window.fc) === 1 && await on(), "the plus again asks for the keyboard again");
    await p.waitForTimeout(1200); await p.setViewportSize({ width: size.width, height: 370 }); await p.waitForTimeout(200); expect(await on() && await here(), "a keyboard that comes later brings the writing back"); await p.waitForTimeout(1200); expect(await on(), "and it stays while the keyboard is up");
    await p.evaluate(() => { document.getElementById("jNew").innerHTML = ""; }); expect(await free(), "a box that is gone holds nothing"); await p.context().close();
  }
  step("the plus without a keyboard: the page is never left locked");
  // By book: the week's days as rings or squares. The day fills with each chapter read, then becomes a tick.
  for (const lang of ["en", "ar"]) {
    db.set("five-day-plan:owner", plan); const p = await open("owner", devices["iPhone 13"]); await p.waitForSelector("#lkBtn"); await p.waitForSelector("#today h2"); await pick(p, 3);
    if (lang === "ar") { await p.click("#lkBtn"); await p.click('[data-lkl="ar"]'); if (await p.isVisible("#lkX")) await p.click("#lkX"); }
    const day6 = F.addDays(new Date(start + "T00:00"), 7); // Day 6: the second Sunday
    const D = '#today .sd[data-j="5"]', fill = () => p.evaluate(D => { const e = document.querySelector(D + " .dp"); return e ? parseInt(getComputedStyle(e).strokeDasharray) : 0; }, D); await p.click(D);
    for (const way of [2, 1]) {
      await p.click("#lkBtn"); await p.click('button[data-pg="look"]'); await p.click(`[data-lkd="${way}"]`); expect(await p.isVisible(`.strip.d${way}`) && await fits(p), `days as ${way === 2 ? "squares" : "rings"} (${lang})`); expect(await p.evaluate(() => getComputedStyle(document.querySelector("#today .kb")).borderRadius) === (way === 2 ? "6px" : "24px"), "the cards' corners follow the days"); await p.click('#tabbar [data-v="journal"]'); await p.click('#jFold [data-fd="bible"]'); await p.click("#journal :is([data-rk],[data-co]) >> nth=0"); expect(await p.evaluate(w => { const e = document.querySelector("#reader .card.lit>.part"), r = document.querySelector("#reader"); return !!e && getComputedStyle(e).borderRadius === (w === 2 ? "6px" : "15px") && getComputedStyle(r).backgroundImage.includes("radial"); }, way) && await fits(p), "an opened reflection has the light and the days' corners"); await p.click("#rX"); await p.click('#tabbar [data-v="today"]');
      expect(await fill() === 0 && (await p.textContent(D + " .num")) === String(day6.getDate()) && (await p.textContent(D + " .mo")) === new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { month: "short" }).format(day6), "an unread day is empty and shows its date"); expect((await p.locator(D + " .num").boundingBox()).height > 10, "the number can be seen"); expect(await p.evaluate(D => { const s = getComputedStyle(document.querySelector(D + " .de")); return s.strokeOpacity === "1" && s.stroke === getComputedStyle(document.querySelector(D + " small")).color; }, D), "the unread part of the selected day is as strong as its name");
      const n = await p.locator("#today .chn").count(); await p.click("#today .chn >> nth=0"); expect(Math.abs(await fill() - 100 / n) <= 1, `one chapter of ${n} fills its share`);
      await p.click("#today .chn >> nth=0"); expect(await fill() === 0, "taking it back empties the day");
    }
    for (const l of ["o", "n"]) await p.evaluate(l => document.querySelector(`.ks[data-l="${l}"] .chr`).click(), l);
    expect(await p.locator(D + '.on b > svg[viewBox="0 0 24 24"]').count() === 1 && !(await p.locator(D + " .num").count()), "a read day is a tick"); expect(await p.evaluate(D => { const s = getComputedStyle(document.querySelector(D + " b > svg")); return s.fill === "none" && s.stroke !== "none"; }, D), "the tick is a line"); const edge = d => p.evaluate(D => { const e = document.querySelector(D + " .dp"), s = getComputedStyle(e); return s.display === "none" ? 0 : parseFloat(s.strokeWidth); }, d); expect(await edge(D) === 4 && await p.evaluate(D => getComputedStyle(document.querySelector(D + " b")).outlineStyle, D) === "none", "the selected day has its progress as its border, nothing around it"); await p.click('#today .sd[data-j="6"]'); expect(await edge(D) === 0, "a read day that is not selected is filled"); await p.reload(); await p.waitForSelector(".strip.d1"); await p.context().close();
  }
  step("by book: the days as rings and squares, in both languages");
  for (const l of ["en", "ar"]) { // a finger moving left or right goes to the next or previous day
    db.set("five-day-plan:owner", plan); const p = await open("owner", { ...devices["iPhone 13"], reducedMotion: "no-preference" }); await p.waitForSelector("#lkBtn"); await p.waitForSelector("#today h2"); await pick(p, 3); if (l === "ar") { await p.evaluate(() => document.getElementById("lang").click()); await p.waitForTimeout(300); }
    const c = await p.context().newCDPSession(p), W = p.viewportSize().width, f = l === "ar" ? -1 : 1, day = () => p.evaluate(() => +document.querySelector("#strip .sd.sel").dataset.j), touch = (type, x, y) => c.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
    const swipe = async (dx, y, dy = 0, x = W / 2 - dx / 2) => { await touch("touchStart", x, y); for (let k = 1; k <= 6; k++) { await touch("touchMove", x + dx * k / 6, y + dy * k / 6); await p.waitForTimeout(12); } await touch("touchEnd"); await p.waitForTimeout(700); };
    const mid = s => p.evaluate(s => { const b = document.querySelector(s).getBoundingClientRect(); return b.top + b.height / 2; }, s), next = -160 * f, back = 160 * f;
    await p.click('#today .sd[data-j="6"]'); await p.waitForTimeout(500); await swipe(next, await mid(".khd")); expect(await day() === 7, `${l}: forward to the next day: ` + await day()); expect(await noWide(p), "nothing wider than the screen"); await swipe(back, await mid(".khd")); expect(await day() === 6, `${l}: back to the day before`);
    await swipe(next / 5, await mid(".khd")); await swipe(next, 300, 170); expect(await day() === 6, `${l}: a small or slanted move does nothing`); await swipe(next, await mid(".khd"), 0, l === "ar" ? 6 : W - 6); expect(await day() === 6, `${l}: the edge of the screen is the phone's`);
    const front = () => p.evaluate(() => [...document.querySelectorAll(".kdots i")].findIndex(d => d.classList.contains("on"))), at = await front(), bk = await mid(".kbooks"); if (at === 0) { await swipe(next, bk); expect(await day() === 6 && await front() === 1, `${l}: on the first card it slides to the second`); }
    await swipe(next, await mid(".kbooks")); expect(await day() === 7, `${l}: on the last card it goes to the next day: ` + await day());
    await p.click('#today .sd[data-j="4"]').catch(() => p.evaluate(() => document.querySelector('#today .sd[data-j="4"]').click())); await p.waitForTimeout(600); await swipe(next, await mid(".khd")); expect(await day() === 5 && await p.evaluate(() => { const r = document.querySelector("#strip .sd.sel").getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }), `${l}: into the next week, its days come with it`);
    await p.context().close();
  }
  for (const [L, l] of [[0, "en"], [1, "ar"], [2, "en"], [3, "en"], [3, "ar"]]) { // the row of days keeps its place, its slide and the finger on it
    db.set("five-day-plan:owner", plan); const n = `look ${L} ${l}: `, p = await open("owner", { ...devices["iPhone 13"], reducedMotion: "no-preference" }); await p.waitForSelector("#lkBtn"); await p.waitForSelector("#today h2"); await pick(p, L); if (l === "ar") await p.evaluate(() => document.getElementById("lang").click()); await p.waitForTimeout(500);
    const at = () => p.evaluate(() => { const s = document.getElementById("strip"), b = s.getBoundingClientRect(), r = s.querySelector(".sd.sel").getBoundingClientRect(); return { x: Math.round(s.scrollLeft), day: +s.querySelector(".sd.sel").dataset.j, seen: r.left >= b.left - 3 && r.right <= b.right + 3 }; });
    const a = await at(); expect(a.seen && a.day > 9, n + "the selected day is in view: " + JSON.stringify(a));
    await p.click('#tabbar [data-v="journal"]'); await p.click('#tabbar [data-v="today"]'); await p.waitForTimeout(100); expect((await at()).seen && (await at()).x === a.x, n + "back from the Journal, still on the same days: " + JSON.stringify(await at()));
    await p.evaluate(() => document.getElementById("lang").click()); await p.waitForTimeout(100); expect((await at()).seen, n + "in the other language, still on the same days"); await p.evaluate(() => document.getElementById("lang").click()); await p.waitForTimeout(100);
    const f = l === "ar" ? 1 : -1, c = await p.context().newCDPSession(p), b = await p.locator("#strip").boundingBox(), y = b.y + b.height / 2, x = b.x + b.width / 2 - f * 80, touch = (type, x) => c.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
    await p.waitForFunction(() => !document.getElementById("toast").classList.contains("show")); await p.waitForTimeout(400); await p.evaluate(() => { window.row = document.getElementById("strip"); }); await touch("touchStart", x); for (let k = 1; k <= 10; k++) { await touch("touchMove", x + f * 15 * k); await p.waitForTimeout(16); if (k === 5) await p.evaluate(() => document.querySelector("#today .chr").click()); } const drag = Math.abs((await at()).x - a.x); await touch("touchEnd");
    expect(drag > 110 && await p.evaluate(() => window.row === document.getElementById("strip")), n + "drawn again under the finger, the days go on with it: " + drag); await p.waitForTimeout(700);
    await p.evaluate(() => { const s = document.getElementById("strip"); window.xs = new Set(); s.addEventListener("scroll", () => window.xs.add(Math.round(s.scrollLeft))); document.querySelector('#strip .sd[data-j="35"]').click(); }); await p.waitForTimeout(900);
    expect((await at()).seen && (await at()).day === 35 && await p.evaluate(() => window.xs.size) > 3, n + "the days slide to the new day, they don't jump: " + await p.evaluate(() => [...window.xs].join(" "))); await p.context().close();
  }
  step("the row of days keeps its place, in every look");
  step("swiping goes from day to day, in both languages");
  { // iOS 26 leaves the page pushed up after the keyboard closes: the bar and the background come back to the screen's bottom.
    db.set("five-day-plan:owner", plan); const p = await open("owner", { ...devices["iPhone 13"] }); await p.waitForSelector("#lkBtn"); await pick(p, 3); const y = s => p.$eval(s, e => Math.round(e.getBoundingClientRect().bottom)), b0 = await y("#tabbar");
    const stuck = async v => { await p.evaluate(v => { Object.defineProperty(visualViewport, "offsetTop", { configurable: true, get: () => v }); visualViewport.dispatchEvent(new Event("resize")); }, v); await p.waitForTimeout(100); };
    await stuck(297); expect(await y("#tabbar") === b0 + 297 && await y(".rib-wrap") >= b0 + 297, "pushed up by 297: taken back " + await y("#tabbar")); await stuck(0); expect(await y("#tabbar") === b0 && !(await p.evaluate(() => document.documentElement.classList.contains("vvoff"))), "nothing is moved when the phone is right"); await p.context().close(); step("the bottom bar stays at the bottom after the iPhone's keyboard");
  }
  expect(!errors.length, "no page errors: " + errors.join("; ")); console.log("ALL OK");
} catch (e) { console.error(e.message); process.exitCode = 1; } finally { await browser.close(); server.close(); }

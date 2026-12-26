// Browser test of /five-day-plan/ with sync: real page + real API handler, Google and Redis faked.
// Run: PUBLIC_GOOGLE_CLIENT_ID=ours.apps.googleusercontent.com node tools/build.mjs five-day-plan
//      NODE_PATH=$(npm root -g) node tests/five-day-plan.e2e.mjs [screenshotDir]
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
process.env.PUBLIC_GOOGLE_CLIENT_ID = "ours.apps.googleusercontent.com";
process.env.KV_REST_API_URL = "https://redis.test"; process.env.KV_REST_API_TOKEN = "t";
const { makeHandler } = await import("../api/five-day-plan.js");
const { makeHandler: makePhotos } = await import("../api/five-day-plan-photos.js");
const { makeHandler: makeSession } = await import("../api/five-day-plan-session.js");
const F = require("../books/five-day-plan/src/fiveday.cjs");
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), ".."), shots = process.argv[2] || path.join(ROOT, "tests/out");
fs.mkdirSync(shots, { recursive: true });
const html = fs.readFileSync(path.join(ROOT, "dist/five-day-plan/index.html"), "utf8");
if (!html.includes('"ours.apps.googleusercontent.com"')) throw new Error("Build with PUBLIC_GOOGLE_CLIENT_ID=ours.apps.googleusercontent.com first");

const jwt = email => "h." + Buffer.from(JSON.stringify({ email })).toString("base64url") + ".s";
const TOKEN = jwt("kamel@example.com");
const later = String(Math.floor(Date.now() / 1000) + 3600);
const db = new Map();
const sets = new Map();
const fakeFetch = async (url, opts = {}) => {
  if (url.startsWith("https://oauth2.googleapis.com/tokeninfo")) {
    const ok = decodeURIComponent(url.split("id_token=")[1]) === TOKEN;
    return { ok, json: async () => ({ aud: process.env.PUBLIC_GOOGLE_CLIENT_ID, iss: "accounts.google.com", sub: "111", email: "kamel@example.com", email_verified: "true", exp: later }) };
  }
  const [cmd, key, ...rest] = JSON.parse(opts.body), st = sets.get(key) || new Set();
  const result = cmd === "GET" ? (db.get(key) ?? null) : cmd === "SET" ? (db.set(key, rest[0]), "OK")
    : cmd === "SADD" ? (sets.set(key, st.add(rest[0])), 1) : cmd === "SREM" ? (st.delete(rest[0]), 1) : cmd === "SCARD" ? st.size : cmd === "SMEMBERS" ? [...st]
    : ([key, ...rest].forEach(k => { db.delete(k); sets.delete(k); }), 1);
  return { ok: true, json: async () => ({ result }) };
};
const handler = makeHandler(fakeFetch), photos = makePhotos(fakeFetch), session = makeSession(fakeFetch);
const server = http.createServer((req, res) => {
  if (req.url.startsWith("/api/five-day-plan-session")) return session(req, res);
  if (req.url.startsWith("/api/five-day-plan-photos")) return photos(req, res);
  if (req.url.startsWith("/api/five-day-plan")) return handler(req, res);
  res.setHeader("Content-Type", "text/html"); res.end(html);
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/five-day-plan/`;

// Stand-in for Google's sign-in script: a button that signs in, and quiet sign-in when __auto is set.
const GSI = `window.google={accounts:{id:{initialize(o){this.cb=o.callback},prompt(){if(window.__auto)setTimeout(()=>this.cb({credential:${JSON.stringify(TOKEN)}}),30)},
  renderButton(el){const b=document.createElement("button");b.id="gsi";b.textContent="Sign in with Google";b.onclick=()=>this.cb({credential:${JSON.stringify(TOKEN)}});el.appendChild(b)},
  disableAutoSelect(){window.__auto=false}}}};`;
const step = n => console.log("✓", n), expect = (c, m) => { if (!c) throw new Error("FAILED: " + m); };
const saved = () => JSON.parse(db.get("five-day-plan:111") || "null");
const browser = await chromium.launch(), errors = [];
let dbdOn = false; // after the laptop checks the switch, other devices open with day by day shown
async function device(opts, auto) {
  const ctx = await browser.newContext(opts);
  await ctx.route("https://accounts.google.com/gsi/client", r => r.fulfill({ contentType: "text/javascript", body: GSI }));
  await ctx.route("https://fonts.googleapis.com/**", r => r.abort());
  const p = await ctx.newPage();
  p.on("pageerror", e => errors.push(e.message));
  if (auto) await p.addInitScript(() => { window.__auto = true; });
  if (dbdOn) await p.addInitScript(() => { if (localStorage.getItem("five-day-plan-dbd") === null) localStorage.setItem("five-day-plan-dbd", "true"); });
  await p.goto(base);
  return p;
}
// Day-1 picker: open it, move month by month to the Sunday, pick it.
async function pick(p, v) {
  await p.click("#start");
  const cur = await p.getAttribute("#start", "data-value");
  for (let n = 0; n < 30 && !(await p.locator(`#cal [data-d="${v}"]`).count()); n++) await p.click(`#cal .cnav[data-m="${v < cur ? -1 : 1}"]`);
  await p.click(`#cal [data-d="${v}"]`);
}
// Today and Journal are tabs; the plan is a panel behind the "Set up my plan" pill.
// Before a plan is begun the pill says "Continue" until the story's last card, and only then opens the panel.
const openPlan = async p => { for (let i = 0; i < 12 && !(await p.isVisible("#v-plan")); i++) await p.click("#setup"); };
const tab = async (p, v) => {
  const open = await p.isVisible("#v-plan");
  if (v === "plan") { if (!open) await openPlan(p); return; }
  if (open) await p.click("#planX");
  await p.click(`#tabbar [data-v="${v}"]`);
};
const txt = (p, id) => p.locator("#" + id).innerText();
const waitText = (p, id, s) => p.waitForFunction(([id, s]) => document.getElementById(id).textContent.includes(s), [id, s], { timeout: 5000 });

try {
  // Day 1 = the Sunday of this week, so today is a reading day (Sun–Thu) or a rest day (Fri/Sat).
  const now = new Date(), sun = F.iso(F.addDays(now, -now.getDay())), p = F.position(sun, now), cur = Math.min(p.idx, 259);
  { // with motion on, every page-load animation must end fully visible (guards against @keyframes name clashes)
    const mv = await device({ viewport: { width: 1200, height: 900 }, reducedMotion: "no-preference" });
    await mv.waitForTimeout(1800); await openPlan(mv); await mv.waitForTimeout(1200);
    const hid = await mv.evaluate(() => [...document.querySelectorAll(".view:not([hidden]) .rise, #hero, nav")].filter(e => getComputedStyle(e).opacity !== "1").map(e => e.id || e.className));
    expect(hid.length === 0, "with motion on, the hero and top bar end fully visible: " + JSON.stringify(hid));
    await mv.close();
  }
  const laptop = await device({ viewport: { width: 1200, height: 900 }, reducedMotion: "reduce" });
  { // first visit: the story (Kamel's own text, every word), no tabs; the pill at the top right says "Continue"
    expect(await laptop.isVisible("#v-story") && !(await laptop.isVisible("#v-plan")) && !(await laptop.isVisible("#tabbar")) && (await txt(laptop, "setup")) === "Continue" && !(await laptop.isVisible("#reset")), "first visit shows the story");
    const all = await laptop.evaluate(() => [...document.querySelectorAll("#cards .scard")].map(c => c.textContent.replace(/\s+/g, " ")).join(" "));
    const need = ["The story of General William Harrison", "Eisenhower himself said it was the best infantry division of the war.", "Why him? Because of his character and his ability to control himself.", "But that's not the best part of the story", "the New Testament 4 times every year.", "he would sit and make up what he had missed.", "the New Testament 280 times!", "God used him for 18 years to lead a Christian fellowship for officers.", "Nobody was busier than Harrison.", "how he drew light from it for every situation.", "because I have kept your precepts.", "You cannot be profoundly influenced by that which you do not know.", "Even if I'm the busiest person in the world, I can feed", "day after day, year after year.", "How about me?"];
    const miss = need.filter(x => !all.includes(x));
    expect(await laptop.locator("#cards .scard").count() === 12 && miss.length === 0, "story has 12 cards and every line: missing " + JSON.stringify(miss));
    expect((await txt(laptop, "sCount")) === "1 of 12" && await laptop.isVisible("#cards .scard.on h2"), "on card 1");
    await laptop.click("#sNext"); expect((await txt(laptop, "sCount")) === "2 of 12", "next card");
    await laptop.keyboard.press("ArrowLeft"); expect((await txt(laptop, "sCount")) === "1 of 12", "arrow key back");
    for (let i = 1; i < 12; i++) { expect((await txt(laptop, "setup")) === "Continue" && !(await laptop.isVisible("#v-plan")), "Continue on card " + i); await laptop.click("#setup"); }
    expect((await txt(laptop, "sCount")) === "12 of 12" && (await txt(laptop, "setup")) === "Set up my plan", "Continue leads to the last card, then the pill sets up the plan");
    expect(await laptop.isVisible("#sGo") && (await txt(laptop, "sGo")) === "Set up my plan", "last card: How about me? → Set up my plan");
    { // until 80 or 90: birth year on the last card → your age, years left, times through each Testament (default plan: OT once, NT once)
      const Y = new Date().getFullYear(), by = Y - 35;
      expect((await laptop.locator(".lsm .lres").innerText()).includes("Type my birth year"), "asks for the birth year");
      await laptop.fill("#lbyS", String(by));
      const ag = await laptop.locator(".lsm .lage").innerText(), r = await laptop.locator(".lsm .lnums").innerText();
      expect(/35\s*my age now/i.test(ag) && /45\s*years until 80/i.test(ag) && r.split("45×").length === 3 && (await laptop.locator(".lsm .lres h3").innerText()) === "Until I'm 80", "age 35, 45 years to 80: 45× OT, 45× NT " + JSON.stringify([ag, r]));
      expect(!(await laptop.locator(".lsm [data-to]").count()) && !(await laptop.locator(".lsm .lverse").count()), "only 80: no 80/90 choice, no verse");
      step("until 80: birth year " + by + " shows age 35 and 45 years to 80 (45× OT, 45× NT on the default plan)");
    }
    await laptop.click("#sGo");
    expect(await laptop.isVisible("#v-plan") && await laptop.isVisible("#hero") && await laptop.isVisible("#hero #begin") && (await laptop.textContent("#setupL")) === "Set up my plan" && new URL(laptop.url()).hash === "#plan", "the plan panel opens with setup");
    await laptop.keyboard.press("Escape"); expect(!(await laptop.isVisible("#v-plan")) && await laptop.isVisible("#v-story"), "Escape closes the panel back to the story");
    await laptop.click("#setup"); expect(await laptop.isVisible("#v-plan"), "the pill opens it too");
  }
  step("first visit: the story as 12 cards with all of Kamel's text; next, back, arrow keys; How about me? opens the plan panel; Escape closes it; the pill opens it");
  { // Day-1 picker: "Sun, 13 Dec, 2026" style; weeks start on Sunday; any day from Sunday to Thursday can be picked
    const so = F.startOn(now), nextSun = F.dateOf(so.start, 0, so.lag), want = new Intl.DateTimeFormat("en-GB", { weekday: "short" }).format(nextSun) + ", " + new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(nextSun) + ", " + nextSun.getFullYear();
    expect((await txt(laptop, "start")) === want, "date shown as " + await txt(laptop, "start") + " want " + want);
    await laptop.click("#start");
    const heads = await laptop.locator("#cal .cw").allInnerTexts(), c0 = F.fromIso(so.start), inMonth = d => d.getMonth() === nextSun.getMonth(), wk = [0, 1, 2, 3, 4, 5, 6].map(k => F.addDays(c0, k)).filter(inMonth), can = []; for (const d of wk) if (await laptop.locator(`#cal [data-d="${F.iso(d)}"]`).count()) can.push(d.getDay());
    expect(heads[0] === "S" && heads[1] === "M" && can.join() === wk.map(d => d.getDay()).filter(d => d < 5).join() && await laptop.locator("#cal .cd.sel").count() === 1, "Sunday first; Friday and Saturday not pickable: " + heads + " / " + can);
    await laptop.screenshot({ path: shots + "/fd-picker.png", clip: { x: 0, y: 0, width: 1200, height: 560 } });

    await laptop.keyboard.press("Escape");
    expect(!(await laptop.isVisible("#cal")) && !(await laptop.isVisible("#gate")), "Escape closes, no sign-in");
  }
  step("first visit: Plan with the intro and setup on top, no tabs; Day 1 reads like \"Sun, 13 Dec, 2026\" and the calendar starts on Sunday, with Friday and Saturday off");
  await pick(laptop, sun);
  expect(await laptop.getAttribute("#start", "data-value") === sun, "picked " + sun);
  await laptop.click("#otPick"); expect(await laptop.isVisible("#otMenu") && (await laptop.getAttribute("#otPick", "aria-expanded")) === "true", "tapping 'once' in the title opens its menu");
  await laptop.click('#otMenu button[data-o="2"]'); expect(!(await laptop.isVisible("#otMenu")), "picking closes the menu");
  const h1now = await txt(laptop, "h1"); expect(h1now.replace(/\s+/g, " ").startsWith("The Old Testament twice") && (await laptop.locator("#kf .v").nth(1).innerText()) === "8–9", "OT twice heading and 8–9 chapters a day (NT once): " + JSON.stringify(h1now));
  await laptop.click("#otPick"); await laptop.keyboard.press("Escape"); expect(!(await laptop.isVisible("#otMenu")), "Escape closes the menu");
  await laptop.click("#otPick"); await laptop.click('#otMenu button[data-o="1"]');
  step("Old Testament per year: Twice changes the title and chapters a day (8–9 with NT once); back to Once");
  await laptop.click("#ntPick"); await laptop.click('#ntMenu button[data-n="2"]');
  expect((await laptop.textContent("#ntPick")) === "twice" && (await laptop.textContent("#otPick")) === "once" && (await laptop.textContent("#start")).startsWith("Sun"), "the title reads the settings: " + await laptop.textContent("#h1a") + " " + await laptop.textContent("#otPick") + await laptop.textContent("#h1b") + " " + await laptop.textContent("#ntPick"));
  step("the title is the settings: 'once' and 'twice' open menus that change the plan (Escape closes), the date opens the Sunday calendar; Begin my plan sits under the intro");
  await laptop.click("#begin");
  expect(await laptop.isVisible("#v-today") && await laptop.isVisible("#tabbar") && !(await laptop.isVisible("#gate")), "Begin opens Today without sign-in");
  expect((await laptop.locator("#tabbar button").allInnerTexts()).join(",") === "Today,Journal", "tab order");
  await tab(laptop, "plan");
  { const r = await laptop.locator('.life[data-id="lbyP"] .lnums').innerText(), Y = new Date().getFullYear();
    expect((await laptop.inputValue("#lbyP")) === String(Y - 35) && r.includes("45×") && r.includes("90×"), "the plan panel keeps the birth year and follows the plan (NT twice → 90×): " + JSON.stringify(r)); }
  step("the plan panel shows the same count and follows the settings (NT twice → 90× until 80)");
  await tab(laptop, "today");
  expect((await laptop.locator("#today .chr .t").nth(1).innerText()) === F.passage(F.ntDay(cur, 2), F.NT, "en"), "today's NT for k=2");
  expect((await laptop.locator("#today .chr .t").nth(0).innerText()) === F.passage(F.otDay(cur), F.OT, "en"), "today's OT");
  expect(saved() === null, "nothing sent before sign-in");
  step("Begin my plan → Today view with day " + (cur + 1) + " (" + p.kind + "): right OT and NT chapters");
  await tab(laptop, "plan");
  expect(await laptop.isVisible("#v-plan") && await laptop.isVisible("#hero") && await laptop.isVisible("#kf") && await laptop.isVisible("#week") && (await laptop.textContent("#setupL")) === "My plan" && !(await laptop.isVisible("#begin")) && await laptop.isVisible("#chart") && (await laptop.getAttribute("#reset", "hidden")) === null, "Plan view keeps intro, setup and year");
  expect(new URL(laptop.url()).hash === "#plan", "plan in URL");
  expect(await laptop.evaluate(() => document.querySelector("#v-plan .pin > *").id) === "hero", "the title with its settings sits at the top of the panel");
  expect(await laptop.isVisible("#why [data-story]"), "the story is one tap away from the panel");
  { // year at a glance: every book is a band; tapping one says when. Day by day is hidden until asked for, then one sideways river.
    const bands = await laptop.locator("#chart .bk").count(), ot = await laptop.locator('#chart .bk[data-l="o"]').count();
    await laptop.click('#chart .bk[data-l="o"][data-b="0"]');
    const info = await txt(laptop, "bkInfo"), gEnd = [...Array(260).keys()].filter(i => F.otDay(i).some(([b]) => b === 0)).pop();
    expect(ot === 39 && bands >= 39 + 27 && info.startsWith("Genesis") && info.includes((gEnd + 1) + " reading days") && info.includes("50 chapters") && info.includes("alongside Matthew"), "book river " + JSON.stringify({ bands, ot, info }));
    expect((await laptop.isVisible("#weeks")) && (await laptop.getAttribute("#dbd", "aria-expanded")) === "true" && (await laptop.textContent("#dbd")) === "Hide every day", "every day shown at first");
    await laptop.click("#dbd"); expect(!(await laptop.isVisible("#weeks")), "every day can be hidden"); await laptop.click("#dbd");
    const r = await laptop.evaluate(() => { const w = document.getElementById("weeks"); return { cards: w.querySelectorAll(".wk").length, wide: w.scrollWidth > w.clientWidth * 5, rowsY: new Set([...w.querySelectorAll(".wk")].map(x => Math.round(x.getBoundingClientRect().top))).size }; });
    expect(r.cards === 52 && r.wide && r.rowsY === 1, "weeks river " + JSON.stringify(r));
    const x0 = await laptop.evaluate(() => document.getElementById("weeks").scrollLeft); await laptop.click("#wNext"); await laptop.waitForTimeout(300);
    expect(await laptop.evaluate(() => document.getElementById("weeks").scrollLeft) > x0, "next arrow scrolls to later weeks");
    dbdOn = true;
    step(`year at a glance: ${bands} book bands; tapping Genesis says "${info.slice(0, 60)}…"; every day shows at first as one row of 52 weeks that scrolls sideways`);
  }
  step("tabs read Today · Journal; the plan panel keeps the intro, key numbers, weekly rhythm, settings and year chart; #plan in the URL");
  await laptop.click("#d-0");
  expect(await laptop.isVisible("#gate") && !(await laptop.isChecked("#d-0")) && saved() === null, "tick opens sign-in box, nothing ticked");
  await laptop.click("#gateClose"); await tab(laptop, "today"); await laptop.click("#todayNote");
  expect(await laptop.isVisible("#gate"), "writing a reflection opens the sign-in box");
  step("signed out: ticking or writing a reflection asks to sign in first; nothing saved");
  await laptop.click("#gateBtn #gsi"); await waitText(laptop, "sync", "Synced with kamel@example.com");
  await laptop.waitForFunction(() => document.activeElement && document.activeElement.id === "todayNote", null, { timeout: 5000 });
  step("after signing in from the box, the reflection box is ready to type in");
  await tab(laptop, "plan");
  await laptop.click("#d-0");
  expect(!(await laptop.$("#weeks .nbtn")), "day by day is view only: no pencil");
  await tab(laptop, "today"); await laptop.fill("#todayNote", "Light in the beginning");
  await laptop.locator("#todayNote").blur(); await laptop.waitForTimeout(400);
  let s = saved();
  expect(s.start === sun && s.nt === 2 && s.on === true && s.days[0].done && s.days[cur].note === "Light in the beginning", "uploaded: " + JSON.stringify(s));
  await tab(laptop, "today");
  expect(!(await laptop.isVisible("#journey")) && (await laptop.textContent("#jBtn")).startsWith("My journey"), "My journey is folded under the day");
  await laptop.click("#jBtn");
  await tab(laptop, "journal");
  expect(new URL(laptop.url()).hash === "#journal" && (await txt(laptop, "journalN")) === "1 reflection" && await laptop.isVisible("#journal .ent") && (await txt(laptop, "journal")).includes("Light in the beginning"), "Journal shows the reflection in full");
  { // search, reader and the text export
    await laptop.fill("#jq", "nothing like this"); expect(await laptop.locator("#journal .ent").count() === 0, "search filters"); await laptop.fill("#jq", "light");
    expect(await laptop.locator("#journal .ent").count() === 1, "search finds it");
    await laptop.click("#journal .ent .eh"); expect(await laptop.isVisible("#reader") && (await laptop.locator("#reader .rtext").innerText()).includes("Light in the beginning") && (await laptop.locator("#reader .rtop .small").innerText()) === "1 of 1", "reader opens it");
    await laptop.keyboard.press("Escape"); expect(!(await laptop.isVisible("#reader")), "Escape closes the reader");
    await laptop.click("#expBtn"); await laptop.click('[data-x="txt"]');
    const [dl] = await Promise.all([laptop.waitForEvent("download"), laptop.click("#exGo")]);
    const md = (await import("node:fs")).readFileSync(await dl.path(), "utf8");
    expect(/\.md$/.test(dl.suggestedFilename()) && md.startsWith("# My reflections") && md.includes("Light in the beginning") && md.includes(`Day ${cur + 1}`), "text export: " + md.slice(0, 120));
    await laptop.click("#expBtn"); await laptop.click('[data-x="pdf"]');
    const [pop] = await Promise.all([laptop.context().waitForEvent("page"), laptop.click("#exGo")]);
    await pop.waitForFunction(() => document.querySelector(".cover"), null, { timeout: 8000 });
    expect((await pop.locator("body").innerText()).includes("Light in the beginning"), "PDF booklet has the reflection"); await pop.close();
    await laptop.fill("#jq", ""); await tab(laptop, "today");
    step("Journal tab: search, a reader one at a time, export as a text file and as a PDF booklet");
  }
  step("tick and reflection saved to the account (plan begun) and shown under Reflections in My journey");
  { // only encouraging numbers: chapters read and books finished. Never "behind".
    const st = await laptop.locator("#stats .v").allInnerTexts(), want = String(F.otDay(0).length + 2);
    expect(st[0] === want && st[1] === "0" && (await txt(laptop, "stats")).includes("of " + (929 + 520)), "stats " + JSON.stringify(st));
    expect(!/behind/i.test(await laptop.locator("body").innerText()), "no 'behind' anywhere");
    const g = await laptop.evaluate(() => { const s = document.querySelector('#shelves .sp'); return { f: s.style.getPropertyValue("--f"), shelves: document.querySelectorAll("#shelves .shelf").length, spines: document.querySelectorAll("#shelves .sp").length,
      lit: [...document.querySelectorAll("#yearRing path")].filter(x => x.getAttribute("fill") !== "var(--field)").length, weeks: document.querySelectorAll("#yearRing path").length }; });
    expect(g.shelves === 2 && g.spines === 66 && g.f === (100 * F.otDay(0).length / 50).toFixed(1) + "%" && g.weeks === 52 && g.lit === 1, "bookshelf and year ring " + JSON.stringify(g));
    step(`My journey: ${st[0]} chapters · 0 books; two shelves (66 spines, Genesis ${g.f} read); year ring 52 weeks, 1 lit; no "behind"`);
  }
  await laptop.screenshot({ path: shots + "/fd-en-dark.png", fullPage: true });

  const phone = await device({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", isMobile: true }, true);
  await waitText(phone, "sync", "Synced");
  await phone.waitForFunction(() => !document.getElementById("tabbar").hidden);
  {
    const pl = await device({ viewport: { width: 1200, height: 900 }, reducedMotion: "reduce" });
    await pl.goto(base + "#plan"); await pl.waitForTimeout(200);
    expect(await pl.isVisible("#v-plan"), "opened on Plan");
    await pl.click("#acct"); await pl.click("#signin #gsi"); await waitText(pl, "sync", "Synced");
    expect(await pl.isVisible("#v-today") && new URL(pl.url()).hash === "", "signing in lands on Today");
    step("opened on Plan, signed in from the Sync box → lands on Today");
  }
  expect(await phone.locator('#ntMenu [aria-checked="true"]').getAttribute("data-n") === "2", "phone got nt");
  await tab(phone, "journal"); expect((await phone.locator("#journal").textContent()).includes("Light in the beginning"), "phone got the note");
  await tab(phone, "plan"); expect(await phone.locator("#d-0").isChecked(), "phone got the tick");
  step("phone: quiet sign-in opens the begun plan with the same settings, tick and reflection");
  await phone.click("#d-1"); await phone.click("#d-0"); await phone.waitForTimeout(400); // tick day 2, untick day 1
  s = saved();
  expect(s.days[1].done && !s.days[0].done && s.days[cur].note === "Light in the beginning", "phone changes saved: " + JSON.stringify(s.days));
  const overflow = await phone.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  const bar = await phone.locator("#tabbar").boundingBox();
  expect(overflow <= 0 && bar.y + bar.height > 844 - 40, "phone overflow " + overflow + " / tab bar at " + JSON.stringify(bar));
  step("phone tick and untick saved (note kept); tab bar sits at the bottom; no sideways scroll");

  await tab(laptop, "plan");
  await laptop.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await laptop.waitForFunction(() => !document.getElementById("d-0").checked && document.getElementById("d-1").checked, null, { timeout: 5000 });
  await tab(laptop, "today");
  step("laptop picks up the phone's untick and tick (the untick isn't undone by the laptop's older copy)");

  await tab(phone, "today"); await phone.click("#lang"); await phone.click("#theme");
  const order = await phone.evaluate(() => { // Arabic range must read 1 then 3 left-to-right
    const el = document.querySelector("#today .chr .t"), tn = [...el.childNodes].find(n => n.nodeType === 3), s = tn.textContent;
    const at = i => { const r = document.createRange(); r.setStart(tn, i); r.setEnd(tn, i + 1); return r.getBoundingClientRect().x; };
    const m = /(\d+)–(\d+)/.exec(s); if (!m) return null; const d = m.index + m[1].length; // positions of the first digit, the dash, and the second number's first digit
    return at(m.index) < at(d) && at(d) < at(d + 1);
  });
  expect(order !== false, "Arabic range displayed reversed");
  expect(await phone.evaluate(() => document.documentElement.dir) === "rtl", "rtl");
  step("Arabic: page is right-to-left and chapter ranges read in the right order" + (order === null ? " (today is a single chapter)" : ""));
  await phone.screenshot({ path: shots + "/fd-ar-light-phone.png", fullPage: true });

  await laptop.click("#acct"); await laptop.click("#signout"); await tab(laptop, "plan"); await laptop.click("#d-3"); await laptop.waitForTimeout(300);
  expect(!(saved().days[3] || {}).done && await laptop.isVisible("#gate") && !(await laptop.isChecked("#d-3")), "tick after sign-out");
  await laptop.click("#gateClose");
  step("after sign out, a tick asks to sign in again and isn't made");

  // Back after a break: plan began 4 weeks ago, nothing read. My plan → Catch up now walks through the missed days; the end date stays.
  const old = F.iso(F.addDays(now, -now.getDay() - 28)), po = F.position(old, now), due = Math.min(po.idx, 260);
  async function breakDevice(opts) {
    const d = await device(opts || { viewport: { width: 1200, height: 900 }, reducedMotion: "reduce" });
    await d.evaluate(st => { localStorage.setItem("five-day-plan-v1", JSON.stringify(st)); }, { start: old, nt: 4, on: true, st: 1, days: {} });
    await d.reload(); return d;
  }
  const k = await breakDevice();
  expect((await k.textContent("#planBtn")) === `${due} missed days` && !/behind/i.test(await k.locator("body").innerText()), "missed pill with " + due);
  await k.click("#planBtn");
  const end0 = await k.locator(".shd .e b").innerText();
  expect(await k.isVisible("#sheet") && await k.locator("#sheet .miss li").count() === due && (await txt(k, "sheet")).includes("Catch up now"), "plan sheet lists the missed days");
  await k.screenshot({ path: shots + "/fd-plan-sheet.png" });
  await k.click("#catchMe");
  expect(!(await k.isVisible("#sheet")) && await k.isVisible(".cqbar") && (await txt(k, "today")).includes("Day 1 of 260") && (await k.locator("#today .chr .t").first().innerText()) === F.passage(F.otDay(0), F.OT, "en"), "catch-up opens day 1");
  db.delete("five-day-plan:111"); // this device's break plan becomes the account's plan
  await k.click('#today .chr[data-part="o"]'); expect(await k.isVisible("#gate"), "ticking asks to sign in"); await k.click("#gateBtn #gsi"); await waitText(k, "sync", "Synced");
  await k.waitForFunction(() => document.querySelector('#today .chr[data-part="o"]').classList.contains("on"));
  await k.click('#today .chr[data-part="n"]'); await k.waitForTimeout(300);
  expect((await txt(k, "today")).includes("Day 2 of 260") && (await k.locator(".cqbar").innerText()).includes("day 2 of " + due), "finishing a day moves on to the next missed one");
  await k.click("#planBtn");
  expect((await k.locator(".shd .e b").innerText()) === end0 && await k.locator("#sheet .miss li").count() === due - 1, "end date unchanged, one fewer missed");
  await k.click("#shX"); await k.click("#cqStop");
  expect(!(await k.isVisible(".cqbar")) && (await txt(k, "today")).includes(`Day ${Math.min(po.idx, 259) + 1} of 260`), "stop goes back to today");
  await k.click("#planBtn"); await k.click("#shReset");
  expect((await k.textContent("#shReset")).startsWith("Tap again"), "start over asks for a second tap");
  await k.click("#shReset"); await k.waitForTimeout(300);
  expect(!(await k.isVisible("#sheet")) && await k.isVisible("#v-story") && (await txt(k, "sCount")) === "1 of 12" && saved() === null, "start over from the plan sheet clears the plan");
  step(`back after a break (${due} missed): My plan → Catch up now reads them in order (Day 1, then Day 2…); the end date stays; Stop returns to today; Start over (two taps) in the sheet clears it`);
  const ph = await breakDevice({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", isMobile: true });
  await ph.screenshot({ path: shots + "/fd-catchup-phone.png", fullPage: true });

  await laptop.click("#acct"); await laptop.click("#signin #gsi"); await waitText(laptop, "sync", "Synced");
  if (await laptop.isHidden("#acctPop")) await laptop.click("#acct"); await laptop.click("#reset"); await laptop.click("#reset"); await laptop.waitForTimeout(300);
  const left = saved(); expect((!left || (!left.on && !Object.keys(left.days).length && left.by)) && (await laptop.locator("#journalN").textContent()) === "" && await laptop.isVisible("#v-story") && !(await laptop.isVisible("#tabbar")), "start over clears the cloud copy, keeping only the birth year: " + JSON.stringify(left));
  step("start over (two taps) clears this device, clears the synced copy (only the birth year stays) and returns to the first-visit Plan");

  { // Staying signed in: Google is asked once; the page then opens signed in without it, until signing out or an ended session.
    const p = await device({ viewport: { width: 390, height: 844 } }), keys = () => [...db.keys()].filter(k => k.startsWith("five-day-plan-session:")), n0 = keys().length;
    const held = () => p.evaluate(() => document.cookie), signIn = async () => { await p.click("#acct"); await p.click("#signin #gsi"); await waitText(p, "sync", "Synced"); await p.waitForFunction(() => document.cookie.includes("fdp-me=")); };
    await signIn(); expect(keys().length === n0 + 1 && !(await held()).includes("session"), "one session is kept, and the page can't read its key");
    expect(!JSON.stringify([...db.entries()].filter(([k]) => k.startsWith("five-day-plan-session:"))).includes("example.com"), "no email is stored");
    await p.context().route("https://accounts.google.com/**", r => r.abort()); // Google is not needed again
    await p.reload(); await waitText(p, "sync", "kamel@example.com"); expect(await p.isVisible("#acct.signed"), "still signed in after a reload");
    await p.evaluate(() => localStorage.clear()); await p.reload(); await waitText(p, "sync", "Synced"); step("stays signed in after a reload, without asking Google, even if the browser cleared its storage");
    db.delete(keys().pop()); await p.reload(); await waitText(p, "sync", "sign in again"); expect(!(await held()).includes("fdp-me"), "an ended session signs the page out");
    await p.context().unroute("https://accounts.google.com/**"); await p.context().route("https://accounts.google.com/gsi/client", r => r.fulfill({ contentType: "text/javascript", body: GSI })); await p.reload();
    await signIn(); const n1 = keys().length; await p.click("#acct"); if (!(await p.isVisible("#signout"))) await p.click("#acct"); await p.click("#signout"); await p.waitForTimeout(300);
    expect(keys().length === n1 - 1 && !(await held()).includes("fdp-me") && !(await p.context().cookies()).some(c => c.name.includes("session")), "signing out ends the session and clears both cookies");
    await p.reload(); await p.waitForTimeout(400); expect(!(await p.isVisible("#acct.signed")), "still signed out after a reload"); await p.context().close(); step("an ended session asks to sign in again; signing out really signs this device out");
  }

  { // Motion: ticking celebrates (burst + message), a full week gets a bigger one; the ring counts up.
    const m = await device({ viewport: { width: 1200, height: 900 } }, true);
    await waitText(m, "sync", "Synced");
    await m.evaluate(st => localStorage.setItem("five-day-plan-v1", JSON.stringify(st)), { start: sun, nt: 4, on: true, st: Date.now() + 1e9, days: {} });
    await m.reload(); await waitText(m, "sync", "Synced");
    await tab(m, "plan");
    expect(await m.evaluate(() => getComputedStyle(document.getElementById("tabbar")).getPropertyValue("--i").trim()) === "0", "tab indicator on Plan");
    { // with motion on, the open calendar must cover the intro (its rise-in animation makes its own layer)
      await m.click("#start");
      const covered = await m.evaluate(() => { const c = document.getElementById("cal").getBoundingClientRect(); let ok = 0, n = 0;
        for (let x = c.left + 8; x < c.right - 8; x += 24) for (let y = c.top + 8; y < c.bottom - 8; y += 24) { n++; const el = document.elementFromPoint(x, y); if (el && el.closest("#cal")) ok++; }
        return ok + "/" + n; });
      expect(covered.split("/")[0] === covered.split("/")[1], "calendar covered by other parts at some points: " + covered);
      await m.keyboard.press("Escape");
      step("with motion on, the open calendar sits above the intro (" + covered + " points)");
    }
    for (let d = 0; d < 4; d++) await m.click("#d-" + d);
    const sparks = await m.locator(".spark").count();

    await waitText(m, "toast", "Day 4 read.");
    expect(sparks > 0 && await m.locator(".chk.new").count() === 1, "burst " + sparks);
    await m.click("#d-4"); await waitText(m, "toast", "A full week. Five for five!");
    expect(await m.locator(".spark").count() >= 40, "bigger burst for a full week");
    await tab(m, "today");
    expect(await m.locator("#today .sd.on").count() === 5, "the day strip ticks all five days");
    if (!(await m.isVisible("#journey"))) await m.click("#jBtn");
    await m.waitForTimeout(1200);
    expect((await m.locator("#stats .v").first().innerText()) === String([0, 1, 2, 3, 4].reduce((a, i) => a + F.otDay(i).length + F.ntDay(i, 4).length, 0)), "chapters count up and settle");
    expect((await txt(m, "moments")).includes("1 week") && await m.locator("#moments .mm:not(.lock) .cf i").count() > 0, "a full week becomes a festive moment");
    await m.screenshot({ path: shots + "/fd-motion.png" });
    await m.click("#lang"); await m.waitForTimeout(700);
    const pill = await m.evaluate(() => { const bar = document.getElementById("tabbar"), b = bar.querySelector('[data-v="journal"]').getBoundingClientRect(), r = bar.getBoundingClientRect();
      return { btnLeft: b.left - r.left, w: r.width }; });
    expect(pill.btnLeft < pill.w / 3, "Arabic: the Journal tab sits on the left");
    await m.screenshot({ path: shots + "/fd-motion-ar.png", clip: { x: 0, y: 60, width: 1200, height: 90 } });
    step("motion: a tick bursts and cheers (\"Day 4 read.\"), five in a week gets \"Five for five!\", the tab pill slides, the day strip shows five ticks");
    const still = await device({ viewport: { width: 1200, height: 900 }, reducedMotion: "reduce" }, true);
    await waitText(still, "sync", "Synced");
    await still.evaluate(st => localStorage.setItem("five-day-plan-v1", JSON.stringify(st)), { start: sun, nt: 4, on: true, st: Date.now() + 1e9, days: {} });
    await still.reload(); await waitText(still, "sync", "Synced"); await tab(still, "plan"); await still.click("#d-6");
    await waitText(still, "toast", "Day 7 read.");
    expect(await still.locator(".spark").count() === 0, "no burst with reduced motion");
    step("reduced motion: the message still shows, but nothing flies");
  }

  { // milestone: a 3-day streak gets its own cheer; a gap breaks it but the best stays
    const old = F.iso(F.addDays(now, -now.getDay() - 14)), po = F.position(old, now); // the Sunday two weeks ago, so 8 days back always exist
    const prev = po.kind === "read" ? po.idx : Math.min(po.idx, 260);
    const days = {}; [prev - 8, prev - 7, prev - 6, prev - 3, prev - 2].forEach(i => days[i] = { done: true, note: "", t: 1 });
    db.clear(); // start this account fresh so only this plan is in play
    const g = await device({ viewport: { width: 1200, height: 900 }, reducedMotion: "reduce" }, true);
    await waitText(g, "sync", "Synced"); // let the first sync finish so it cannot overwrite the seed
    await g.evaluate(st => localStorage.setItem("five-day-plan-v1", JSON.stringify(st)), { start: old, nt: 4, on: true, st: Date.now() + 1e9, days });
    await g.reload(); await waitText(g, "sync", "Synced");
    await tab(g, "plan"); await g.click("#d-" + (prev - 1)); await waitText(g, "toast", "3 in a row!");
    await tab(g, "today"); if (!(await g.isVisible("#journey"))) await g.click("#jBtn");
    expect(/in a row/i.test(await txt(g, "moments")), "a streak of 3 is a moment");
    await tab(g, "plan"); await g.click("#d-" + (prev - 2)); await tab(g, "today");
    expect(!/in a row/i.test(await txt(g, "moments")), "a gap ends the streak moment");
    step("a 3rd day in a row cheers \"3 in a row!\" and shows as a moment; a gap ends it");
  }

  { // photos: added on one device, shown on another after sign-in
    const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGNgYGD4z0AswK4SAFXuAf8EPy+xAAAAAElFTkSuQmCC", "base64");
    const a = await device({ viewport: { width: 1200, height: 900 }, reducedMotion: "reduce" }, true);
    await waitText(a, "sync", "Synced"); await tab(a, "today");
    expect(!(await a.locator("#addPh").count()), "adding photos is hidden for now"); await a.evaluate(() => localStorage.setItem("five-day-plan-photo-add", "true")); await a.reload(); await waitText(a, "sync", "Synced"); await tab(a, "today");
    await a.locator("#phIn").setInputFiles({ name: "p.png", mimeType: "image/png", buffer: PNG });
    await a.waitForFunction(() => document.querySelectorAll("#today .ph img").length === 1 && document.querySelector("#today .ph img").naturalWidth > 0, null, { timeout: 8000 });
    await a.waitForTimeout(1200);
    const ph = Object.values(saved().days).flatMap(d => d.ph || []);
    expect(ph.length === 1 && /^[a-f0-9]{24}$/.test(ph[0]) && db.has("five-day-plan-photo:111:" + ph[0]), "photo saved to the server: " + JSON.stringify(ph));
    const b = await device({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" }, true);
    await waitText(b, "sync", "Synced"); await tab(b, "today");
    await b.waitForFunction(() => { const im = document.querySelector("#today .ph img"); return im && im.naturalWidth > 0; }, null, { timeout: 8000 });
    await b.click("#today .phv"); expect(await b.isVisible("#lbox img"), "photo opens full size"); await b.keyboard.press("Escape");
    await b.click("#today .phx"); await b.waitForTimeout(1200);
    expect(!db.has("five-day-plan-photo:111:" + ph[0]) && !Object.values(saved().days).some(d => (d.ph || []).length), "removing deletes it everywhere");
    step("a photo added on the laptop syncs to the phone, opens full size, and removing it deletes it from the server");
  }

  expect(!errors.length, "page errors: " + errors.join(" | "));
  step("no page errors"); console.log("FIVE-DAY-PLAN E2E PASS");
} catch (e) { console.error(e.message); process.exitCode = 1; }
finally { await browser.close(); server.close(); }

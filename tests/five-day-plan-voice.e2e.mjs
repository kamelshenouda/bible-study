// Browser test of speaking or writing a reflection: real page + real API handlers; Google, Redis and the AI Gateway are faked.
// Run: PUBLIC_GOOGLE_CLIENT_ID=ours.apps.googleusercontent.com node tools/build.mjs five-day-plan
//      NODE_PATH=$(npm root -g) node tests/five-day-plan-voice.e2e.mjs desktop|mobile [screenshotDir]
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url), { chromium, devices } = require("playwright");
Object.assign(process.env, { PUBLIC_GOOGLE_CLIENT_ID: "ours.apps.googleusercontent.com", KV_REST_API_URL: "https://redis.test", KV_REST_API_TOKEN: "t" });
const sync = (await import("../api/five-day-plan.js")).makeHandler, voice = (await import("../api/five-day-plan-voice.js")).makeHandler, photos = (await import("../api/five-day-plan-photos.js")).makeHandler;
const F = require("../books/five-day-plan/src/fiveday.cjs");
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), ".."), kind = process.argv[2] || "desktop", shots = process.argv[3] || path.join(ROOT, "tests/out");
fs.mkdirSync(shots, { recursive: true });
const ar = kind === "mobile", OUT = path.join(ROOT, "dist/five-day-plan");
// What the fake AI answers, in the language of the run.
const SAID = ar ? "بطرس كان نايم في السجن في سلام. أنا محتاج السلام ده." : "Peter was calmly asleep in the prison. I need that peace.";
const REFL = ar ? { title: "بطرس كان نايم في سلام", passage: "أعمال 12", chapters: ["ACT 12"], saw: ["بطرس كان نايم في السجن في سلام."], me: ["أنا محتاج السلام ده."] } : { title: "Peter was calmly asleep", passage: "Acts 12", chapters: ["ACT 12"], saw: ["Peter was calmly asleep in the prison."], me: ["I need that peace."] };
const STUDY = ar ? { title: "ربنا صاحي وبطرس نايم", principle: "كرجل لله، أنام في سلام وأنا واثق إن ربنا صاحي.", sections: [{ heading: "السلام مش محتاج باب مفتوح", ref: "ACT 12:6", observation: "بطرس كان نايم بين عسكريين.", points: ["السلاسل كانت لسه في إيده.", "ربنا كان عارف مكانه."], balance: "هيرودس كان قتل يعقوب قبلها.", apply: "أسلّم ليلتي لربنا."}], live: [{ word: "أنام", text: "أصلي وأقفل الموبايل." }], question: "إيه اللي مصحّيني؟", connect: { day: 1, text: "في اليوم الأول شفت إن ربنا بيتكلم في الضلمة." } }
  : { title: "God is awake while Peter sleeps", principle: "As a man of God, I shall rest in peace because God is awake.", sections: [{ heading: "Peace does not wait for the door to open", ref: "ACT 12:6", observation: "Peter slept between two soldiers.", points: ["The chains were still on.", "God knew where he was."], balance: "Herod had already killed James.", apply: "I give Him my night." }], live: [{ word: "Rest", text: "Pray, then put the phone away." }], question: "What keeps me awake?", connect: { day: 1, text: "On Day 1 you saw God speak into the dark." } };
const ANYONE = STUDY.principle.replace("As a man of God", "As a child of God").replace("كرجل لله", "عشان أنا من أولاد الله");
const TOKENS = { kamel: "h." + Buffer.from('{"email":"kamel@example.com","given_name":"Kamel"}').toString("base64url") + ".s", guest: "h." + Buffer.from('{"email":"guest@example.com","given_name":"Guest"}').toString("base64url") + ".s" };
const db = new Map(), sets = new Map(); let failShape = false, failStudy = false, asked = [];
const fake = async (url, o = {}) => {
  if (url.includes("tokeninfo")) { const tk = decodeURIComponent(url.split("id_token=")[1]), who = Object.keys(TOKENS).find(k => TOKENS[k] === tk); return { ok: !!who, json: async () => ({ aud: process.env.PUBLIC_GOOGLE_CLIENT_ID, iss: "accounts.google.com", sub: who, email: who + "@example.com", email_verified: "true", exp: Date.now() / 1000 + 3600 }) }; }
  const b = JSON.parse(o.body);
  if (url.includes("transcription")) return { ok: true, json: async () => ({ text: SAID, durationInSeconds: 3 }) };
  if (url.includes("ai-gateway")) {
    const c = b.messages[0].content; asked.push(b); await new Promise(r => setTimeout(r, 150));
    if (c.startsWith("You turn") && failShape || c.startsWith("You write") && failStudy) { failShape = failStudy = false; return { ok: false, status: 500, json: async () => ({}) }; }
    return { ok: true, json: async () => ({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(c.startsWith("You turn") ? REFL : c.startsWith("You find") ? [{ point: 1, ref: "ACT 12:6" }] : c.startsWith("You write") ? (/man of God|كرجل لله/.test(c) ? STUDY : { ...STUDY, principle: ANYONE }) : []) } }] }) };
  }
  const [c, k, ...v] = b, s = sets.get(k) || new Set();
  const result = c === "INCR" ? (db.set(k, String(Number(db.get(k) || 0) + 1)), Number(db.get(k))) : c === "EXPIRE" ? 1 : c === "SET" ? (db.set(k, v[0]), "OK") : c === "GET" ? db.get(k) ?? null : c === "MGET" ? [k, ...v].map(x => db.get(x) ?? null) : c === "SADD" ? (sets.set(k, s.add(v[0])), 1) : c === "SREM" ? +s.delete(v[0]) : c === "SCARD" ? s.size : c === "SMEMBERS" ? [...s] : ([k, ...v].forEach(x => { db.delete(x); sets.delete(x); }), 1);
  return { ok: true, json: async () => ({ result }) };
};
const H = { "/api/five-day-plan-voice": voice(fake, { REFLECTION_EMAILS: "kamel@example.com" }), "/api/five-day-plan-photos": photos(fake), "/api/five-day-plan": sync(fake) };
const server = http.createServer((q, r) => {
  const p = q.url.split("?")[0]; if (H[p]) { q.headers["x-vercel-oidc-token"] = "t"; return H[p](q, r); }
  const f = p.endsWith("voice-lame.js") ? "voice-lame.js" : "index.html"; r.setHeader("Content-Type", f.endsWith("js") ? "text/javascript" : "text/html"); r.end(fs.readFileSync(path.join(OUT, f)));
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/five-day-plan/`;
const expect = (c, m) => { if (!c) throw new Error("FAILED: " + m); }, step = n => console.log("✓", n);
// A plan that began three weeks ago, with Day 1 already written: a second source for the Study Notes.
const sun = F.nextSunday(new Date()), start = F.iso(F.addDays(sun, -28));
const plan = () => JSON.stringify(F.cleanState({ start, nt: 1, on: true, st: 1, days: { 0: { note: "God spoke into the dark", t: 1 } } }));
const saved = who => JSON.parse(db.get("five-day-plan:" + who)), noteDay = who => Object.entries(saved(who).days).find(([, d]) => d.sn);
const browser = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] }), errors = [];
async function open(who, light) {
  const { defaultBrowserType, ...o } = ar ? devices["iPhone 13"] : { viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 };
  const c = await browser.newContext({ ...o, permissions: ["microphone"], acceptDownloads: true });
  await c.route("https://accounts.google.com/gsi/client", r => r.fulfill({ contentType: "text/javascript", body: `window.google={accounts:{id:{initialize(o){this.cb=o.callback},prompt(){setTimeout(()=>this.cb({credential:${JSON.stringify(TOKENS[who])}}),30)},renderButton(){},disableAutoSelect(){}}}};` }));
  const p = await c.newPage(); p.setDefaultTimeout(9000); p.on("pageerror", e => errors.push(e.message));
  await p.addInitScript(([l, th]) => { if (!localStorage.getItem("five-day-plan-lang")) { localStorage.setItem("five-day-plan-lang", JSON.stringify(l)); localStorage.setItem("five-day-plan-theme", JSON.stringify(th)); } }, [ar ? "ar" : "en", light ? "light" : "dark"]);
  await p.goto(base); return p;
}
const shot = async (p, n) => { await p.waitForTimeout(500); await p.screenshot({ path: path.join(shots, `${kind}-${n}.png`), fullPage: true }); };
const noScroll = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
try {
  db.set("five-day-plan:kamel", plan()); db.set("five-day-plan:guest", plan());
  const g = await open("guest"); await g.waitForFunction(() => /guest/i.test(document.getElementById("acct").textContent)); await g.waitForSelector("#vMic");
  expect(await g.isVisible(".vai a"), "says where the words go"); await g.click("#todayNote"); await g.keyboard.type(SAID); await g.click("#vMake"); await g.waitForSelector("#vn .study .principle");
  expect((await g.textContent("#vn")).includes(ANYONE), "neutral wording for others"); step("anyone signed in: notes in wording that fits everyone");
  db.set(`five-day-plan-use:${new Date().toISOString().slice(0, 10)}:shape:guest`, "6"); await g.click("#todayNote"); await g.keyboard.press("End"); await g.keyboard.type(" more"); await g.click("#vMake"); await g.waitForSelector(".vmsg.bad");
  expect(/limit|لحد/.test(await g.textContent(".vmsg.bad")) && await g.$("#vn .study"), "the daily limit is explained and nothing is lost"); step("the daily limit is explained; words and old notes stay");
  { // signed out: the box is there, and making notes asks for sign-in first
    const c = await browser.newContext(); c.setDefaultTimeout(9000); await c.route("https://accounts.google.com/gsi/client", r => r.abort()); const s = await c.newPage(); await s.addInitScript(pl => localStorage.setItem("five-day-plan-v1", pl), plan()); await s.goto(base);
    await s.waitForSelector("#vMic"); await s.click("#vMic"); expect(await s.isVisible("#gate"), "asks to sign in"); await c.close(); step("signed out: Record asks to sign in first");
  }

  const p = await open("kamel", ar);
  await p.waitForSelector("#vMic"); expect(await p.isVisible("#todayNote"), "the box is open on the day"); expect(!(await p.$("#vMake")), "nothing to make yet"); await shot(p, "1-empty");
  // Half-read days keep their tick when a reflection is written.
  await p.click("#today .chr[data-part=o]");
  await p.click("#todayNote"); await p.keyboard.type(SAID); await p.waitForSelector("#vMake");
  failShape = true; await p.click("#vMake"); await p.waitForSelector("#vRetry"); expect(await p.isVisible(".vmsg.bad"), "failure is said"); step("typed: a failed step says so and keeps the words");
  failStudy = true; await p.click("#vRetry"); await p.waitForSelector("#vn .vnote h3"); await p.waitForSelector("#vRetry");
  expect((await p.textContent("#vn .vnote h3")) === REFL.title && !(await p.$("#vn .study")), "the reflection shows and is saved before the Study Notes"); 
  const first = noteDay("kamel"); expect(first && first[1].o === true && first[1].note.includes(SAID.slice(0, 10)), "saved with the day, half tick kept: " + JSON.stringify(first));
  await p.click("#vRetry"); await p.waitForSelector("#vn .study .principle"); const t1 = await p.textContent("#vn");
  expect(t1.includes(STUDY.principle) && t1.includes(STUDY.sections[0].balance) && await p.$("#vn [data-goday='0']"), "Study Notes with the balancing fact and the link to Day 1");
  expect(asked.some(b => b.messages[1].content.includes("God spoke into the dark")), "other days' reflections were given as a second source");
  await p.waitForTimeout(300); expect(sets.get("five-day-plan-notes:kamel").size === 1, "the replaced copy was deleted"); expect(!(await p.$("#vMake")), "nothing more to do");
  expect(await noScroll(p), "no sideways scroll"); await shot(p, "2-notes"); step("typed: reflection, then Study Notes, saved with the day; a failed Study Notes step retries alone");

  const day = +first[0];
  await p.reload(); await p.waitForSelector("#vn .study"); step("still there after reloading");
  await p.click(`#today .sd[data-j="${day - 1}"]`); await p.waitForFunction(d => +document.getElementById("vx").dataset.i === d, day - 1);
  await p.click("#vMic"); await p.waitForSelector("#vStop"); await p.waitForTimeout(1600); await shot(p, "3-recording");
  await p.click("#vStop"); await p.waitForSelector("#vn .study", { timeout: 15000 });
  expect((await p.textContent("#todayNote")).includes(SAID.slice(0, 10)), "the words are in the box"); step("spoken on another day: stopping starts everything by itself; the raw words are in the box");
  await p.click(`#today .sd[data-j="${day - 2}"]`); await p.waitForFunction(d => +document.getElementById("vx").dataset.i === d, day - 2);
  await p.click("#vMic"); await p.waitForSelector("#vStop"); await p.waitForTimeout(1200); await p.click(`#today .sd[data-j="${day}"]`);
  await p.waitForFunction(() => !document.getElementById("vStop")); for (let k = 0; k < 40 && !(saved("kamel").days[day - 2] || {}).sn; k++) await p.waitForTimeout(150);
  expect(saved("kamel").days[day - 2].sn && +(await p.getAttribute("#vx", "data-i")) === day, "leaving the day finishes its recording for that day"); step("leaving the day while recording keeps the words with the right day");

  await p.click("#todayNote"); await p.keyboard.press("End"); await p.keyboard.type(" more"); await p.waitForSelector("#vMake"); expect(await p.$("#vn .study"), "old notes stay until updated"); step("changing the words offers to update the notes");
  await p.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(400);

  const q = await open("kamel"); await q.waitForSelector("#vn .study"); await q.click('#tabbar [data-v="journal"]'); await q.waitForSelector("#journal .principle");
  expect(await noScroll(q), "journal: no sideways scroll"); await shot(q, "4-journal");
  await q.fill("#jq", ar ? "يعقوب" : "James"); await q.waitForTimeout(200); expect((await q.$$("#journal .ent")).length === 3, "search reaches the notes"); await q.fill("#jq", "");
  await q.click("#journal .eh"); await q.waitForSelector("#reader .study"); const order = await q.$$eval("#reader .vraw, #reader .vpanel", e => e.map(x => x.className)); expect(order[0] === "vraw" && order.length === 3, "raw words, reflection, Study Notes: " + order);
  await q.waitForTimeout(500); await q.screenshot({ path: path.join(shots, `${kind}-5-reader.png`) }); await q.click("#rX");
  await q.click("#expBtn"); await q.click('[data-x="txt"]'); const [dl] = await Promise.all([q.waitForEvent("download"), q.click("#exGo")]); const md = fs.readFileSync(await dl.path(), "utf8");
  expect(md.includes(STUDY.principle) && md.includes(REFL.saw[0]) && md.includes("James") !== ar, "text export has all three parts");
  await q.click("#expBtn"); await q.click('[data-x="pdf"]'); const [w] = await Promise.all([q.waitForEvent("popup"), q.click("#exGo")]); await w.waitForSelector(".study"); expect((await w.textContent("body")).includes(STUDY.question), "booklet has the notes"); await w.close();
  step("another device: Journal, search, reader and both exports have the notes");

  await p.click("#planBtn"); await p.click("#shReset"); await p.click("#shReset"); await p.waitForTimeout(600);
  expect(![...db.keys()].some(k => k.startsWith("five-day-plan-note:kamel")), "start over deletes the notes"); step("start over deletes the notes everywhere");
  expect(!errors.length, "page errors: " + errors.join(" | ")); console.log(kind, "VOICE E2E PASS");
} catch (e) { console.error(e.message, errors); process.exitCode = 1; }
finally { await browser.close(); server.close(); }

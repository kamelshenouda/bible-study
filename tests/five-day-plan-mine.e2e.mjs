// Browser test of the personal journal: real page + real API handlers; Google, Redis and the AI Gateway are faked.
// Run: PUBLIC_GOOGLE_CLIENT_ID=ours.apps.googleusercontent.com node tools/build.mjs five-day-plan
//      NODE_PATH=$(npm root -g) node tests/five-day-plan-mine.e2e.mjs [screenshotDir or -] [phone|phone-ar|float|desktop|look1|look2-ar]
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
// On a finished reflection Edit opens the editor; its own-words tab leads to the writing box.
const viaEditor = async p => { await p.click("#edit[open] [data-et=own]"); await p.click("#edVoice"); };
const require = createRequire(import.meta.url), { chromium, devices } = require("playwright");
Object.assign(process.env, { PUBLIC_GOOGLE_CLIENT_ID: "ours.apps.googleusercontent.com", KV_REST_API_URL: "https://redis.test", KV_REST_API_TOKEN: "t", REFLECTION_EMAILS: "kamel@example.com" });
const session = (await import("../api/five-day-plan-session.js")).makeHandler, sync = (await import("../api/five-day-plan.js")).makeHandler, voice = (await import("../api/five-day-plan-voice.js")).makeHandler;
const F = require("../books/five-day-plan/src/fiveday.cjs"), ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), ".."), OUT = path.join(ROOT, "dist/five-day-plan"), shots = process.argv[2] === "-" ? "" : process.argv[2], only = process.argv[3];
if (shots) fs.mkdirSync(shots, { recursive: true });
const T = { en: { said: "I had coffee with Sam today and we laughed about school. This week I want to call my mother, fix the bike and sleep early.", more: "Also buy bread.", note: { title: "Coffee with Sam", parts: [{ heading: "Sam", blocks: [{ p: "I had coffee with Sam today, and we laughed about school. I didn't know how much I missed him." }] }, { heading: "This week", blocks: [{ p: "I want to:" }, { points: ["Call my mother.", "Fix the bike.", "Sleep early."] }] }] } },
  ar: { said: "شربت قهوة مع سامي النهارده وضحكنا على أيام المدرسة. الأسبوع ده عايز أكلم أمي وأصلّح العجلة وأنام بدري.", more: "وكمان أشتري عيش.", note: { title: "قهوة مع سامي", parts: [{ heading: "سامي", blocks: [{ p: "شربت قهوة مع سامي النهارده، وضحكنا على أيام المدرسة. ماكنتش عارف إنه واحشني كده." }] }, { heading: "الأسبوع ده", blocks: [{ p: "عايز:" }, { points: ["أكلم أمي.", "أصلّح العجلة.", "أنام بدري."] }] }] } } };
let L = "en", slow = 0, asked = []; const db = new Map(), sets = new Map(), TK = "h." + Buffer.from('{"email":"kamel@example.com","given_name":"Kamel"}').toString("base64url") + ".s";
const fake = async (url, o = {}) => {
  if (url.includes("tokeninfo")) return { ok: true, json: async () => ({ aud: process.env.PUBLIC_GOOGLE_CLIENT_ID, iss: "accounts.google.com", sub: "kamel", email: "kamel@example.com", email_verified: "true", exp: Date.now() / 1000 + 3600 }) };
  const b = JSON.parse(o.body); if (url.includes("transcription")) return { ok: true, json: async () => ({ text: T[L].said, durationInSeconds: 4 }) };
  if (url.includes("ai-gateway")) { const c = b.messages[0].content; asked.push(c.slice(0, 14)); await new Promise(r => setTimeout(r, slow || 100));
    const out = c.startsWith("You put") ? T[L].note : c.startsWith("You translate") ? [...b.messages[1].content.matchAll(/^(\d+)\. /gm)].map(m => ({ line: +m[1], text: (/EGYPTIAN/.test(c) ? "سطر بالعربي " : "English line ") + m[1] })) : [];
    return { ok: true, json: async () => ({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(out) } }] }) }; }
  const [c, k, ...v] = b, s = sets.get(k) || new Set();
  const result = c === "HGET" ? null : c === "INCR" ? (db.set(k, String(Number(db.get(k) || 0) + 1)), Number(db.get(k))) : c === "EXPIRE" ? 1 : c === "SET" ? (db.set(k, v[0]), "OK") : c === "GET" ? db.get(k) ?? null : c === "MGET" ? [k, ...v].map(x => db.get(x) ?? null) : c === "SADD" ? (sets.set(k, s.add(v[0])), 1) : c === "SREM" ? v.filter(x => s.delete(x)).length : c === "SCARD" ? s.size : c === "SMEMBERS" ? [...s] : ([k, ...v].forEach(x => { db.delete(x); sets.delete(x); }), 1);
  return { ok: true, json: async () => ({ result }) };
};
const H = { "/api/five-day-plan-voice": voice(fake, { REFLECTION_EMAILS: "kamel@example.com" }), "/api/five-day-plan": sync(fake), "/api/five-day-plan-session": session(fake, { REFLECTION_EMAILS: "kamel@example.com" }) };
const server = http.createServer((q, r) => { const p = q.url.split("?")[0]; if (H[p]) { q.headers["x-vercel-oidc-token"] = "t"; return H[p](q, r); } if (p.startsWith("/api/")) { r.statusCode = 503; return r.end("{}"); }
  const f = p.endsWith("voice-lame.js") ? "voice-lame.js" : "index.html"; r.setHeader("Content-Type", f.endsWith("js") ? "text/javascript" : "text/html"); r.end(fs.readFileSync(path.join(OUT, f))); }).listen(0);
const base = `http://127.0.0.1:${server.address().port}/five-day-plan/`, expect = (c, m) => { if (!c) throw new Error("FAILED: " + m); }, soon = async (f, m) => { for (let i = 0; i < 160; i++) { if (await f()) return; await new Promise(r => setTimeout(r, 50)); } throw new Error("FAILED: " + m); };
const start = F.iso(F.addDays(F.nextSunday(new Date()), -28)), saved = () => JSON.parse(db.get("five-day-plan:kamel")), mine = () => Object.values(saved().mine || {}).filter(e => e.note);
const browser = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] }), errors = [];
const PLUS = ".jplus", BOX = "#jNew .rich", fold = (p, f) => p.click(`[data-fd="${f}"]`), row = "#journal :is(.kr,.ke,.kq,.ent,.jc)", READ = "#reader[open] .mnote", organize = async p => { const r = p.locator(row).first(); if (await r.locator("[data-mk]").count()) { await r.locator("summary").first().click(); return r.locator("[data-mk]").click(); } await r.click(); await p.click("#reader .rtop .cmore summary"); await p.click("#reader [data-mk]"); };
try {
  for (const [name, look, lang, theme, opts] of [["phone", 3, "en", "dark", devices["iPhone 13"]], ["phone-ar", 3, "ar", "light", devices["iPhone 13"]], ["float", 3, "en", "light", devices["iPhone 13"]], ["desktop", 0, "en", "dark", { viewport: { width: 1200, height: 900 } }], ["look1", 1, "en", "dark", devices["iPhone 13"]], ["look2-ar", 2, "ar", "dark", { viewport: { width: 1200, height: 900 } }]].filter(x => !only || x[0] === only)) {
    L = lang; slow = 0; asked = []; db.clear(); sets.clear();
    db.set("five-day-plan:kamel", JSON.stringify(F.cleanState({ start, nt: 1, on: true, st: 1, days: { 0: { note: L === "ar" ? "ربنا اتكلم في الضلمة" : "God spoke into the dark", t: 1 }, 2: { note: L === "ar" ? "نوح أطاع" : "Noah obeyed", t: 1 } } })));
    const { defaultBrowserType, ...o } = opts, c = await browser.newContext({ reducedMotion: "reduce", deviceScaleFactor: 2, ...o, permissions: ["microphone"], acceptDownloads: true });
    await c.route("https://accounts.google.com/gsi/client", r => r.fulfill({ contentType: "text/javascript", body: `window.google={accounts:{id:{initialize(o){this.cb=o.callback},prompt(){setTimeout(()=>this.cb({credential:${JSON.stringify(TK)}}),30)},renderButton(){},disableAutoSelect(){}}}};` }));
    if (!shots) await c.route("https://fonts.googleapis.com/**", r => r.abort());
    const p = await c.newPage(); p.setDefaultTimeout(9000); p.on("pageerror", e => errors.push(name + ": " + e.message));
    await p.addInitScript(x => { if (!localStorage.getItem("five-day-plan-lang")) for (const k in x) localStorage.setItem("five-day-plan-" + k, JSON.stringify(x[k])); }, { lang, theme, look, looks: true, ...(name === "float" ? { write: 2 } : {}) });
    const shot = async n => { if (shots) { await p.waitForTimeout(500); await p.screenshot({ path: path.join(shots, `${name}-${n}.png`) }); } }, fits = async m => expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + " fits: " + m);
    await p.goto(base); await p.waitForFunction(() => /kamel/i.test(document.getElementById("acct").textContent)); await p.click("#tabbar [data-v=journal]"); await p.waitForSelector(PLUS); if (look) await p.waitForSelector(`[data-look="${look}"]`, { state: "attached" });
    // The Bible folder is as it was, and personal starts empty.
    expect(await p.getAttribute('[data-fd="all"]', "aria-pressed") === "true" && await p.locator(row).count() === 2, name + ": opens on All"); await fold(p, "bible"); expect(await p.locator(row).count() >= 1, name + ": the Bible journal"); await fits("bible"); await shot("1-bible");
    await fold(p, "mine"); expect(await p.isVisible(".mempty") && !(await p.locator(row).count()), name + ": no personal entry yet"); await fits("empty"); await shot("2-empty");
    // Written: the box opens in front of me, and Done keeps my words as they are. Organized only when I ask.
    await fold(p, "bible"); await p.click(PLUS); expect(await p.evaluate(() => document.activeElement.id) === "mineNote" && await p.getAttribute('[data-fd="all"]', "aria-pressed") === "true", name + ": the plus opens the writing box"); await shot("3-write");
    await p.keyboard.insertText(T[L].said); await soon(() => mine().length === 1, name + ": saved while writing"); if (await p.isVisible("#jNew .wx")) await shot("4-words"); slow = 900;
    await p.click("#jNew [data-a=vDone]"); await p.waitForSelector(BOX, { state: "detached" }); await p.waitForTimeout(500); expect(!asked.some(a => a.startsWith("You put")) && !mine()[0].sn && !(await p.isVisible("#askSheet")) && !(await p.isVisible("#reader")), name + ": written words stay as they are, and nothing is asked");
    await fold(p, "mine"); expect((await p.locator(row).first().textContent()).includes(T[L].said.slice(0, 20)), name + ": they stand in the list"); await shot("5-kept"); await organize(p); await p.waitForSelector("#reader[open] .vpage"); await shot("6-organizing"); slow = 0;
    await p.waitForSelector(READ); expect(await p.locator(READ + " li").count() === 3 && await p.locator(READ + " h4").count() === 2 && await p.locator("#reader .vraw").count() === 1, name + ": paragraphs, points, headings and my own words"); await shot("7-organized");
    expect(!asked.some(a => /^You (turn|write|find|file|sort)/.test(a)) && !(await p.locator("#reader .study, #reader .tags").count()), name + ": no Study Notes, no topics");
    await soon(() => mine()[0] && mine()[0].sn, name + ": saved with its note"); await fits("reader"); await p.click("#rX"); await fold(p, "mine"); expect(await p.locator(row).count() === 1 && !(await p.locator(BOX).count()), name + ": one line in the list"); await shot("8-personal");
    // Recorded: organized by itself.
    await p.click(PLUS); await p.locator(BOX).blur(); await p.click("#jNew [data-a=vMic]"); await p.waitForSelector("#jNew [data-a=vStop]"); await p.waitForTimeout(3400); await shot("9-recording"); await p.click("#jNew [data-a=vStop]"); await p.waitForSelector(READ); await soon(() => mine().length === 2 && mine().every(e => e.sn), name + ": the recording is kept as words and organized"); await p.click("#rX"); expect(await p.locator(row).count() === 2, name + ": two entries");
    // One view with everything, and the Journal opens on it.
    await fold(p, "all"); expect(await p.locator(row).count() === 4, name + ": everything in one view: " + await p.locator(row).count()); await fits("all"); await shot("10-all");
    await p.reload(); await p.waitForSelector(PLUS); expect(await p.getAttribute('[data-fd="all"]', "aria-pressed") === "true", name + ": always opens on All");
    await fold(p, "bible"); await p.click('[data-fd="mine"]'); expect(await p.locator(row).count() === 2, name + ": still there after a reload");
    // The other language, editing, and removing.
    if (look) {
      await p.locator(row).first().click(); await p.waitForSelector(READ); await p.click("#reader .rtop .cmore summary"); await p.click("#reader [data-tr]"); await p.waitForFunction(q => { const e = document.querySelector("#reader .mnote"); return e && e.lang !== q; }, L);
      await p.click("#reader .rtop .cmore summary"); await p.click("#reader [data-edit]"); await viaEditor(p); await p.waitForSelector(BOX); await p.keyboard.press("Control+End"); await p.keyboard.insertText(" " + T[L].more); const n = asked.filter(a => a.startsWith("You put")).length; await p.click("#jNew [data-a=vDone]"); await soon(() => mine().some(e => e.note.includes(T[L].more)), name + ": edited");
      await p.waitForTimeout(700); expect(!(await p.isVisible("#askSheet")) && !(await p.isVisible("#reader")) && asked.filter(a => a.startsWith("You put")).length === n, name + ": changed words are not organized by themselves"); await shot("11-changed"); await p.locator(row).first().click(); await soon(async () => /سطر بالعربي|English line/.test(await p.textContent("#reader")) || (await p.textContent("#reader")).includes(T[L].more), name + ": the page shows my changed words"); expect(!(await p.locator(READ).count()), name + ": not the organized ones from before"); await shot("11-changed-page"); await p.click("#reader .rtop .cmore summary"); await shot("11-menu"); expect(await p.isVisible("#reader [data-mk]"), name + ": changed words can be organized again");
      await p.click("#reader [data-rm]"); await p.click("#reader [data-rm]");
    } else { const card = p.locator(".jc").first(); await card.locator(".cmore summary").click(); await shot("11-menu"); await card.locator("[data-rm]").click(); await card.locator("[data-rm]").click(); }
    await soon(() => mine().length === 1, name + ": removed"); expect(await p.locator(row).count() === 1 && !(await p.isVisible("#reader")), name + ": one left");
    // Exported with its folder, and kept when the plan starts over (the button itself is tested elsewhere: here the saved plan).
    await p.evaluate(() => document.getElementById("expBtn").click()); await p.waitForSelector("#expSheet[open]"); await shot("12-export"); expect(!(await p.locator('#expSheet .exw [aria-pressed="true"]').count()) && await p.isDisabled("#exGo"), name + ": export asks which journal"); await p.click('#expSheet [data-w="mine"]'); expect(await p.isEnabled("#exGo"), name + ": then it goes"); await p.keyboard.press("Escape");
    await c.close(); console.log("✓", name);
  }
  expect(!errors.length, "page errors: " + errors.join(" | ")); console.log("all passed");
} catch (e) { const q = browser.contexts()[0]; if (shots && q) await q.pages()[0].screenshot({ path: path.join(shots, "failed.png") }).catch(() => {}); console.error(e.message, errors); process.exitCode = 1; } finally { await browser.close(); server.close(); }

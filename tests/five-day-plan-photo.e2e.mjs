// Browser test: a photo of a written page in the personal journal becomes text. Real page + real API handlers; Google, Redis and the AI are faked.
// Run: PUBLIC_GOOGLE_CLIENT_ID=ours.apps.googleusercontent.com node tools/build.mjs five-day-plan
//      NODE_PATH=$(npm root -g) node tests/five-day-plan-photo.e2e.mjs [screenshotDir or -] [phone|phone-ar|float|desktop]
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url), { chromium, devices } = require("playwright");
Object.assign(process.env, { PUBLIC_GOOGLE_CLIENT_ID: "ours.apps.googleusercontent.com", KV_REST_API_URL: "https://redis.test", KV_REST_API_TOKEN: "t", REFLECTION_EMAILS: "kamel@example.com" });
const load = async n => (await import(`../api/${n}.js`)).makeHandler, [session, sync, voice, photos] = await Promise.all(["five-day-plan-session", "five-day-plan", "five-day-plan-voice", "five-day-plan-photos"].map(load));
const F = require("../books/five-day-plan/src/fiveday.cjs"), ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), ".."), OUT = path.join(ROOT, "dist/five-day-plan"), shots = process.argv[2] === "-" ? "" : process.argv[2], only = process.argv[3];
if (shots) fs.mkdirSync(shots, { recursive: true });
// Sample text, nobody's journal.
const PAGE = { lines: ["29/12/2026", "**صباح هادي**", "", "شربت القهوة و**قعدت ساكت** شوية ....", "[**شكراً يا رب**] على اليوم الجديد", "---", "Quiet morning", "Resting in Your **presence**"], unsure: [{ word: "in", maybe: "on" }] };
let slow = 0, down = 0, empty = false; const db = new Map(), sets = new Map(), TK = "h." + Buffer.from('{"email":"kamel@example.com","given_name":"Kamel"}').toString("base64url") + ".s";
const fake = async (url, o = {}) => {
  if (url.includes("tokeninfo")) return { ok: true, json: async () => ({ aud: process.env.PUBLIC_GOOGLE_CLIENT_ID, iss: "accounts.google.com", sub: "kamel", email: "kamel@example.com", email_verified: "true", exp: Date.now() / 1000 + 3600 }) };
  const b = JSON.parse(o.body);
  if (url.includes("ai-gateway")) { if (down) return { ok: false, status: 402, json: async () => ({ error: "no credit" }) }; await new Promise(r => setTimeout(r, slow || 60));
    const out = b.messages[0].content.startsWith("You copy") ? empty ? { lines: [], unsure: [] } : PAGE : b.messages[0].content.startsWith("You put a person") ? { title: "صباح هادي", parts: [{ heading: "القهوة", blocks: [{ p: "شربت القهوة وقعدت ساكت شوية." }, { points: ["شكراً يا رب على اليوم الجديد"] }] }] } : b.messages[0].content.startsWith("You translate") ? [...b.messages[1].content.matchAll(/^(\d+)\. /gm)].map(m => ({ line: +m[1], text: "English line " + m[1] })) : []; return { ok: true, json: async () => ({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(out) } }] }) }; }
  const [c, k, ...v] = b, s = sets.get(k) || new Set();
  const result = c === "INCR" ? 1 : c === "EXPIRE" ? 1 : c === "SET" ? (db.set(k, v[0]), "OK") : c === "GET" ? db.get(k) ?? null : c === "MGET" ? [k, ...v].map(x => db.get(x) ?? null) : c === "SADD" ? (sets.set(k, s.add(v[0])), 1) : c === "SREM" ? v.filter(x => s.delete(x)).length : c === "SCARD" ? s.size : c === "SMEMBERS" ? [...s] : [k, ...v].filter(x => db.delete(x)).length;
  return { ok: true, json: async () => ({ result }) };
};
const E = { REFLECTION_EMAILS: "kamel@example.com" }, H = { "/api/five-day-plan-voice": voice(fake, E), "/api/five-day-plan": sync(fake), "/api/five-day-plan-session": session(fake, E), "/api/five-day-plan-photos": photos(fake) };
const server = http.createServer((q, r) => { const p = q.url.split("?")[0]; if (H[p]) { q.headers["x-vercel-oidc-token"] = "t"; return H[p](q, r); } if (p.startsWith("/api/")) { r.statusCode = 503; return r.end("{}"); } r.setHeader("Content-Type", "text/html"); r.end(fs.readFileSync(path.join(OUT, "index.html"))); }).listen(0);
const base = `http://127.0.0.1:${server.address().port}/five-day-plan/`, expect = (c, m) => { if (!c) throw new Error("FAILED: " + m); }, soon = async (f, m) => { for (let i = 0; i < 160; i++) { if (await f()) return; await new Promise(r => setTimeout(r, 50)); } throw new Error("FAILED: " + m); };
const mine = () => Object.values(JSON.parse(db.get("five-day-plan:kamel")).mine || {}).filter(e => e.note || e.ph), kept = () => [...db.keys()].filter(k => k.startsWith("five-day-plan-photo:")).length;
const browser = await chromium.launch(), errors = [], BOX = "#jNew .rich", PIC = "#jNew [data-a=vPic]", row = "#journal .jc.my";
try {
  // A written page, drawn here, bigger than what is sent.
  const q = await browser.newPage({ viewport: { width: 1500, height: 2000 }, deviceScaleFactor: 2 }); await q.setContent(`<body style="margin:0;background:#4a3d33"><div dir="rtl" style="position:absolute;inset:90px;padding:80px;background:repeating-linear-gradient(#f3e7cf 0 88px,#cdbf9f 88px 90px);font:italic 56px/90px serif;color:#222">${F.mdToHtml(PAGE.lines.join("\n"))}</div>`); const file = await q.screenshot({ type: "jpeg", quality: 90 }); await q.close();
  for (const [name, look, lang, theme, opts] of [["phone", 3, "en", "dark", devices["iPhone 13"]], ["phone-ar", 3, "ar", "light", devices["iPhone 13"]], ["float", 3, "en", "light", devices["iPhone 13"]], ["desktop", 0, "en", "dark", { viewport: { width: 1200, height: 900 } }]]) {
    if (only && only !== name) continue; slow = down = 0; empty = false; db.clear(); sets.clear();
    db.set("five-day-plan:kamel", JSON.stringify(F.cleanState({ start: F.iso(F.addDays(F.nextSunday(new Date()), -28)), nt: 1, on: true, st: 1, days: { 0: { note: "God spoke into the dark", t: 1 } } })));
    const { defaultBrowserType, ...o } = opts, c = await browser.newContext({ reducedMotion: "reduce", deviceScaleFactor: 2, ...o });
    await c.route("https://accounts.google.com/gsi/client", r => r.fulfill({ contentType: "text/javascript", body: `window.google={accounts:{id:{initialize(o){this.cb=o.callback},prompt(){setTimeout(()=>this.cb({credential:${JSON.stringify(TK)}}),30)},renderButton(){},disableAutoSelect(){}}}};` }));
    if (!shots) await c.route("https://fonts.googleapis.com/**", r => r.abort());
    const p = await c.newPage(); p.setDefaultTimeout(9000); p.on("pageerror", e => errors.push(name + ": " + e.message));
    await p.addInitScript(x => { if (!localStorage.getItem("five-day-plan-lang")) for (const k in x) localStorage.setItem("five-day-plan-" + k, JSON.stringify(x[k])); }, { lang, theme, look, looks: true, ...(name === "float" ? { write: 2 } : {}) });
    const shot = async n => { if (shots) { await p.waitForTimeout(500); await p.screenshot({ path: path.join(shots, `${name}-${n}.png`) }); } }, fits = async m => expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + " fits: " + m);
    const pick = async (n = 1) => { const [f] = await Promise.all([p.waitForEvent("filechooser"), p.click(PIC)]); await f.setFiles(Array.from({ length: n }, (_, k) => ({ name: `page${k}.jpg`, mimeType: "image/jpeg", buffer: file }))); };
    await p.goto(base); await p.waitForFunction(() => /kamel/i.test(document.getElementById("acct").textContent)); await p.click("#tabbar [data-v=journal]"); await p.waitForSelector("#jFold .jplus"); if (look) await p.waitForSelector(`[data-look="${look}"]`, { state: "attached" });
    // Read, and in the box line by line.
    await p.click("#jFold .jplus"); await p.waitForSelector(PIC); await shot("1-box"); slow = 900; await pick(); await p.waitForSelector("#jNew .vpage"); await p.waitForSelector("#jNew .wph img[src]"); await shot("2-reading"); await fits("reading");
    await p.waitForSelector(BOX + " hr"); slow = 0; const d = await p.evaluate(s => [...document.querySelectorAll(s + ">div")].map(e => [e.textContent, getComputedStyle(e).direction]), BOX);
    expect(d.some(([t, w]) => t === "Quiet morning" && w === "ltr") && d.some(([t, w]) => t.startsWith("شربت") && w === "rtl"), name + ": every line reads its own way"); expect(await p.locator(BOX + " b").count() === 4, name + ": what was marked is bold");
    await soon(async () => /“in”|«in»/.test(await p.textContent("#jNew .vmsg")), name + ": the word to check is named"); await p.locator("#jNew .redit").scrollIntoViewIfNeeded(); await shot("3-words"); await fits("words");
    await soon(() => mine().length === 1 && mine()[0].ph.length === 1 && mine()[0].note === PAGE.lines.join("\n"), name + ": the photo and all its words are saved");
    // Changing a word keeps the rest as it was; Done asks nothing.
    await p.click(BOX); await p.keyboard.press("Control+End"); await p.keyboard.insertText(" today"); await soon(() => mine()[0].note === PAGE.lines.join("\n").replace(/\*\*$/, "") + "** today" || mine()[0].note === PAGE.lines.join("\n").replace(/\*\*$/, " today**"), name + ": edited, the rest unchanged");
    if (await p.isVisible("#jNew .wx")) await shot("4-edit"); await p.click("#jNew [data-a=vDone]"); await p.waitForSelector(BOX, { state: "detached" }); expect(!(await p.isVisible("#askSheet")), name + ": nothing is asked"); await soon(async () => { const r = await p.textContent("#reader"); return r.includes("القهوة") && r.includes("وقعدت ساكت") || r.includes("English line"); }, name + ": it opens full screen and is organized by itself"); await soon(() => !!mine()[0].sn, name + ": and saved"); await shot("5-organized"); await p.keyboard.press("Escape"); await p.waitForFunction(() => !document.getElementById("reader").open);
    await soon(async () => /صباح هادي|English line/.test(await p.textContent(row)), name + ": listed by its title"); await shot("5-list");
    if (look) { await p.locator(row).first().click(); await p.waitForSelector("#reader[open] .rph img[src]"); await p.waitForTimeout(900); expect(/القهوة|English line/.test(await p.textContent("#reader")), name + ": organized, with its photo"); await shot("6-read"); await fits("reader"); await p.click("#rX"); }
    // Another page: cancelled, so its photo goes too. Then without credit: the photo stays, and can be read later.
    await p.click("#jFold .jplus"); slow = 1500; await pick(); await soon(() => kept() === 2, name + ": saved while reading"); await p.waitForSelector("#jNew .vpage"); await p.click("#jNew [data-a=vCancel]"); await soon(() => kept() === 1, name + ": cancelled, and its photo is gone"); slow = 0;
    if (!(await p.isVisible(PIC))) await p.click("#jFold .jplus"); down = 1; await pick(); await p.waitForSelector("#jNew .vmsg.bad"); await shot("7-no-credit"); down = 0; await p.click("#jNew [data-a=vRetry]"); await p.waitForSelector(BOX + " hr"); expect(kept() === 2 && mine().length === 2, name + ": read again, not saved twice");
    await p.click("#jNew [data-a=vDone]"); await p.waitForSelector("#reader[open]"); await p.keyboard.press("Escape"); await p.waitForFunction(() => !document.getElementById("reader").open); await p.click("#jFold .jplus"); empty = true; await pick(2); await soon(async () => (await p.locator("#jNew .wph .ph").count()) === 2 && !(await p.isVisible("#jNew .vpage")), name + ": two photos without words"); await soon(() => mine().length === 3, name + ": photos alone are an entry"); empty = false;
    // After a reload the photo's words can still be read.
    await p.reload(); await p.waitForSelector("#jFold .jplus"); await soon(async () => (await p.locator(row).count()) === 3, name + ": all still there");
    await c.close(); console.log("✓", name);
  }
  expect(!errors.length, "page errors: " + errors.join(" | ")); console.log("all passed");
} catch (e) { const q = browser.contexts()[0]; if (shots && q && q.pages()[0]) await q.pages()[0].screenshot({ path: path.join(shots, `failed-${only || ""}.png`) }).catch(() => {}); console.error(e.message, errors); process.exitCode = 1; } finally { await browser.close(); server.close(); }

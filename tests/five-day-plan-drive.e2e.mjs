// The Google Drive backup in a browser: turned on, an edit from Drive arriving, connecting again, off. Same build as the
// other browser tests; the server's side is played here (its own test: five-day-plan-drive.test.mjs). OUT=/folder for pictures.
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url), { chromium, devices } = require("playwright"), F = require("../books/five-day-plan/src/fiveday.cjs");
const DIST = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../dist"), OUT = process.env.OUT, expect = (c, m) => { if (!c) throw new Error("FAILED: " + m); };
const TOKEN = "h." + Buffer.from(JSON.stringify({ email: "guest@example.com", given_name: "Guest" })).toString("base64url") + ".s", types = { html: "text/html", js: "text/javascript", png: "image/png", webmanifest: "application/manifest+json" };
const start = F.iso(F.addDays(F.nextSunday(new Date()), -7)), plan = note => ({ start, nt: 1, ot: 1, on: true, st: 1, days: { 0: { done: true, note, t: note === "words from my Drive" ? 9 : 1 } } });
let state, allowed = true, drive, calls = [];
const server = http.createServer(async (q, r) => {
  const u = q.url.split("?")[0], json = (o, s = 200) => { r.statusCode = s; r.setHeader("Content-Type", "application/json"); r.end(s === 204 ? undefined : JSON.stringify(o)); }; let b = ""; for await (const c of q) b += c; b = b && JSON.parse(b);
  if (u === "/api/five-day-plan") { if (q.method === "PUT") state = F.mergeState(state, b); return json({ state, looks: true, ...(allowed ? { drive: true } : {}) }); }
  if (u === "/api/five-day-plan-drive") { calls.push(q.method + (b.sync ? " sync" : b.connect ? " connect" : "")); if (q.method === "DELETE") { drive = { on: false }; return json(null, 204); } if (b.connect) { drive = { on: true, last: Date.now(), folder: "abc", err: "", long: 0 }; return json({ url: "/five-day-plan/?drive=ok" }); } const c = drive.changed || 0; delete drive.changed; if (c) state = F.cleanState(plan("words from my Drive")); return json({ ...drive, changed: c }); }
  const p = path.join(DIST, u.endsWith("/") ? u + "index.html" : u); if (u.startsWith("/api/") || !fs.existsSync(p)) return json({}, 404); r.setHeader("Content-Type", types[p.split(".").pop()] || "text/plain"); r.end(fs.readFileSync(p));
}).listen(0);
const base = `http://localhost:${server.address().port}/five-day-plan/`, browser = await chromium.launch(), errors = [];
try {
  for (const [lang, theme, look, dev] of [["en", "dark", 3, "iPhone 13"], ["ar", "light", 3, "iPhone 13"], ["ar", "dark", 0, "iPhone 13"], ["en", "light", 0, null], ["ar", "dark", 3, null]]) {
    state = F.cleanState(plan("my first words")); drive = { on: false }; calls = []; const { defaultBrowserType, ...o } = dev ? devices[dev] : { viewport: { width: 1280, height: 900 } };
    const c = await browser.newContext({ ...o, reducedMotion: "reduce", serviceWorkers: "block" }), id = [lang, theme, look, dev ? "phone" : "desktop"].join("-");
    await c.route("https://accounts.google.com/gsi/client", r => r.fulfill({ contentType: "text/javascript", body: `window.google={accounts:{id:{initialize(o){this.cb=o.callback},prompt(){setTimeout(()=>this.cb({credential:"${TOKEN}"}),30)},renderButton(){},disableAutoSelect(){}}}}` })); if (!OUT) await c.route("https://fonts.g*/**", r => r.abort());
    await c.addInitScript(s => { for (const k in s) if (!localStorage.getItem("five-day-plan-" + k)) localStorage.setItem("five-day-plan-" + k, JSON.stringify(s[k])); }, { lang, theme, look, looks: !!look });
    const p = await c.newPage(); p.setDefaultTimeout(9000); p.on("pageerror", e => errors.push(e.message)); await p.goto(base);
    const row = async () => { await p.waitForFunction(() => !document.querySelector("#gdr").hidden); await p.click(look ? "#lkBtn" : "#acct"); await p.waitForSelector("#gdBtn:visible"); await p.locator("#gdr").scrollIntoViewIfNeeded(); }, pic = async n => { if (OUT) { await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400); await p.screenshot({ path: path.join(OUT, `${id}-${n}.png`) }); } };
    await row(); await pic("off"); await p.click("#gdBtn"); await p.waitForURL(u => !u.search); await row(); await p.waitForSelector("#gdr a"); expect(calls.includes("POST connect"), "connect"); expect((await p.getAttribute("#gdr a", "href")).endsWith("/folders/abc"), "folder link"); await pic("on");
    expect(await p.evaluate(() => { const b = document.querySelector("#gdr").getBoundingClientRect(); return document.documentElement.scrollWidth <= innerWidth && b.left >= 8 && b.right <= innerWidth - 8 && [...document.querySelectorAll("#gdr button,#gdr a")].every(x => x.getBoundingClientRect().height >= 40); }), "fits, easy to tap " + id);
    drive.changed = 1; await p.click("#gdNow"); await p.waitForFunction(() => JSON.parse(localStorage.getItem("five-day-plan-v1")).days[0].note === "words from my Drive");
    drive.err = "reconnect"; await p.waitForSelector("#gdNow:not([disabled])"); await p.click("#gdNow"); await p.waitForSelector("#gdBtn.go"); await pic("again"); drive.err = ""; await p.click("#gdBtn"); await p.waitForURL(u => !u.search); await row(); await p.waitForSelector("#gdNow:not([disabled])");
    await p.click("#gdBtn"); await p.waitForSelector("#gdBtn.go"); expect(calls.at(-1) === "DELETE", "off"); await c.close(); console.log("✓", id);
  }
  allowed = false; calls = []; const p = await browser.newPage(); await p.route("https://accounts.google.com/gsi/client", r => r.fulfill({ contentType: "text/javascript", body: `window.google={accounts:{id:{initialize(o){this.cb=o.callback},prompt(){setTimeout(()=>this.cb({credential:"${TOKEN}"}),30)},renderButton(){},disableAutoSelect(){}}}}` })); await p.goto(base); await p.waitForFunction(() => document.querySelector("#acct.signed")); await p.waitForTimeout(500); expect(await p.evaluate(() => document.querySelector("#gdr").hidden) && !calls.length, "others don't see it"); console.log("✓ others don't see it");
  expect(!errors.length, errors.join(" | ")); console.log("All good");
} finally { await browser.close(); server.close(); }
